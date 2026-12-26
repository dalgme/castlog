import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMissingTableError } from "@/lib/supabase/errors";
import { loadSlotDates, scheduleFromRow, SLOT_SCHEDULE_COLUMNS } from "@/lib/integrations/slot-schedule";
import { describeSchedule } from "@/lib/sessions/schedule";
import { roleTypeLabel } from "@/lib/integrations/engagement-roles";
import { expertMetaLabel } from "@/lib/experts/meta-label";
import { renderMailHtml, type MailSpec } from "@/lib/email/mail-templates";
import {
  clientReviewRoundLabel,
  isClientReviewSendMethod,
  type ClientPlanDoc,
  type ClientPlanDocSession,
  type ClientPlanReplyView,
  type ClientPlanReviewView,
  type ProjectClientContactView,
} from "./client-plan-review-shared";

type Db = SupabaseClient<Database>;

/**
 * 발주처 섭외계획 검토 메일 · 회신 (기획 승인 2026-12-26 §4, 보정 §8).
 *  - 발송 1건 = client_plan_reviews 1행 = 수신자 1명 = 토큰 1개. 세션·후보는 **발송 시점 스냅샷**으로 남긴다
 *    (발주처가 본 것이 무엇인지 뒤에 바뀌어도 알 수 있어야 한다).
 *  - 토큰 링크는 비밀번호·유효기간이 없다 (§8-4). 담당자가 회수하기 전까지 계속 열리고, 회신은 여러 번 가능하다.
 *  - 발주처 화면은 후보의 이름·소속만 본다. 연락처·단가·이력서는 보내지 않는다 (기존 원칙).
 */

// ─── 발주처 담당자 ────────────────────────────────────────────────────────────────

export async function loadProjectClientContacts(projectId: string): Promise<ProjectClientContactView[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("project_client_contacts")
    .select("id, name, email, phone, org")
    .eq("project_id", projectId)
    .eq("is_active", true)
    .order("created_at", { ascending: true });
  if (error) return [];
  return (data ?? []).map((c) => ({ id: c.id, name: c.name, email: c.email, phone: c.phone, org: c.org }));
}

// ─── 발송 목록 (담당자 화면) ───────────────────────────────────────────────────────

export type ClientPlanReviewsLoad = {
  /** 표가 없는 DB(마이그레이션 전) */
  ready: boolean;
  reviews: ClientPlanReviewView[];
  /** 세션 → 그 세션이 담긴 발송(최신 먼저) */
  bySlot: Record<string, ClientPlanReviewView[]>;
  /** 다음 발송 회차 (프로젝트 단위) */
  nextRound: number;
};

export async function loadClientPlanReviews(projectId: string): Promise<ClientPlanReviewsLoad> {
  const supabase = createClient();
  const { data: rows, error } = await supabase
    .from("client_plan_reviews")
    .select(
      "id, round, subject, recipient_name, recipient_email, send_method, sent_by, sent_at, opened_at, last_replied_at, revoked_at"
    )
    .eq("project_id", projectId)
    .order("sent_at", { ascending: false })
    .limit(100);
  if (error) {
    return { ready: !isMissingTableError(error), reviews: [], bySlot: {}, nextRound: 1 };
  }
  const list = rows ?? [];
  if (list.length === 0) return { ready: true, reviews: [], bySlot: {}, nextRound: 1 };
  const ids = list.map((r) => r.id);
  const [{ data: sessions }, { data: replies }] = await Promise.all([
    supabase
      .from("client_plan_review_sessions")
      .select("id, review_id, slot_id, slot_label, staff_memo, sort_order")
      .in("review_id", ids)
      .order("sort_order", { ascending: true }),
    supabase
      .from("client_plan_review_replies")
      .select("id, review_id, slot_id, review_session_id, body, respondent_name, source, created_by, created_at")
      .in("review_id", ids)
      .order("created_at", { ascending: true }),
  ]);
  const userIds = Array.from(
    new Set(
      [
        ...list.map((r) => r.sent_by),
        ...(replies ?? []).map((r) => r.created_by),
      ].filter((v): v is string => Boolean(v))
    )
  );
  const { data: users } = userIds.length
    ? await supabase.from("users").select("id, name").in("id", userIds)
    : { data: [] as { id: string; name: string }[] };
  const nameOf = new Map((users ?? []).map((u) => [u.id, u.name]));
  const sessionLabel = new Map((sessions ?? []).map((s) => [s.id, s.slot_label]));

  const reviews: ClientPlanReviewView[] = list.map((r) => {
    const mySessions = (sessions ?? []).filter((s) => s.review_id === r.id);
    const myReplies: ClientPlanReplyView[] = (replies ?? [])
      .filter((x) => x.review_id === r.id)
      .map((x) => ({
        id: x.id,
        slotId: x.slot_id,
        reviewSessionId: x.review_session_id,
        slotLabel: x.review_session_id ? (sessionLabel.get(x.review_session_id) ?? null) : null,
        body: x.body,
        respondentName: x.respondent_name,
        source: x.source === "manual" ? "manual" : "client",
        createdByName: x.created_by ? (nameOf.get(x.created_by) ?? null) : null,
        createdAt: x.created_at,
      }));
    return {
      id: r.id,
      round: r.round,
      subject: r.subject,
      recipientName: r.recipient_name,
      recipientEmail: r.recipient_email,
      sendMethod: isClientReviewSendMethod(r.send_method) ? r.send_method : "link",
      sentByName: r.sent_by ? (nameOf.get(r.sent_by) ?? null) : null,
      sentAt: r.sent_at,
      openedAt: r.opened_at,
      lastRepliedAt: r.last_replied_at,
      revokedAt: r.revoked_at,
      slotIds: mySessions.map((s) => s.slot_id).filter((v): v is string => Boolean(v)),
      sessions: mySessions.map((s) => ({ slotId: s.slot_id, slotLabel: s.slot_label, staffMemo: s.staff_memo })),
      replies: myReplies,
    };
  });
  const bySlot: Record<string, ClientPlanReviewView[]> = {};
  for (const r of reviews) for (const id of r.slotIds) (bySlot[id] ??= []).push(r);
  return { ready: true, reviews, bySlot, nextRound: Math.max(0, ...reviews.map((r) => r.round)) + 1 };
}

// ─── 발송 스냅샷 ──────────────────────────────────────────────────────────────────

export type PlanSnapshotSession = {
  slotId: string;
  slotLabel: string;
  scheduleText: string | null;
  locationName: string | null;
  roleText: string | null;
  requiredCount: number;
  candidates: { positionId: string; expertId: string | null; rank: number; isTarget: boolean; name: string; affiliation: string | null }[];
};

/** 발주처에 보낼 세션·후보 — 현재 배정 기준. 순위 상위 필요인원 = 섭외 대상(★), 나머지 = 예비 */
export async function buildPlanSnapshot(
  db: Db,
  projectId: string,
  slotIds: string[]
): Promise<PlanSnapshotSession[]> {
  if (slotIds.length === 0) return [];
  const { data: slots, error } = await db
    .from("engagement_slots")
    .select(
      `id, slot_date, period_end_date, starts_time, ends_time, role_type, role_description, session_name, required_count, location_name, sort_order, ${SLOT_SCHEDULE_COLUMNS}`
    )
    .eq("project_id", projectId)
    .in("id", slotIds);
  if (error || !slots) return [];
  const dates = await loadSlotDates(db, slots.map((s) => s.id));
  const { data: positions } = await db
    .from("engagement_slot_positions")
    .select("id, slot_id, rank, position_no, status, assigned_expert_id, expert_id")
    .in("slot_id", slots.map((s) => s.id));
  const expertIds = Array.from(
    new Set(
      (positions ?? [])
        .flatMap((p) => [p.expert_id, p.assigned_expert_id])
        .filter((v): v is string => Boolean(v))
    )
  );
  const { data: experts } = expertIds.length
    ? await db.from("experts").select("id, name, organization, job_title").in("id", expertIds)
    : { data: [] as { id: string; name: string; organization: string | null; job_title: string | null }[] };
  const expertById = new Map((experts ?? []).map((e) => [e.id, e]));

  const ordered = slots
    .slice()
    .sort((a, b) => (a.slot_date < b.slot_date ? -1 : a.slot_date > b.slot_date ? 1 : (a.sort_order ?? 0) - (b.sort_order ?? 0)));
  return ordered.map((s) => {
    const live = (positions ?? [])
      .filter((p) => p.slot_id === s.id && p.status !== "canceled")
      .sort((a, b) => (a.rank ?? a.position_no) - (b.rank ?? b.position_no) || a.position_no - b.position_no);
    // 순위 상위 필요인원 = 섭외 대상(★), 그 아래 = 예비 — 발주처는 요청·수락 상태를 볼 필요가 없다
    let targetBudget = s.required_count;
    const candidates = live
      .map((p) => {
        const expertId = p.expert_id ?? p.assigned_expert_id;
        if (!expertId) return null;
        const ex = expertById.get(expertId);
        const isTarget = targetBudget-- > 0;
        return {
          positionId: p.id,
          expertId,
          rank: p.rank ?? p.position_no,
          isTarget,
          name: ex?.name ?? "전문가",
          affiliation: expertMetaLabel(ex ? { organization: ex.organization, job_title: ex.job_title } : null),
        };
      })
      .filter((c): c is NonNullable<typeof c> => c !== null);
    const schedule = scheduleFromRow(s, dates.get(s.id) ?? []);
    return {
      slotId: s.id,
      slotLabel: `${s.slot_date}${s.period_end_date && s.period_end_date !== s.slot_date ? `~${s.period_end_date}` : ""}${
        s.session_name ? ` ${s.session_name}` : ""
      }`,
      scheduleText: describeSchedule(schedule, { withYear: true }),
      locationName: s.location_name,
      roleText: [roleTypeLabel(s.role_type), s.role_description].filter(Boolean).join(" · ") || null,
      requiredCount: s.required_count,
      candidates,
    };
  });
}

// ─── 메일 본문 ────────────────────────────────────────────────────────────────────

export function defaultClientReviewSubject(tenantName: string | null, projectName: string, round: number): string {
  const head = tenantName ? `[${tenantName}] ` : "";
  return `${head}${projectName} 섭외계획 ${clientReviewRoundLabel(round)} 요청`;
}

export function composeClientReviewMail(params: {
  tenantName: string;
  projectName: string;
  clientName: string | null;
  periodText: string | null;
  round: number;
  recipientName: string | null;
  greeting: string | null;
  sessions: { slotLabel: string; scheduleText: string | null; candidateCount: number; staffMemo: string | null }[];
  method: "link" | "pdf" | "both";
  url: string | null;
  senderName: string | null;
  subject: string;
}): { html: string; text: string } {
  const roundLabel = clientReviewRoundLabel(params.round);
  const greeting =
    params.greeting?.trim() ||
    `${params.recipientName ? `${params.recipientName}님, ` : ""}안녕하세요. ${params.tenantName}입니다.\n「${params.projectName}」의 섭외 후보 계획을 보내 드립니다. 세션별 후보를 확인하시고 요청사항을 회신해 주시면 반영하여 섭외를 진행하겠습니다.`;
  const sessionLines = params.sessions
    .map(
      (s, i) =>
        `${i + 1}. ${s.slotLabel}${s.scheduleText && s.scheduleText !== s.slotLabel ? ` — ${s.scheduleText}` : ""} · 후보 ${s.candidateCount}명${
          s.staffMemo ? `\n   메모: ${s.staffMemo}` : ""
        }`
    )
    .join("\n");
  const spec: MailSpec = {
    subject: params.subject,
    tenantName: params.tenantName,
    heading: `${params.projectName} 섭외계획 ${roundLabel}`,
    greeting,
    rows: [
      { label: "행사명", value: params.projectName, emphasis: "strong" },
      ...(params.clientName ? [{ label: "발주처", value: params.clientName }] : []),
      ...(params.periodText ? [{ label: "기간", value: params.periodText }] : []),
      { label: "검토 대상", value: `세션 ${params.sessions.length}개` },
      { label: "세션", value: sessionLines },
      ...(params.round > 1 ? [{ label: "구분", value: `${roundLabel} — 이전 회신을 반영해 보완한 계획입니다.`, emphasis: "deadline" as const }] : []),
    ],
    paragraphs:
      params.method === "pdf"
        ? ["세션별 후보 명단은 첨부한 PDF에서 확인하실 수 있습니다. 요청사항은 이 메일에 회신해 주세요."]
        : params.method === "both"
          ? ["아래 버튼을 누르면 세션별 후보 명단을 보고 요청사항을 바로 회신하실 수 있습니다. 같은 내용을 PDF로도 첨부했습니다."]
          : ["아래 버튼을 누르면 세션별 후보 명단을 보고 요청사항을 바로 회신하실 수 있습니다."],
    cta:
      params.url && params.method !== "pdf"
        ? {
            label: `${params.projectName} 섭외계획`,
            url: params.url,
            note: "별도 비밀번호 없이 열립니다. 회신은 여러 번 하실 수 있습니다.",
          }
        : null,
    footnotes: [
      `담당: ${params.senderName ?? params.tenantName}`,
      "본 메일은 섭외 진행을 위한 업무연락입니다. 후보의 연락처·비용은 포함되어 있지 않습니다.",
    ],
  };
  const html = renderMailHtml(spec);
  const text = [
    greeting,
    "",
    `· 행사명: ${params.projectName}`,
    params.clientName ? `· 발주처: ${params.clientName}` : null,
    params.periodText ? `· 기간: ${params.periodText}` : null,
    `· 검토 대상: 세션 ${params.sessions.length}개`,
    sessionLines,
    "",
    ...(spec.paragraphs ?? []),
    spec.cta ? `\n${spec.cta.label}: ${spec.cta.url}` : null,
    "",
    ...(spec.footnotes ?? []),
  ]
    .filter((v): v is string => v !== null)
    .join("\n");
  return { html, text };
}

// ─── 공개 링크 조회 (service_role) ────────────────────────────────────────────────

export type ClientPlanLookup =
  | { ok: true; doc: ClientPlanDoc; tenantId: string; projectId: string; sentBy: string | null }
  | { ok: false; reason: "not_found" | "revoked"; tenantId: string | null };

export async function lookupClientPlanReviewByToken(tokenHash: string): Promise<ClientPlanLookup | null> {
  const admin = createAdminClient();
  const { data: review, error } = await admin
    .from("client_plan_reviews")
    .select("*")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  // 표가 없거나 이 토큰이 아니면 null — 호출부가 옛 링크(client_review_links)로 넘어간다
  if (error || !review) return null;
  if (review.revoked_at) return { ok: false, reason: "revoked", tenantId: review.tenant_id };
  const doc = await buildClientPlanDoc(admin, review);
  if (!doc) return { ok: false, reason: "not_found", tenantId: review.tenant_id };
  return { ok: true, doc, tenantId: review.tenant_id, projectId: review.project_id, sentBy: review.sent_by };
}

async function buildClientPlanDoc(
  db: Db,
  review: Database["public"]["Tables"]["client_plan_reviews"]["Row"]
): Promise<ClientPlanDoc | null> {
  const [{ data: project }, { data: tenant }, { data: sessions }, { data: candidates }, { data: replies }] =
    await Promise.all([
      db.from("projects").select("name, client_name, starts_on, ends_on").eq("id", review.project_id).maybeSingle(),
      db.from("tenants").select("name").eq("id", review.tenant_id).maybeSingle(),
      db
        .from("client_plan_review_sessions")
        .select("id, slot_id, slot_label, schedule_text, location_name, role_text, required_count, staff_memo, sort_order")
        .eq("review_id", review.id)
        .order("sort_order", { ascending: true }),
      db
        .from("client_plan_review_candidates")
        .select("review_session_id, rank, is_target, name, affiliation")
        .eq("review_id", review.id)
        .order("rank", { ascending: true }),
      db
        .from("client_plan_review_replies")
        .select("id, slot_id, review_session_id, body, respondent_name, source, created_at")
        .eq("review_id", review.id)
        .order("created_at", { ascending: true }),
    ]);
  if (!project) return null;
  const sessionLabel = new Map((sessions ?? []).map((s) => [s.id, s.slot_label]));
  const docSessions: ClientPlanDocSession[] = (sessions ?? []).map((s) => ({
    reviewSessionId: s.id,
    slotId: s.slot_id,
    slotLabel: s.slot_label,
    scheduleText: s.schedule_text,
    locationName: s.location_name,
    roleText: s.role_text,
    requiredCount: s.required_count,
    staffMemo: s.staff_memo,
    candidates: (candidates ?? [])
      .filter((c) => c.review_session_id === s.id)
      .map((c) => ({ rank: c.rank, isTarget: c.is_target, name: c.name, affiliation: c.affiliation })),
  }));
  return {
    reviewId: review.id,
    round: review.round,
    tenantName: tenant?.name ?? null,
    projectName: project.name,
    clientName: project.client_name,
    periodText: formatPeriod(project.starts_on, project.ends_on),
    greeting: review.greeting,
    recipientName: review.recipient_name,
    sentAt: review.sent_at,
    revoked: Boolean(review.revoked_at),
    sessions: docSessions,
    replies: (replies ?? []).map((r) => ({
      id: r.id,
      slotId: r.slot_id,
      reviewSessionId: r.review_session_id,
      slotLabel: r.review_session_id ? (sessionLabel.get(r.review_session_id) ?? null) : null,
      body: r.body,
      respondentName: r.respondent_name,
      source: r.source === "manual" ? "manual" : "client",
      createdByName: null,
      createdAt: r.created_at,
    })),
  };
}

export function formatPeriod(startsOn: string | null, endsOn: string | null): string | null {
  if (!startsOn && !endsOn) return null;
  if (startsOn && endsOn && startsOn !== endsOn) return `${startsOn} ~ ${endsOn}`;
  return startsOn ?? endsOn;
}

/** 처음 열람 시각 — 한 번만 기록 */
export async function markClientPlanReviewOpened(reviewId: string): Promise<void> {
  const admin = createAdminClient();
  await admin
    .from("client_plan_reviews")
    .update({ opened_at: new Date().toISOString() })
    .eq("id", reviewId)
    .is("opened_at", null);
}

/**
 * 다음 품의서에 붙일 발주처 회신 원문 — 선택 세션을 덮는 발송의 회신(세션별 + 전체)을 모은다.
 * (기존 10번 — approval_attachments kind=client_review_response)
 */
export async function collectClientRepliesForSlots(
  projectId: string,
  slotIds: string[]
): Promise<{ title: string; bodyText: string; refId: string }[]> {
  if (slotIds.length === 0) return [];
  const loaded = await loadClientPlanReviews(projectId);
  const wanted = new Set(slotIds);
  const out: { title: string; bodyText: string; refId: string }[] = [];
  for (const r of loaded.reviews) {
    if (!r.slotIds.some((id) => wanted.has(id))) continue;
    const lines = r.replies
      .filter((x) => x.slotId === null || wanted.has(x.slotId))
      .map(
        (x) =>
          `[${x.slotLabel ?? "전체"}] ${x.body}${x.respondentName ? ` — ${x.respondentName}` : ""} (${new Date(x.createdAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", hour12: false })}${x.source === "manual" ? ", 담당자 수기 입력" : ""})`
      );
    if (lines.length === 0) continue;
    out.push({
      title: `발주처 회신 — ${clientReviewRoundLabel(r.round)} (${r.recipientName ?? r.recipientEmail})`,
      bodyText: lines.join("\n"),
      refId: r.id,
    });
  }
  return out;
}
