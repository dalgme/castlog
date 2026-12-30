"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { readUploadFileName } from "@/lib/files/upload-name";
import {
  gateTenantDocumentUpload,
  isLinkedExpert,
  uploadTenantExpertDocument,
} from "@/lib/experts/tenant-document-upload";

/**
 * 전문가 서류 화면 — 이력서·프로필 파일 등록·교체 (기획 지시 2026-12-30).
 *
 * 파일 일괄 등록·이력서 대리 등록과 같은 코어(lib/experts/tenant-document-upload)를 쓴다. 다른 점 하나:
 * 전문가 본인이 올린 파일이 있을 때 화면에서 '본인 등록분 교체' 를 명시적으로 켜면 덮어쓸 수 있다
 * (감사로그 overrode_expert_upload + 전문가 알림, 원본은 이력으로 보존).
 */

const SLOT_TYPES = ["resume", "profile"] as const;
export type ReplaceSlotType = (typeof SLOT_TYPES)[number];

const inputSchema = z.object({
  expertId: z.string().uuid(),
  docType: z.enum(SLOT_TYPES),
  override: z.boolean(),
});

export type ReplaceDocumentResult =
  | {
      ok: true;
      replaced: boolean;
      overrodeExpertUpload: boolean;
      pdfConversion: "none" | "queued" | "waiting_config" | "not_ready";
    }
  | { ok: false; error: string; code?: "expert_owned" | "other_tenant" };

export async function replaceTenantExpertDocument(formData: FormData): Promise<ReplaceDocumentResult> {
  const auth = await gateTenantDocumentUpload();
  if (!auth.ok) return auth;

  const parsed = inputSchema.safeParse({
    expertId: String(formData.get("expertId") ?? ""),
    docType: String(formData.get("docType") ?? ""),
    override: formData.get("override") === "1",
  });
  const file = formData.get("file");
  if (!parsed.success || !(file instanceof File) || file.size === 0) {
    return { ok: false, error: "요청 값을 확인하세요 — 파일과 서류 유형이 필요합니다." };
  }
  const fileName = readUploadFileName(formData, file);

  if (!(await isLinkedExpert(parsed.data.expertId))) {
    return {
      ok: false,
      error: "자사 관계 전문가가 아닙니다(규칙). 전문가 관리에서 관계를 먼저 맺은 뒤 등록하세요.",
    };
  }

  const outcome = await uploadTenantExpertDocument({
    expertId: parsed.data.expertId,
    docType: parsed.data.docType,
    file,
    fileName,
    actor: { tenantId: auth.tenantId, userId: auth.userId, role: auth.role },
    overrideExpertUpload: parsed.data.override,
    auditAction: "expert_document.tenant_replace",
  });
  if (!outcome.ok) return { ok: false, error: outcome.error, code: outcome.code };

  revalidatePath("/[tenantSlug]/experts/[expertId]/documents", "page");
  revalidatePath("/[tenantSlug]/experts", "page");
  return {
    ok: true,
    replaced: outcome.replaced,
    overrodeExpertUpload: outcome.overrodeExpertUpload,
    pdfConversion: outcome.pdfConversion,
  };
}
