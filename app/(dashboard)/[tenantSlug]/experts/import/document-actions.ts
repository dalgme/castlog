"use server";

import { revalidatePath } from "next/cache";
import { readUploadFileName } from "@/lib/files/upload-name";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  gateTenantDocumentUpload,
  isLinkedExpert,
  uploadTenantExpertDocument,
} from "@/lib/experts/tenant-document-upload";
import {
  classifyDocFileName,
  extractCodeCandidates,
  extractPhoneTail,
  isBulkDocType,
  nameMatches,
  normalizeExpertCode,
  type BulkDocType,
} from "@/lib/experts/document-import";

/**
 * 파일 일괄 등록 (기획 확정 2026-08-23) — 기업 보유 전문가 서류를
 * 파일명 자동 매칭 → 미리보기 보정 → 확정 업로드로 전문가 서류함에 넣는다.
 *
 * expert_documents는 전문가 소유 전역 테이블이라 기업 세션 RLS 쓰기 경로가
 * 없다 — 보유자료 등록과 동일하게 service_role + 앱 게이트(bulkImport)로만
 * 수행한다. 올린 기업은 출처(uploaded_by_tenant_id) 기준으로 자동 열람,
 * 타 기업에는 기존처럼 전문가의 열람 허용이 필요하다.
 */

/** 게이트·업로드 규칙은 lib/experts/tenant-document-upload 공용 코어 (교체 패널과 같은 규칙) */
const gate = gateTenantDocumentUpload;

export type DocImportCandidate = {
  id: string;
  name: string;
  phoneTail: string;
  /** 회사 코드넘버(expert_tenant_profiles.internal_code) — 없으면 null */
  code: string | null;
};

/**
 * 자사 코드넘버 → 전문가 id. 코드는 테넌트 격리 표에 있어 세션(RLS) 클라이언트로 읽는다.
 * 컬럼 미적용 DB(마이그레이션 전)에서는 빈 맵 — 코드 매칭만 빠지고 나머지는 그대로 동작 (§14-10).
 */
async function loadExpertCodes(
  supabase: ReturnType<typeof createClient>,
  expertIds: string[]
): Promise<Map<string, string>> {
  const byExpert = new Map<string, string>();
  if (expertIds.length === 0) return byExpert;
  const { data, error } = await supabase
    .from("expert_tenant_profiles")
    .select("expert_id, internal_code")
    .in("expert_id", expertIds)
    .not("internal_code", "is", null);
  if (error) return byExpert;
  for (const row of data ?? []) {
    if (row.internal_code) byExpert.set(row.expert_id, normalizeExpertCode(row.internal_code));
  }
  return byExpert;
}

export type DocImportRow = {
  fileName: string;
  /** 자동 매칭된 전문가 (없으면 null — 화면에서 직접 선택) */
  expertId: string | null;
  expertName: string | null;
  /** 동명 등으로 후보가 여럿일 때 선택지 */
  candidates: DocImportCandidate[];
  docType: BulkDocType;
  /** 확정 전 알림 — 이미 등록된 서류 등 */
  warning: string | null;
};

export type DocImportAnalysis =
  | { ok: true; rows: DocImportRow[]; experts: DocImportCandidate[] }
  | { ok: false; error: string };

/** 1단계 — 파일명 목록을 받아 매칭 미리보기를 만든다 (파일 본문은 아직 안 받는다) */
export async function analyzeDocumentImport(
  fileNames: string[]
): Promise<DocImportAnalysis> {
  const auth = await gate();
  if (!auth.ok) return auth;
  if (fileNames.length === 0) {
    return { ok: false, error: "파일을 선택하세요." };
  }
  if (fileNames.length > 200) {
    return { ok: false, error: "한 번에 200개까지 올릴 수 있습니다." };
  }

  // 대상 = 자사 관계 전문가 (RLS로 자사분 링크 → admin으로 프로필 확보)
  const supabase = createClient();
  const { data: links } = await supabase
    .from("expert_tenant_links")
    .select("expert_id, status")
    .in("status", ["active", "pending"]);
  const expertIds = Array.from(
    new Set((links ?? []).map((l) => l.expert_id))
  );
  if (expertIds.length === 0) {
    return {
      ok: false,
      error: "자사 관계 전문가가 없습니다. 먼저 보유자료 등록 또는 등록 요청으로 전문가를 연결하세요.",
    };
  }

  const admin = createAdminClient();
  const [{ data: experts }, { data: docs }, codeByExpert] = await Promise.all([
    admin
      .from("experts")
      .select("id, name, phone")
      .in("id", expertIds)
      .eq("is_practice", false),
    // 세션 클라이언트(RLS) — 자사가 볼 권리가 있는 서류만 경고 판단에 쓴다.
    // 허용받지 못한 서류의 존재는 여기서 노출하지 않는다 (현황 표와 같은 원칙).
    // 못 본 기존 서류는 업로드 시점의 서버 거부가 단건으로만 알린다.
    supabase
      .from("expert_documents")
      .select("expert_id, document_type, uploaded_by_tenant_id")
      .in("expert_id", expertIds)
      .eq("status", "active"),
    loadExpertCodes(supabase, expertIds),
  ]);

  const roster: DocImportCandidate[] = (experts ?? []).map((e) => ({
    id: e.id,
    name: e.name,
    phoneTail: e.phone.replace(/\D/g, "").slice(-4),
    code: codeByExpert.get(e.id) ?? null,
  }));
  const byTail = new Map<string, DocImportCandidate[]>();
  const byCode = new Map<string, DocImportCandidate>();
  for (const e of roster) {
    byTail.set(e.phoneTail, [...(byTail.get(e.phoneTail) ?? []), e]);
    if (e.code) byCode.set(e.code, e);
  }
  const docKey = (expertId: string, type: string) => `${expertId}:${type}`;
  const existing = new Map<string, string | null>();
  for (const d of docs ?? []) {
    existing.set(docKey(d.expert_id, d.document_type), d.uploaded_by_tenant_id);
  }

  const rows: DocImportRow[] = fileNames.map((fileName) => {
    const docType = classifyDocFileName(fileName);
    const tail = extractPhoneTail(fileName);

    let matched: DocImportCandidate | null = null;
    let candidates: DocImportCandidate[] = [];
    // 1순위: 회사 코드넘버 (2026-12-30) — 파일명 속 코드 꼴 토큰 중 회사 코드 목록에 있는 것.
    // 코드는 회사 안에서 유일하므로 후보가 둘일 수 없다.
    for (const code of extractCodeCandidates(fileName)) {
      const hit = byCode.get(code);
      if (hit) {
        matched = hit;
        break;
      }
    }
    if (!matched && tail && byTail.has(tail)) {
      const hits = byTail.get(tail)!;
      if (hits.length === 1) matched = hits[0]!;
      else candidates = hits;
    }
    if (!matched && candidates.length === 0) {
      const nameHits = roster.filter((e) => nameMatches(fileName, e.name));
      if (nameHits.length === 1) matched = nameHits[0]!;
      else if (nameHits.length > 1) candidates = nameHits;
    }

    let warning: string | null = null;
    if (matched) {
      const owner = existing.has(docKey(matched.id, docType))
        ? existing.get(docKey(matched.id, docType))
        : undefined;
      if (owner === null) {
        warning = "이미 전문가가 등록한 서류가 있습니다 — 업로드가 취소됩니다.";
      } else if (owner === auth.tenantId) {
        warning = "자사가 올린 기존 파일을 교체합니다.";
      }
    }

    return {
      fileName,
      expertId: matched?.id ?? null,
      expertName: matched?.name ?? null,
      candidates,
      docType,
      warning,
    };
  });

  return { ok: true, rows, experts: roster };
}

export type DocUploadResult =
  | {
      ok: true;
      replaced: boolean;
      /** PDF 자동 변환 — 대상 아님 / 바로 시도 / 서비스 미설정으로 대기 / DB 미적용 (2026-12-30) */
      pdfConversion?: "none" | "queued" | "waiting_config" | "not_ready";
    }
  | { ok: false; error: string };

/** 2단계 — 확정된 한 건 업로드 (클라이언트가 파일별로 순차 호출) */
export async function uploadBulkExpertDocument(
  formData: FormData
): Promise<DocUploadResult> {
  const auth = await gate();
  if (!auth.ok) return auth;

  const expertId = String(formData.get("expertId") ?? "");
  const docType = String(formData.get("docType") ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(expertId)) {
    return { ok: false, error: "요청 값을 확인하세요." };
  }
  const file = formData.get("file");
  if (!expertId || !isBulkDocType(docType) || !(file instanceof File)) {
    return { ok: false, error: "요청 값을 확인하세요." };
  }
  // 한글 파일명 보전 — 클라이언트 fileName 필드 우선, mojibake 복원
  const fileName = readUploadFileName(formData, file);

  // 자사 관계 전문가만 (RLS 확인)
  if (!(await isLinkedExpert(expertId))) {
    return { ok: false, error: "자사 관계 전문가가 아닙니다." };
  }

  // 일괄 등록은 전문가 본인 등록분을 덮지 않는다 (덮어쓰기는 전문가 서류 화면의 교체 패널에서만, 확인 체크 필수)
  const outcome = await uploadTenantExpertDocument({
    expertId,
    docType,
    file,
    fileName,
    actor: { tenantId: auth.tenantId, userId: auth.userId, role: auth.role },
    auditAction: "expert_document.bulk_upload",
  });
  if (!outcome.ok) return { ok: false, error: outcome.error };

  revalidatePath("/[tenantSlug]/experts/import", "page");
  // 전문가 서류 화면의 '이력서·프로필 등록·교체' 패널도 같은 코어를 쓴다
  revalidatePath("/[tenantSlug]/experts/[expertId]/documents", "page");
  return { ok: true, replaced: outcome.replaced, pdfConversion: outcome.pdfConversion };
}

export type DocStatusRow = {
  expertId: string;
  name: string;
  /** 회사 코드넘버 */
  code: string | null;
  organization: string | null;
  jobTitle: string | null;
  phone: string;
  email: string | null;
  hasResume: boolean;
  hasProfile: boolean;
  hasIdCard: boolean;
  hasBank: boolean;
  hasCombined: boolean;
};

/**
 * 누적 현황 — 자사 관계 전문가별 서류 보유 표.
 * 유무 판정은 **자사가 볼 권리가 있는 서류만**(세션 RLS: 자사 제공분 + 전문가가
 * 열람 허용한 유형) 기준이다 — 허용받지 못한 서류의 존재는 노출하지 않는다.
 */
export async function getDocumentImportStatus(): Promise<
  { ok: true; rows: DocStatusRow[] } | { ok: false; error: string }
> {
  const auth = await gate();
  if (!auth.ok) return auth;

  const supabase = createClient();
  const { data: links } = await supabase
    .from("expert_tenant_links")
    .select("expert_id, status")
    .in("status", ["active", "pending"]);
  const expertIds = Array.from(new Set((links ?? []).map((l) => l.expert_id)));
  if (expertIds.length === 0) return { ok: true, rows: [] };

  const admin = createAdminClient();
  const [{ data: experts }, { data: docs }, codeByExpert] = await Promise.all([
    admin
      .from("experts")
      .select("id, name, phone, email, organization, job_title")
      .in("id", expertIds)
      .eq("is_practice", false)
      .order("name", { ascending: true }),
    // 세션 클라이언트 — RLS가 '자사가 볼 수 있는 서류'만 돌려준다
    supabase
      .from("expert_documents")
      .select("expert_id, document_type")
      .in("expert_id", expertIds)
      .eq("status", "active"),
    loadExpertCodes(supabase, expertIds),
  ]);

  const typesByExpert = new Map<string, Set<string>>();
  for (const d of docs ?? []) {
    const set = typesByExpert.get(d.expert_id) ?? new Set<string>();
    set.add(d.document_type);
    typesByExpert.set(d.expert_id, set);
  }

  return {
    ok: true,
    rows: (experts ?? []).map((e) => {
      const set = typesByExpert.get(e.id) ?? new Set<string>();
      return {
        expertId: e.id,
        name: e.name,
        code: codeByExpert.get(e.id) ?? null,
        organization: e.organization,
        jobTitle: e.job_title,
        phone: e.phone,
        email: e.email,
        hasResume: set.has("resume"),
        hasProfile: set.has("profile"),
        hasIdCard: set.has("id_card_copy"),
        hasBank: set.has("bank_account_copy"),
        hasCombined: set.has("combined"),
      };
    }),
  };
}
