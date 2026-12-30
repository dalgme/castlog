import "server-only";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { roleFromUser, tenantIdFromUser } from "@/lib/auth/tenant";
import { deniedExec } from "@/lib/monitoring/action-denials";
import { canExecTenant } from "@/lib/auth/exec-policy";
import { getTenantModules } from "@/lib/modules/server";
import { isPracticeMode } from "@/lib/practice/server";
import { scheduleResumeSummary } from "@/lib/ai/resume-summary";
import { notifyExpert } from "@/lib/experts/notifications";
import {
  DOCUMENT_TYPE_LABELS,
  EXPERT_DOCUMENT_BUCKET,
  validateDocumentFile,
} from "@/lib/experts/documents";
import { isPdfConvertible, requestPdfConversion, type ConversionRequestOutcome } from "@/lib/experts/pdf-conversion";

/**
 * 기업이 전문가 서류를 대신 올리는 공용 코어 (파일 일괄 등록 2026-08-23 · 이력서 대리 등록 2026-11-11 ·
 * 이력서/프로필 교체 패널 2026-12-30 이 같은 규칙을 쓴다).
 *
 * expert_documents 는 전문가 소유 전역 테이블이라 기업 세션 RLS 쓰기 경로가 없다 — service_role +
 * 여기 게이트(bulkImport)로만 수행한다. 올린 기업은 출처(uploaded_by_tenant_id) 기준으로 자동 열람한다.
 *
 * 기존 활성 서류 규칙:
 *  - 자사가 올린 것 → 교체(replaced)
 *  - 다른 기업이 올린 것 → 거부
 *  - 전문가 본인이 올린 것 → 기본 거부. **overrideExpertUpload 가 명시된 경우에만** 교체한다
 *    (기획 지시 2026-12-30 — 회사가 보유한 최신 파일이 본인 등록분보다 정확한 경우가 실제로 있다).
 *    교체 시 감사로그에 overrode_expert_upload 를 남기고 전문가 본인에게 알림을 보낸다. 원본은 replaced 로
 *    보존되며 전문가는 포털에서 다시 교체할 수 있다.
 */

export type TenantUploadGate =
  | { ok: true; tenantId: string; userId: string; role: string }
  | { ok: false; error: string };

export async function gateTenantDocumentUpload(): Promise<TenantUploadGate> {
  if (!hasSupabaseEnv()) {
    return { ok: false, error: "서버 설정이 완료되지 않았습니다." };
  }
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const tenantId = tenantIdFromUser(user);
  const role = roleFromUser(user);
  if (!user || !tenantId || !role) {
    return { ok: false, error: "로그인이 필요합니다." };
  }
  // service_role 경로라 RLS가 아닌 이 게이트가 유일한 강제 지점 — 회사 조정 반영
  if (!(await canExecTenant("bulkImport", user))) {
    return { ok: false, error: await deniedExec("bulkImport") };
  }
  const modules = await getTenantModules();
  if (!modules.experts) {
    return { ok: false, error: "전문가 모듈이 비활성화된 테넌트입니다." };
  }
  // 실제 전역 서류가 생기는 작업 — 연습모드에서는 막는다
  if (await isPracticeMode()) {
    return {
      ok: false,
      error: "연습모드에서는 전문가 서류를 등록할 수 없습니다. 연습모드를 종료한 뒤 진행하세요.",
    };
  }
  return { ok: true, tenantId, userId: user.id, role };
}

/** 자사 관계(활성·대기) 전문가인지 — 세션 RLS 로 확인 */
export async function isLinkedExpert(expertId: string): Promise<boolean> {
  const supabase = createClient();
  const { data: link } = await supabase
    .from("expert_tenant_links")
    .select("id")
    .eq("expert_id", expertId)
    .in("status", ["active", "pending"])
    .limit(1)
    .maybeSingle();
  return Boolean(link);
}

export type TenantDocumentUploadInput = {
  expertId: string;
  docType: string;
  file: File;
  fileName: string;
  actor: { tenantId: string; userId: string; role: string };
  /** 전문가 본인 등록분이 있을 때 덮어쓰기를 명시적으로 허용했는가 (화면 확인 체크) */
  overrideExpertUpload?: boolean;
  /** 감사로그 action — 일괄 등록은 종전 값을 유지한다 */
  auditAction?: "expert_document.bulk_upload" | "expert_document.tenant_replace";
};

export type TenantDocumentUploadOutcome =
  | {
      ok: true;
      documentId: string;
      replaced: boolean;
      /** 전문가 본인 등록분을 덮어썼는가 */
      overrodeExpertUpload: boolean;
      /** PDF 자동 변환 — 대상 아님 / 바로 시도 / 서비스 미설정으로 대기 / DB 미적용 */
      pdfConversion: "none" | ConversionRequestOutcome;
    }
  | {
      ok: false;
      error: string;
      /** 전문가 본인 등록분이 막은 경우 — 화면이 덮어쓰기 확인을 띄울 수 있게 */
      code?: "expert_owned" | "other_tenant";
    };

export async function uploadTenantExpertDocument(
  input: TenantDocumentUploadInput
): Promise<TenantDocumentUploadOutcome> {
  const { expertId, docType, file, fileName, actor } = input;
  const valid = validateDocumentFile(file.type, fileName, file.size);
  if (!valid.ok) return { ok: false, error: valid.error };

  const admin = createAdminClient();
  const { data: prior } = await admin
    .from("expert_documents")
    .select("id, file_name, uploaded_by_tenant_id")
    .eq("expert_id", expertId)
    .eq("document_type", docType)
    .eq("status", "active");

  let overrodeExpertUpload = false;
  for (const p of prior ?? []) {
    if (p.uploaded_by_tenant_id === null) {
      if (!input.overrideExpertUpload) {
        return {
          ok: false,
          code: "expert_owned",
          error:
            "권한없음(이미 전문가가 등록) — 전문가 본인이 올린 서류는 기본적으로 덮지 않습니다. 회사 파일로 교체하려면 '본인 등록분 교체' 확인을 켜고 다시 시도하세요(전문가에게 알림이 갑니다).",
        };
      }
      overrodeExpertUpload = true;
      continue;
    }
    if (p.uploaded_by_tenant_id !== actor.tenantId) {
      return {
        ok: false,
        code: "other_tenant",
        error: "다른 기업이 등록한 서류가 있어 업로드할 수 없습니다. 전문가에게 포털에서 교체를 요청하세요.",
      };
    }
  }

  const path = `${expertId}/${docType}/${crypto.randomUUID()}.${valid.extension}`;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { error: storageError } = await admin.storage
    .from(EXPERT_DOCUMENT_BUCKET)
    .upload(path, bytes, { contentType: valid.contentType });
  if (storageError) {
    return { ok: false, error: "파일 저장에 실패했습니다. 잠시 후 다시 시도하세요." };
  }

  const { data: inserted, error: insertError } = await admin
    .from("expert_documents")
    .insert({
      expert_id: expertId,
      document_type: docType,
      storage_path: path,
      file_name: fileName,
      file_size_bytes: file.size,
      mime_type: valid.contentType,
      uploaded_by_tenant_id: actor.tenantId,
    })
    .select("id")
    .single();
  if (insertError || !inserted) {
    await admin.storage.from(EXPERT_DOCUMENT_BUCKET).remove([path]);
    return { ok: false, error: "서류 등록에 실패했습니다." };
  }

  let replaced = false;
  for (const p of prior ?? []) {
    const { error: replaceError } = await admin
      .from("expert_documents")
      .update({ status: "replaced" })
      .eq("id", p.id);
    if (replaceError) {
      // 새 파일은 이미 등록됨 — 이중 활성 상태를 숨기지 않고 알린다
      return {
        ok: false,
        error: "새 파일은 등록됐지만 기존 파일 교체 처리에 실패했습니다. 다시 시도하거나 캐스트로그에 알려 주세요.",
      };
    }
    replaced = true;
  }

  await admin.from("expert_document_history").insert({
    document_id: inserted.id,
    expert_id: expertId,
    action: replaced ? "replaced" : "created",
    actor_auth_user_id: actor.userId,
  });
  await admin.from("audit_logs").insert({
    tenant_id: actor.tenantId,
    actor_auth_user_id: actor.userId,
    actor_role: actor.role,
    action: input.auditAction ?? "expert_document.bulk_upload",
    resource_type: "expert_document",
    resource_id: inserted.id,
    after_data: {
      expert_id: expertId,
      document_type: docType,
      replaced,
      overrode_expert_upload: overrodeExpertUpload,
      replaced_document_ids: (prior ?? []).map((p) => p.id),
    },
  });

  // 전문가 본인 등록분을 덮었으면 본인에게 바로 알린다 (서류의 소유자는 전문가 — 설계문서 10.1)
  if (overrodeExpertUpload) {
    const label = DOCUMENT_TYPE_LABELS[docType] ?? docType;
    const previous = (prior ?? []).find((p) => p.uploaded_by_tenant_id === null)?.file_name ?? "";
    await notifyExpert({
      expertId,
      category: "system",
      title: `회사가 ${label} 파일을 교체했습니다`,
      body: `${previous ? `기존 파일 '${previous}' 대신 ` : ""}회사 보유 파일 '${fileName}' 이(가) 등록되었습니다. 이전 파일은 이력으로 보존되며, 서류함에서 언제든 다시 교체할 수 있습니다.`,
      link: "/expert/documents",
      tenantId: actor.tenantId,
      metadata: { document_id: inserted.id, document_type: docType },
    });
  }

  // 이력서면 AI 이력 요약을 미리 만들어 둔다 (기획 2026-11-07) — 기다리지 않는다
  if (docType === "resume") scheduleResumeSummary(inserted.id, null);

  // 한글·오피스 파일이면 PDF 자동 변환 요청 (기획 지시 2026-12-30)
  const pdfConversion: "none" | ConversionRequestOutcome = isPdfConvertible(fileName)
    ? await requestPdfConversion(inserted.id)
    : "none";

  return { ok: true, documentId: inserted.id, replaced, overrodeExpertUpload, pdfConversion };
}
