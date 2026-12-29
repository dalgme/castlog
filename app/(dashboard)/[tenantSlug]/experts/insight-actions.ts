"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMissingTableError } from "@/lib/supabase/errors";
import { practiceFromUser } from "@/lib/auth/tenant";
import { explainActionError } from "@/lib/ux/action-errors";
import { requireTenantStaff } from "@/lib/projects/team";
import { findActiveDocument, findActiveResume, getOrGenerateResumeSummary, type ResumeSummaryView } from "@/lib/ai/resume-summary";

/**
 * 전문가 인사이트 액션 (기획 승인 2026-11-07 — 1단계): 이력서 보기 · AI 이력 요약 · 자격메모 이력.
 * 전문가 목록·섭외 후보 검색·섭외후보 등록·(2단계) 리스트 작성이 같은 액션을 쓴다.
 * 이력서 열람은 RLS(0012 개정)가 판정하고 열람 로그는 기존 서명 URL 경로(issueDocumentViewUrl)가 남긴다.
 *
 * 개정 2026-12-29 — 이력서 파일이 없는 전문가(보유자료 일괄등록 등)는 프로필 이력(bio) 텍스트를
 * '이력서'로 보여 준다. 파일과 프로필이 둘 다 있으면 '프로필' 버튼이 따로 열린다 (getExpertProfileView).
 */

const NOT_READY = "이 기능은 아직 열리지 않았습니다 (상태 미충족 — 데이터베이스 마이그레이션 0012 적용 전). 관리자에게 적용을 요청해 주세요.";

export type ResumeInfoResult =
  | {
      ok: true;
      documentId: string | null;
      fileName: string | null;
      hasProfileText: boolean;
      /** 활성 프로필 **파일**(document_type=profile) — '프로필' 버튼이 미리보기로 연다 (2026-12-30) */
      profileDocumentId: string | null;
    }
  | { ok: false; error: string };

/**
 * 활성 이력서·프로필 파일 유무와 문서 id — '이력서'·'프로필' 버튼이 미리보기 창을 열 때 쓴다.
 * 파일이 없으면 프로필 이력(텍스트) 유무도 함께.
 */
export async function getExpertResumeInfo(expertId: string): Promise<ResumeInfoResult> {
  const gate = await requireTenantStaff();
  if (!gate.ok) return gate;
  if (!z.string().uuid().safeParse(expertId).success) return { ok: false, error: "전문가를 확인하세요." };
  const [resume, profile] = await Promise.all([findActiveResume(expertId), findActiveDocument(expertId, "profile")]);
  let hasProfileText = false;
  if (!resume) {
    const { data } = await createAdminClient().from("experts").select("bio").eq("id", expertId).maybeSingle();
    hasProfileText = Boolean(data?.bio?.trim());
  }
  return {
    ok: true,
    documentId: resume?.documentId ?? null,
    fileName: resume?.fileName ?? null,
    hasProfileText,
    profileDocumentId: profile?.documentId ?? null,
  };
}

export type ExpertProfileView = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  organization: string | null;
  jobTitle: string | null;
  birthYear: number | null;
  region: string | null;
  specialty: string | null;
  careerYears: number | null;
  degreeCertifications: string | null;
  /** 강의분야(전역 마스터) + 기타 */
  expertise: string[];
  /** 프로필 이력 — 보유자료 일괄등록의 '간략 이력 + 이력(상세)' 또는 전문가 포털 소개글 */
  bio: string | null;
  /** 활성 이력서 파일이 있으면 그 문서 id — 프로필 창에서 파일도 열 수 있게 */
  resumeDocumentId: string | null;
  resumeFileName: string | null;
  /** 활성 프로필 파일이 있으면 그 문서 id (2026-12-30) */
  profileDocumentId: string | null;
  profileFileName: string | null;
};

export type ExpertProfileResult = { ok: true; view: ExpertProfileView } | { ok: false; error: string };

/**
 * 프로필 보기 — 섭외에 필요한 공개 정보(§4 전면 공개: 프로필·연락처·강의분야)와 프로필 이력.
 * 비밀정보(주민번호·계좌·서류·평가·메모)는 넣지 않는다. 전 테넌트 공개 풀이라 admin으로 공개 컬럼만 읽는다.
 */
export async function getExpertProfileView(expertId: string): Promise<ExpertProfileResult> {
  const gate = await requireTenantStaff();
  if (!gate.ok) return gate;
  if (!z.string().uuid().safeParse(expertId).success) return { ok: false, error: "전문가를 확인하세요." };
  const admin = createAdminClient();
  const COLUMNS = "id, name, phone, email, organization, job_title, region, specialty, career_years, degree_certifications, expertise_other, bio";
  let expert:
    | {
        id: string; name: string; phone: string | null; email: string | null; organization: string | null; job_title: string | null;
        region: string | null; specialty: string | null; career_years: number | null; degree_certifications: string | null;
        expertise_other: string | null; bio: string | null; birth_year?: number | null;
      }
    | null = null;
  const full = await admin.from("experts").select(`${COLUMNS}, birth_year`).eq("id", expertId).maybeSingle();
  if (!full.error) expert = full.data;
  else if (full.error.code === "42703") {
    // 출생연도 컬럼(0016) 미적용 DB — 없이 다시 읽는다 (§14-10)
    const basic = await admin.from("experts").select(COLUMNS).eq("id", expertId).maybeSingle();
    expert = basic.data;
  }
  if (!expert) return { ok: false, error: "전문가를 찾을 수 없습니다 (상태 미충족 — 삭제되었거나 이용 중지된 전문가). 목록을 새로 고쳐 주세요." };

  const [{ data: fieldRows }, resume, profileDoc] = await Promise.all([
    admin.from("expert_expertise_fields").select("expertise_fields (name)").eq("expert_id", expertId),
    findActiveResume(expertId),
    findActiveDocument(expertId, "profile"),
  ]);
  const expertise = (fieldRows ?? [])
    .map((r) => (r.expertise_fields as { name: string } | null)?.name)
    .filter((n): n is string => Boolean(n));
  if (expert.expertise_other) expertise.push(`기타: ${expert.expertise_other}`);

  return {
    ok: true,
    view: {
      id: expert.id,
      name: expert.name,
      phone: expert.phone,
      email: expert.email,
      organization: expert.organization,
      jobTitle: expert.job_title,
      birthYear: expert.birth_year ?? null,
      region: expert.region,
      specialty: expert.specialty,
      careerYears: expert.career_years,
      degreeCertifications: expert.degree_certifications,
      expertise,
      bio: expert.bio?.trim() ? expert.bio : null,
      resumeDocumentId: resume?.documentId ?? null,
      resumeFileName: resume?.fileName ?? null,
      profileDocumentId: profileDoc?.documentId ?? null,
      profileFileName: profileDoc?.fileName ?? null,
    },
  };
}

export type ResumeSummaryResult = { ok: true; view: ResumeSummaryView } | { ok: false; error: string };

/** AI 이력 요약 — 저장된 것을 꺼내거나(없으면 생성) 다시 만든다 */
export async function getResumeSummary(expertId: string, options: { regenerate?: boolean } = {}): Promise<ResumeSummaryResult> {
  const gate = await requireTenantStaff();
  if (!gate.ok) return gate;
  if (!z.string().uuid().safeParse(expertId).success) return { ok: false, error: "전문가를 확인하세요." };
  try {
    const view = await getOrGenerateResumeSummary(expertId, { user: gate.actor.user, tenantId: gate.actor.tenantId }, options);
    return { ok: true, view };
  } catch {
    return { ok: false, error: "이력 요약을 만들지 못했습니다 (시스템 오류). 잠시 후 다시 시도해 주세요." };
  }
}

export type QualificationMemoRow = {
  id: string;
  body: string;
  projectId: string | null;
  projectName: string | null;
  authorName: string | null;
  createdAt: string;
  /** 10분 안의 내 메모 — 지울 수 있다 */
  deletable: boolean;
};

export type MemoListResult = { ok: true; rows: QualificationMemoRow[]; ready: boolean } | { ok: false; error: string };

/** 자격메모 이력 — 이 전문가에게 우리 회사가 남긴 메모 전부(프로젝트 무관, 최신순) */
export async function listQualificationMemos(expertId: string): Promise<MemoListResult> {
  const gate = await requireTenantStaff();
  if (!gate.ok) return gate;
  if (!z.string().uuid().safeParse(expertId).success) return { ok: false, error: "전문가를 확인하세요." };
  const supabase = createClient();
  const { data, error } = await supabase
    .from("expert_qualification_memos")
    .select("id, body, project_id, created_by, created_at")
    .eq("expert_id", expertId)
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) {
    if (isMissingTableError(error)) return { ok: true, rows: [], ready: false };
    return { ok: false, error: await explainActionError(error.message, "자격메모를 불러오지 못했습니다 (시스템 오류).") };
  }
  const memos = data ?? [];
  const projectIds = Array.from(new Set(memos.map((m) => m.project_id).filter((v): v is string => Boolean(v))));
  const userIds = Array.from(new Set(memos.map((m) => m.created_by).filter((v): v is string => Boolean(v))));
  const [{ data: projects }, { data: users }] = await Promise.all([
    projectIds.length > 0
      ? supabase.from("projects").select("id, name").in("id", projectIds)
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
    userIds.length > 0
      ? supabase.from("users").select("id, name").in("id", userIds)
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);
  const projectName = new Map((projects ?? []).map((p) => [p.id, p.name]));
  const userName = new Map((users ?? []).map((u) => [u.id, u.name]));
  const tenMinAgo = Date.now() - 10 * 60 * 1000;
  const rows: QualificationMemoRow[] = memos.map((r) => ({
    id: r.id,
    body: r.body,
    projectId: r.project_id,
    // 열람 범위 밖 프로젝트(팀장 이하)는 이름 대신 '다른 프로젝트'
    projectName: r.project_id ? projectName.get(r.project_id) ?? "다른 프로젝트" : null,
    authorName: r.created_by ? userName.get(r.created_by) ?? null : null,
    createdAt: r.created_at,
    deletable: r.created_by === gate.actor.userId && new Date(r.created_at).getTime() > tenMinAgo,
  }));
  return { ok: true, rows, ready: true };
}

const memoSchema = z.object({
  expertId: z.string().uuid(),
  projectId: z.string().uuid().nullable().optional(),
  positionId: z.string().uuid().nullable().optional(),
  body: z.string().trim().min(1, "메모 내용을 입력하세요.").max(500, "자격메모는 500자 이내로 적어 주세요."),
});

export type MemoActionResult = { ok: true } | { ok: false; error: string };

/** 자격메모 추가 — 프로젝트(후보 리스트) 맥락이 있으면 함께 남긴다 */
export async function addQualificationMemo(input: z.infer<typeof memoSchema>): Promise<MemoActionResult> {
  const gate = await requireTenantStaff();
  if (!gate.ok) return gate;
  const parsed = memoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "입력값을 확인하세요." };
  const supabase = createClient();
  const { error } = await supabase.from("expert_qualification_memos").insert({
    tenant_id: gate.actor.tenantId,
    expert_id: parsed.data.expertId,
    project_id: parsed.data.projectId ?? null,
    position_id: parsed.data.positionId ?? null,
    body: parsed.data.body,
    created_by: gate.actor.userId,
    is_practice: practiceFromUser(gate.actor.user),
  });
  if (error) {
    if (isMissingTableError(error)) return { ok: false, error: NOT_READY };
    return { ok: false, error: await explainActionError(error.message, "자격메모를 저장하지 못했습니다 (시스템 오류).") };
  }
  revalidatePath("/[tenantSlug]/projects/[projectId]", "page");
  return { ok: true };
}

/** 잘못 쓴 메모 — 본인이 10분 안에만 (RLS도 같은 규칙) */
export async function deleteQualificationMemo(memoId: string): Promise<MemoActionResult> {
  const gate = await requireTenantStaff();
  if (!gate.ok) return gate;
  if (!z.string().uuid().safeParse(memoId).success) return { ok: false, error: "메모를 확인하세요." };
  const supabase = createClient();
  const { data, error } = await supabase.from("expert_qualification_memos").delete().eq("id", memoId).select("id");
  if (error) return { ok: false, error: await explainActionError(error.message, "메모를 지우지 못했습니다 (시스템 오류).") };
  if (!data || data.length === 0) {
    return { ok: false, error: "지울 수 없는 메모입니다 (규칙 — 본인이 쓴 메모만 10분 안에 지울 수 있습니다). 이력은 그대로 남습니다." };
  }
  revalidatePath("/[tenantSlug]/projects/[projectId]", "page");
  return { ok: true };
}
