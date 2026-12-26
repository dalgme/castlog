"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { isMissingTableError } from "@/lib/supabase/errors";
import { requireProjectTeam } from "@/lib/projects/team";
import { requireExecGrade } from "@/lib/auth/exec-gate";
import { practiceFromUser } from "@/lib/auth/tenant";
import { getTenantModules } from "@/lib/modules/server";
import { generateLinkToken, hashLinkToken } from "@/lib/auth/tokens";
import { buildPublicLink } from "@/lib/routing/links";
import { sendTenantEmail } from "@/lib/email/send";
import { explainActionError } from "@/lib/ux/action-errors";
import { evaluatePlanGate } from "@/lib/integrations/engagement-plans";
import { loadSlotWorkStages, logSlotStageEvent } from "@/lib/integrations/session-stage-server";
import {
  buildPlanSnapshot,
  composeClientReviewMail,
  defaultClientReviewSubject,
  formatPeriod,
  loadClientPlanReviews,
  type PlanSnapshotSession,
} from "@/lib/integrations/client-plan-review";
import { renderClientPlanReviewPdf } from "@/lib/pdf/client-plan-review-pdf";
import {
  clientReviewRoundLabel,
  type ClientPlanDoc,
  type ClientReviewSendMethod,
  type ProjectClientContactView,
} from "@/lib/integrations/client-plan-review-shared";

/**
 * 발주처 섭외계획 검토 메일 액션 (기획 승인 2026-12-26 §4, 보정 §8).
 *  - 대상 세션: 결재 완료(approved) 또는 승인 뒤 바뀐(changed, = 보완 재검토) 세션. 결재 중·반려·미결재는 제외.
 *  - 발송 방식: 버튼(링크) / PDF 첨부 / 둘 다. 링크는 비밀번호·유효기간 없음.
 *  - 발송 1건 = 수신자 1명 = 토큰 1개. 세션·후보는 발송 시점 스냅샷.
 */

const SYSTEM_FAIL = "처리하지 못했습니다 (시스템 결함). 잠시 후 다시 시도하고, 반복되면 관리자에게 알려 주세요.";
const NOT_READY =
  "발주처 검토 메일 기능이 아직 이 데이터베이스에 적용되지 않았습니다 (시스템 상태). 관리자에게 마이그레이션 0019 적용을 요청해 주세요.";

type Result = { ok: true } | { ok: false; error: string };

function revalidate() {
  revalidatePath("/[tenantSlug]/projects/[projectId]", "page");
}

// ─── 발주처 담당자 ────────────────────────────────────────────────────────────────

const contactSchema = z.object({
  name: z.string().trim().min(1, "이름을 입력하세요.").max(100),
  email: z.string().trim().email("이메일 형식을 확인하세요.").max(254),
  phone: z.string().trim().max(40).optional(),
  org: z.string().trim().max(100).optional(),
});

export async function saveProjectClientContact(
  projectId: string,
  input: z.infer<typeof contactSchema>
): Promise<{ ok: true; contact: ProjectClientContactView } | { ok: false; error: string }> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "입력값을 확인하세요." };
  const gate = await requireProjectTeam(projectId, "exec:clientReview");
  if (!gate.ok) return gate;
  const supabase = createClient();
  const { data, error } = await supabase
    .from("project_client_contacts")
    .insert({
      tenant_id: gate.actor.tenantId,
      project_id: projectId,
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone?.trim() || null,
      org: parsed.data.org?.trim() || null,
      created_by: gate.actor.userId,
    })
    .select("id, name, email, phone, org")
    .single();
  if (error || !data) {
    if (error && isMissingTableError(error)) return { ok: false, error: NOT_READY };
    return { ok: false, error: await explainActionError(error?.message ?? "", SYSTEM_FAIL) };
  }
  revalidate();
  return { ok: true, contact: { id: data.id, name: data.name, email: data.email, phone: data.phone, org: data.org } };
}

export async function removeProjectClientContact(projectId: string, contactId: string): Promise<Result> {
  if (!z.string().uuid().safeParse(contactId).success) return { ok: false, error: "담당자를 확인하세요." };
  const gate = await requireProjectTeam(projectId, "exec:clientReview");
  if (!gate.ok) return gate;
  const supabase = createClient();
  // 삭제보다 비활성화 (§14-4) — 과거 발송 기록의 수신자는 그대로 남는다
  const { error } = await supabase
    .from("project_client_contacts")
    .update({ is_active: false })
    .eq("id", contactId)
    .eq("project_id", projectId);
  if (error) return { ok: false, error: await explainActionError(error.message, SYSTEM_FAIL) };
  revalidate();
  return { ok: true };
}

// ─── 대상 세션 판정 (미리보기·발송 공용) ────────────────────────────────────────────

type Eligible = {
  slots: PlanSnapshotSession[];
  skipped: { slotId: string; label: string; reason: string }[];
  round: number;
  tenantName: string;
  project: { name: string; client_name: string | null; starts_on: string | null; ends_on: string | null; is_practice: boolean };
};

async function resolveEligible(
  projectId: string,
  slotIds: string[],
  tenantId: string
): Promise<{ ok: true; data: Eligible } | { ok: false; error: string }> {
  const supabase = createClient();
  const modules = await getTenantModules();
  const [{ data: project }, { data: tenant }, planGate, work, reviews, snapshot] = await Promise.all([
    supabase.from("projects").select("name, client_name, starts_on, ends_on, is_practice").eq("id", projectId).maybeSingle(),
    supabase.from("tenants").select("name").eq("id", tenantId).maybeSingle(),
    evaluatePlanGate(projectId, modules.approvals),
    loadSlotWorkStages(projectId, supabase),
    loadClientPlanReviews(projectId),
    buildPlanSnapshot(supabase, projectId, slotIds),
  ]);
  if (!project) return { ok: false, error: "프로젝트를 찾을 수 없습니다 (열람 범위 밖이거나 삭제됨)." };
  if (!reviews.ready || !work.known) return { ok: false, error: NOT_READY };

  const slots: PlanSnapshotSession[] = [];
  const skipped: Eligible["skipped"] = [];
  for (const s of snapshot) {
    const planState = planGate.required ? (planGate.slotStates[s.slotId] ?? "none") : "module_off";
    const ws = work.bySlot.get(s.slotId)?.workStage ?? null;
    if (ws === "engaging") {
      skipped.push({ slotId: s.slotId, label: s.slotLabel, reason: "섭외진행 중인 세션입니다. 검토를 다시 받으려면 ‘보완으로 되돌리기’를 먼저 누르세요." });
      continue;
    }
    if (planState === "in_progress") {
      skipped.push({ slotId: s.slotId, label: s.slotLabel, reason: "내부결재가 진행 중입니다. 승인된 뒤 보낼 수 있습니다 (상태 미충족)." });
      continue;
    }
    if (planState === "rejected" || planState === "none") {
      skipped.push({ slotId: s.slotId, label: s.slotLabel, reason: "내부결재를 거치지 않은 세션입니다. 결재 완료 뒤 발주처 검토를 보냅니다 (규칙)." });
      continue;
    }
    if (s.candidates.length === 0) {
      skipped.push({ slotId: s.slotId, label: s.slotLabel, reason: "전문가가 배정된 후보가 없어 보낼 내용이 없습니다." });
      continue;
    }
    slots.push(s);
  }
  return {
    ok: true,
    data: {
      slots,
      skipped,
      round: reviews.nextRound,
      tenantName: tenant?.name ?? "회사",
      project: {
        name: project.name,
        client_name: project.client_name,
        starts_on: project.starts_on,
        ends_on: project.ends_on,
        is_practice: project.is_practice,
      },
    },
  };
}

// ─── 미리보기 ─────────────────────────────────────────────────────────────────────

const memoSchema = z.record(z.string().uuid(), z.string().trim().max(300, "세션 메모는 300자 이내로 적어 주세요."));

const previewSchema = z.object({
  slotIds: z.array(z.string().uuid()).min(1, "세션을 하나 이상 선택하세요.").max(100),
  subject: z.string().trim().max(200).optional(),
  greeting: z.string().trim().max(2000, "인사말은 2,000자 이내로 적어 주세요.").optional(),
  memos: memoSchema.optional(),
  method: z.enum(["link", "pdf", "both"]),
  recipientName: z.string().trim().max(100).optional(),
});

export type ClientReviewPreview = {
  round: number;
  roundLabel: string;
  subject: string;
  html: string;
  text: string;
  pdfFileName: string | null;
  sessions: { slotId: string; label: string; candidateCount: number; targetNames: string[]; backupNames: string[] }[];
  skipped: { slotId: string; label: string; reason: string }[];
  practice: boolean;
};

export async function previewClientReviewMail(
  projectId: string,
  input: z.infer<typeof previewSchema>
): Promise<{ ok: true; preview: ClientReviewPreview } | { ok: false; error: string }> {
  const parsed = previewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "입력값을 확인하세요." };
  const gate = await requireProjectTeam(projectId, "exec:clientReview");
  if (!gate.ok) return gate;
  const eligible = await resolveEligible(projectId, parsed.data.slotIds, gate.actor.tenantId);
  if (!eligible.ok) return eligible;
  const { slots, skipped, round, tenantName, project } = eligible.data;
  const subject = parsed.data.subject?.trim() || defaultClientReviewSubject(tenantName, project.name, round);
  let url: string | null = null;
  try {
    url = buildPublicLink("clientReview", "링크는-발송-시-수신자별로-생성됩니다");
  } catch {
    url = "/l/링크는-발송-시-수신자별로-생성됩니다";
  }
  const mail = composeClientReviewMail({
    tenantName,
    projectName: project.name,
    clientName: project.client_name,
    periodText: formatPeriod(project.starts_on, project.ends_on),
    round,
    recipientName: parsed.data.recipientName?.trim() || null,
    greeting: parsed.data.greeting ?? null,
    sessions: slots.map((s) => ({
      slotLabel: s.slotLabel,
      scheduleText: s.scheduleText,
      candidateCount: s.candidates.length,
      staffMemo: parsed.data.memos?.[s.slotId]?.trim() || null,
    })),
    method: parsed.data.method,
    url,
    senderName: gate.actor.name,
    subject,
  });
  return {
    ok: true,
    preview: {
      round,
      roundLabel: clientReviewRoundLabel(round),
      subject,
      html: mail.html,
      text: mail.text,
      pdfFileName: parsed.data.method === "link" ? null : `${project.name} 섭외계획 ${clientReviewRoundLabel(round)}.pdf`,
      sessions: slots.map((s) => ({
        slotId: s.slotId,
        label: s.slotLabel,
        candidateCount: s.candidates.length,
        targetNames: s.candidates.filter((c) => c.isTarget).map((c) => c.name),
        backupNames: s.candidates.filter((c) => !c.isTarget).map((c) => c.name),
      })),
      skipped,
      practice: project.is_practice || practiceFromUser(gate.actor.user),
    },
  };
}

// ─── 발송 ─────────────────────────────────────────────────────────────────────────

const sendSchema = previewSchema.extend({
  contactIds: z.array(z.string().uuid()).max(20),
  /** 저장하지 않고 이번만 보내는 주소 */
  extraEmails: z.array(z.string().trim().email("이메일 형식을 확인하세요.")).max(10).optional(),
});

export type ClientReviewSendResult =
  | { ok: true; sent: { email: string; name: string | null; url: string | null }[]; failed: { email: string; reason: string }[]; round: number; testMode: boolean }
  | { ok: false; error: string };

export async function sendClientReviewMail(
  projectId: string,
  input: z.infer<typeof sendSchema>
): Promise<ClientReviewSendResult> {
  const parsed = sendSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "입력값을 확인하세요." };
  const gate = await requireProjectTeam(projectId, "exec:clientReview");
  if (!gate.ok) return gate;
  // 외부로 나가는 발송 — 섭외 요청 발송과 같은 권한선(레벨 4)
  const exec = await requireExecGrade("engagementRequest");
  if (!exec.ok) return exec;

  const supabase = createClient();
  const contactIds = parsed.data.contactIds;
  const { data: contacts } = contactIds.length
    ? await supabase.from("project_client_contacts").select("id, name, email").eq("project_id", projectId).in("id", contactIds)
    : { data: [] as { id: string; name: string; email: string }[] };
  const recipients: { name: string | null; email: string }[] = [
    ...(contacts ?? []).map((c) => ({ name: c.name, email: c.email })),
    ...(parsed.data.extraEmails ?? []).map((e) => ({ name: null, email: e.toLowerCase() })),
  ];
  const seen = new Set<string>();
  const uniqueRecipients = recipients.filter((r) => (seen.has(r.email) ? false : (seen.add(r.email), true)));
  if (uniqueRecipients.length === 0) {
    return { ok: false, error: "받는 사람을 한 명 이상 고르거나 입력하세요." };
  }

  const eligible = await resolveEligible(projectId, parsed.data.slotIds, gate.actor.tenantId);
  if (!eligible.ok) return eligible;
  const { slots, skipped, round, tenantName, project } = eligible.data;
  if (slots.length === 0) {
    return {
      ok: false,
      error: skipped[0]
        ? `보낼 수 있는 세션이 없습니다. ${skipped[0].label}: ${skipped[0].reason}`
        : "보낼 세션이 없습니다.",
    };
  }
  const subject = parsed.data.subject?.trim() || defaultClientReviewSubject(tenantName, project.name, round);
  const method: ClientReviewSendMethod = parsed.data.method;
  const greeting = parsed.data.greeting?.trim() || null;
  const memos = parsed.data.memos ?? {};
  const periodText = formatPeriod(project.starts_on, project.ends_on);
  const now = new Date().toISOString();

  const sent: Extract<ClientReviewSendResult, { ok: true }>["sent"] = [];
  const failed: Extract<ClientReviewSendResult, { ok: true }>["failed"] = [];
  let testMode = false;
  const createdReviewIds: string[] = [];

  for (const recipient of uniqueRecipients) {
    const token = generateLinkToken();
    const { data: review, error } = await supabase
      .from("client_plan_reviews")
      .insert({
        tenant_id: gate.actor.tenantId,
        project_id: projectId,
        round,
        token_hash: hashLinkToken(token),
        subject,
        recipient_name: recipient.name,
        recipient_email: recipient.email,
        send_method: method,
        greeting,
        sent_by: gate.actor.userId,
        sent_at: now,
      })
      .select("id")
      .single();
    if (error || !review) {
      failed.push({ email: recipient.email, reason: isMissingTableError(error) ? NOT_READY : "발송 기록을 만들지 못했습니다 (시스템 결함)." });
      continue;
    }
    // 세션·후보 스냅샷
    const { data: sessionRows, error: sessionsError } = await supabase
      .from("client_plan_review_sessions")
      .insert(
        slots.map((s, i) => ({
          tenant_id: gate.actor.tenantId,
          review_id: review.id,
          slot_id: s.slotId,
          slot_label: s.slotLabel,
          schedule_text: s.scheduleText,
          location_name: s.locationName,
          role_text: s.roleText,
          required_count: s.requiredCount,
          staff_memo: memos[s.slotId]?.trim() || null,
          sort_order: i,
        }))
      )
      .select("id, slot_id");
    if (sessionsError || !sessionRows) {
      await supabase.from("client_plan_reviews").delete().eq("id", review.id);
      failed.push({ email: recipient.email, reason: "세션 스냅샷을 저장하지 못했습니다 (시스템 결함)." });
      continue;
    }
    const sessionIdBySlot = new Map(sessionRows.map((r) => [r.slot_id, r.id]));
    const candidateRows = slots.flatMap((s) =>
      s.candidates.map((c) => ({
        tenant_id: gate.actor.tenantId,
        review_id: review.id,
        review_session_id: sessionIdBySlot.get(s.slotId) as string,
        position_id: c.positionId,
        expert_id: c.expertId,
        rank: c.rank,
        is_target: c.isTarget,
        name: c.name,
        affiliation: c.affiliation,
      }))
    );
    if (candidateRows.length > 0) {
      await supabase.from("client_plan_review_candidates").insert(candidateRows);
    }
    createdReviewIds.push(review.id);

    let url: string | null = null;
    if (method !== "pdf") {
      try {
        url = buildPublicLink("clientReview", token);
      } catch {
        url = `/l/${token}`;
      }
    }
    const mail = composeClientReviewMail({
      tenantName,
      projectName: project.name,
      clientName: project.client_name,
      periodText,
      round,
      recipientName: recipient.name,
      greeting,
      sessions: slots.map((s) => ({
        slotLabel: s.slotLabel,
        scheduleText: s.scheduleText,
        candidateCount: s.candidates.length,
        staffMemo: memos[s.slotId]?.trim() || null,
      })),
      method,
      url,
      senderName: gate.actor.name,
      subject,
    });
    let attachments: { filename: string; content: string; contentType: string }[] | undefined;
    if (method !== "link") {
      try {
        const doc: ClientPlanDoc = {
          reviewId: review.id,
          round,
          tenantName,
          projectName: project.name,
          clientName: project.client_name,
          periodText,
          greeting,
          recipientName: recipient.name,
          sentAt: now,
          revoked: false,
          sessions: slots.map((s) => ({
            reviewSessionId: sessionIdBySlot.get(s.slotId) as string,
            slotId: s.slotId,
            slotLabel: s.slotLabel,
            scheduleText: s.scheduleText,
            locationName: s.locationName,
            roleText: s.roleText,
            requiredCount: s.requiredCount,
            staffMemo: memos[s.slotId]?.trim() || null,
            candidates: s.candidates.map((c) => ({ rank: c.rank, isTarget: c.isTarget, name: c.name, affiliation: c.affiliation })),
          })),
          replies: [],
        };
        const pdf = await renderClientPlanReviewPdf(doc);
        attachments = [
          {
            filename: `${project.name.replace(/[\\/:*?"<>|]/g, "_")}_섭외계획_${clientReviewRoundLabel(round).replace(/\s/g, "")}.pdf`,
            content: pdf.toString("base64"),
            contentType: "application/pdf",
          },
        ];
      } catch (e) {
        console.warn("[client-plan-review] pdf render failed:", e instanceof Error ? e.message : e);
        if (method === "pdf") {
          failed.push({ email: recipient.email, reason: "PDF를 만들지 못했습니다 (시스템 결함). ‘버튼(링크)’ 방식으로 다시 시도해 주세요." });
          await supabase.from("client_plan_reviews").update({ revoked_at: now }).eq("id", review.id);
          continue;
        }
        // both → 링크만이라도 보낸다
      }
    }
    const result = await sendTenantEmail({
      tenantId: gate.actor.tenantId,
      senderUserId: gate.actor.userId,
      messageType: "transactional",
      subject,
      body: mail.text,
      html: mail.html,
      recipients: [{ email: recipient.email, expertId: null, name: recipient.name ?? recipient.email }],
      projectId,
      purpose: "client_review",
      ...(attachments ? { attachments } : {}),
    });
    if (!result.ok) {
      failed.push({ email: recipient.email, reason: result.error });
      await supabase.from("client_plan_reviews").update({ revoked_at: now }).eq("id", review.id);
      continue;
    }
    if (result.summary.failed > 0 && result.summary.sent === 0) {
      failed.push({ email: recipient.email, reason: "메일 공급자가 발송을 거부했습니다. 이메일 대장에서 사유를 확인하세요." });
      await supabase.from("client_plan_reviews").update({ revoked_at: now }).eq("id", review.id);
      continue;
    }
    testMode = testMode || result.summary.testMode;
    sent.push({ email: recipient.email, name: recipient.name, url });
  }

  if (sent.length === 0) {
    return { ok: false, error: failed[0]?.reason ?? SYSTEM_FAIL };
  }

  // 세션 단계 → 발주처 검토 (회신 대기). 섭외진행 중 세션은 위에서 제외됐다
  const prevStages = await loadSlotWorkStages(projectId, supabase);
  for (const s of slots) {
    const { error } = await supabase
      .from("engagement_slots")
      .update({
        work_stage: "client_review",
        work_stage_note: null,
        work_stage_at: now,
        work_stage_by: gate.actor.userId,
      })
      .eq("id", s.slotId);
    if (error) console.warn("[client-plan-review] work_stage update failed:", error.message);
    await logSlotStageEvent(supabase, {
      tenantId: gate.actor.tenantId,
      projectId,
      slotId: s.slotId,
      stage: "client_review",
      prevStage: prevStages.bySlot.get(s.slotId)?.workStage ?? "approved",
      source: "user",
      note: `발주처 ${clientReviewRoundLabel(round)} 메일 발송 — ${sent.map((r) => r.name ?? r.email).join(", ")}`,
      actorUserId: gate.actor.userId,
    });
  }
  await supabase.from("audit_logs").insert({
    tenant_id: gate.actor.tenantId,
    actor_auth_user_id: gate.actor.userId,
    actor_role: gate.actor.role,
    action: "client_plan_review.sent",
    resource_type: "project",
    resource_id: projectId,
    after_data: {
      review_ids: createdReviewIds,
      round,
      method,
      slot_ids: slots.map((s) => s.slotId),
      recipients: sent.map((r) => r.email),
      failed: failed.map((f) => f.email),
    },
  });
  revalidate();
  return { ok: true, sent, failed, round, testMode };
}

// ─── 수기 회신 · 회수 ─────────────────────────────────────────────────────────────

const manualReplySchema = z.object({
  reviewId: z.string().uuid(),
  slotId: z.string().uuid().nullable(),
  body: z.string().trim().min(1, "회신 내용을 입력하세요.").max(4000, "회신은 4,000자 이내로 적어 주세요."),
  respondentName: z.string().trim().max(100).optional(),
});

/** 담당자 수기 회신 입력 — PDF로만 보냈거나 전화·메일로 회신이 왔을 때 */
export async function addManualClientReply(projectId: string, input: z.infer<typeof manualReplySchema>): Promise<Result> {
  const parsed = manualReplySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "입력값을 확인하세요." };
  const gate = await requireProjectTeam(projectId, "exec:clientReview");
  if (!gate.ok) return gate;
  const supabase = createClient();
  const { data: review } = await supabase
    .from("client_plan_reviews")
    .select("id, round")
    .eq("id", parsed.data.reviewId)
    .eq("project_id", projectId)
    .maybeSingle();
  if (!review) return { ok: false, error: "발송 기록을 찾을 수 없습니다 (열람 범위 밖이거나 삭제됨)." };
  let reviewSessionId: string | null = null;
  if (parsed.data.slotId) {
    const { data: rs } = await supabase
      .from("client_plan_review_sessions")
      .select("id")
      .eq("review_id", review.id)
      .eq("slot_id", parsed.data.slotId)
      .maybeSingle();
    if (!rs) return { ok: false, error: "이 발송에 포함되지 않은 세션입니다. 전체 요청사항으로 남기거나 다른 발송을 고르세요." };
    reviewSessionId = rs.id;
  }
  const now = new Date().toISOString();
  const { error } = await supabase.from("client_plan_review_replies").insert({
    tenant_id: gate.actor.tenantId,
    review_id: review.id,
    slot_id: parsed.data.slotId,
    review_session_id: reviewSessionId,
    body: parsed.data.body,
    respondent_name: parsed.data.respondentName?.trim() || null,
    source: "manual",
    created_by: gate.actor.userId,
    created_at: now,
  });
  if (error) return { ok: false, error: await explainActionError(error.message, SYSTEM_FAIL) };
  await supabase.from("client_plan_reviews").update({ last_replied_at: now }).eq("id", review.id);
  if (parsed.data.slotId) {
    await logSlotStageEvent(supabase, {
      tenantId: gate.actor.tenantId,
      projectId,
      slotId: parsed.data.slotId,
      stage: "client_review",
      prevStage: "client_review",
      source: "user",
      note: `발주처 회신 수기 입력 (${clientReviewRoundLabel(review.round)})`,
      actorUserId: gate.actor.userId,
    });
  }
  await supabase.from("audit_logs").insert({
    tenant_id: gate.actor.tenantId,
    actor_auth_user_id: gate.actor.userId,
    actor_role: gate.actor.role,
    action: "client_plan_review.manual_reply",
    resource_type: "client_plan_review",
    resource_id: review.id,
    after_data: { slot_id: parsed.data.slotId, project_id: projectId },
  });
  revalidate();
  return { ok: true };
}

/** 링크 회수 — 유효기간이 없으므로 닫는 유일한 길 */
export async function revokeClientPlanReview(projectId: string, reviewId: string): Promise<Result> {
  if (!z.string().uuid().safeParse(reviewId).success) return { ok: false, error: "발송 기록을 확인하세요." };
  const gate = await requireProjectTeam(projectId, "exec:clientReview");
  if (!gate.ok) return gate;
  const supabase = createClient();
  const { data: review } = await supabase
    .from("client_plan_reviews")
    .select("id, revoked_at")
    .eq("id", reviewId)
    .eq("project_id", projectId)
    .maybeSingle();
  if (!review) return { ok: false, error: "발송 기록을 찾을 수 없습니다 (열람 범위 밖이거나 삭제됨)." };
  if (review.revoked_at) return { ok: false, error: "이미 회수된 링크입니다." };
  const { error } = await supabase
    .from("client_plan_reviews")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", reviewId);
  if (error) return { ok: false, error: await explainActionError(error.message, SYSTEM_FAIL) };
  await supabase.from("audit_logs").insert({
    tenant_id: gate.actor.tenantId,
    actor_auth_user_id: gate.actor.userId,
    actor_role: gate.actor.role,
    action: "client_plan_review.revoked",
    resource_type: "client_plan_review",
    resource_id: reviewId,
    after_data: { project_id: projectId },
  });
  revalidate();
  return { ok: true };
}

/** 발주처 회신 뒤 담당자가 '검토 마침' — 클릭 단계를 비워 결재 완료로 돌아간다 (후보 변경 없음) */
export async function finishClientReview(projectId: string, slotId: string): Promise<Result> {
  if (!z.string().uuid().safeParse(slotId).success) return { ok: false, error: "세션을 확인하세요." };
  const gate = await requireProjectTeam(projectId, "exec:clientReview");
  if (!gate.ok) return gate;
  const supabase = createClient();
  const { error } = await supabase
    .from("engagement_slots")
    .update({ work_stage: null, work_stage_note: null, work_stage_at: new Date().toISOString(), work_stage_by: gate.actor.userId })
    .eq("id", slotId)
    .eq("project_id", projectId)
    .eq("work_stage", "client_review");
  if (error) return { ok: false, error: await explainActionError(error.message, SYSTEM_FAIL) };
  await logSlotStageEvent(supabase, {
    tenantId: gate.actor.tenantId,
    projectId,
    slotId,
    stage: "approved",
    prevStage: "client_review",
    source: "user",
    note: "발주처 검토 마침 (후보 변경 없음)",
    actorUserId: gate.actor.userId,
  });
  revalidate();
  return { ok: true };
}
