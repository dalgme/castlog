"use server";

import { cookies, headers } from "next/headers";
import { createHash } from "node:crypto";
import { z } from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { hashLinkToken } from "@/lib/auth/tokens";
import {
  CLIENT_SESSION_HOURS,
  checkClientPassword,
  clientCookieName,
  lookupClientLinkByToken,
  signClientSession,
  verifyClientSession,
} from "@/lib/integrations/client-review";
import { isClientOpinion } from "@/lib/integrations/client-review-shared";
import { lookupClientPlanReviewByToken } from "@/lib/integrations/client-plan-review";
import { logSlotStageEvent } from "@/lib/integrations/session-stage-server";

/**
 * 발주처 검토 공개 액션 (/l/{token}) — 로그인 없음, 토큰 + 비밀번호.
 *  - 비밀번호 확인 → 링크 범위 쿠키(2시간)
 *  - '요청/회신 하기' → 회신 저장 + **링크 자동 회수** + 담당자 쪽지·감사로그
 */

type Result = { ok: true } | { ok: false; error: string };

export async function verifyClientReviewPassword(token: string, password: string): Promise<Result> {
  if (!password || password.length > 64) return { ok: false, error: "비밀번호를 입력하세요." };
  const lookup = await lookupClientLinkByToken(hashLinkToken(token));
  if (!lookup.ok) return { ok: false, error: "이 링크는 더 이상 열 수 없습니다. 요청 기업 담당자에게 문의하세요." };
  const check = await checkClientPassword(lookup.link, password);
  if (!check.ok) return check;
  const expMs = Date.now() + CLIENT_SESSION_HOURS * 3600_000;
  cookies().set(clientCookieName(lookup.link.id), signClientSession(lookup.link.id, lookup.link.password_hash, expMs), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: `/l/${token}`,
    expires: new Date(expMs),
  });
  return { ok: true };
}

const responseSchema = z.object({
  respondentName: z.string().trim().max(60, "이름·직함은 60자 이내로 적어 주세요.").optional(),
  generalComment: z.string().trim().max(4000, "요청사항은 4,000자 이내로 적어 주세요.").optional(),
  items: z
    .array(
      z.object({
        entryId: z.string().uuid(),
        opinion: z.string(),
        comment: z.string().trim().max(1000, "후보별 의견은 1,000자 이내로 적어 주세요.").optional(),
      })
    )
    .max(200),
});

export async function submitClientReviewResponse(token: string, input: z.infer<typeof responseSchema>): Promise<Result> {
  const parsed = responseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "입력값을 확인하세요." };
  const lookup = await lookupClientLinkByToken(hashLinkToken(token));
  if (!lookup.ok) return { ok: false, error: "이 링크는 더 이상 열 수 없습니다 (회수·만료). 요청 기업 담당자에게 문의하세요." };
  const { link, doc } = lookup;
  const cookie = cookies().get(clientCookieName(link.id))?.value;
  if (!verifyClientSession(link.id, link.password_hash, cookie)) {
    return { ok: false, error: "접속이 만료되었습니다. 비밀번호를 다시 입력한 뒤 회신해 주세요." };
  }
  const validEntryIds = new Set(doc.slots.flatMap((s) => s.candidates.map((c) => c.entryId)));
  const items = parsed.data.items.filter((i) => validEntryIds.has(i.entryId) && isClientOpinion(i.opinion));
  const general = parsed.data.generalComment?.trim() || null;
  if (items.length === 0 && !general) {
    return { ok: false, error: "후보별 의견이나 요청사항을 하나 이상 적어 주세요." };
  }

  const admin = createAdminClient();
  const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const ipHash = ip ? createHash("sha256").update(ip).digest("hex").slice(0, 32) : null;
  const { data: response, error } = await admin
    .from("client_review_responses")
    .insert({
      tenant_id: link.tenant_id,
      project_id: link.project_id,
      list_id: link.list_id,
      link_id: link.id,
      round: link.round,
      respondent_name: parsed.data.respondentName?.trim() || null,
      general_comment: general,
      ip_hash: ipHash,
    })
    .select("id")
    .single();
  if (error || !response) return { ok: false, error: "회신을 저장하지 못했습니다 (시스템 오류). 잠시 후 다시 시도해 주세요." };
  if (items.length > 0) {
    const { error: itemsError } = await admin.from("client_review_response_items").insert(
      items.map((i) => ({
        tenant_id: link.tenant_id,
        response_id: response.id,
        entry_id: i.entryId,
        opinion: i.opinion,
        comment: i.comment?.trim() || null,
      }))
    );
    if (itemsError) return { ok: false, error: "후보별 의견을 저장하지 못했습니다 (시스템 오류). 잠시 후 다시 시도해 주세요." };
  }

  // 회신 1회로 링크 자동 회수 (기획 보정 2026-11-07) — 재접속 불가
  const now = new Date().toISOString();
  await admin.from("client_review_links").update({ revoked_at: now, revoke_reason: "replied" }).eq("id", link.id);
  await admin.from("candidate_lists").update({ status: "client_replied" }).eq("id", link.list_id).in("status", ["client_sent", "internal_done"]);
  await admin.from("audit_logs").insert({
    tenant_id: link.tenant_id,
    actor_auth_user_id: null,
    actor_role: "client",
    action: "client_review.replied",
    resource_type: "client_review_response",
    resource_id: response.id,
    after_data: { list_id: link.list_id, link_id: link.id, round: link.round, items: items.length },
  });
  // 담당자 알림은 '내 업무'(발주처 회신 받음)와 발주처 검토 탭이 맡는다 — 쪽지는 사람 사이의 것이라 시스템 발신이 없다
  cookies().delete(clientCookieName(link.id));
  return { ok: true };
}

// ─── 섭외계획 검토 회신 (기획 2026-12-26 §4-2 · §8-4) ─────────────────────────────────

const planReplySchema = z.object({
  respondentName: z.string().trim().max(100, "이름·직함은 100자 이내로 적어 주세요.").optional(),
  general: z.string().trim().max(4000, "요청사항은 4,000자 이내로 적어 주세요.").optional(),
  sessions: z
    .array(
      z.object({
        reviewSessionId: z.string().uuid(),
        body: z.string().trim().min(1).max(4000, "세션별 요청사항은 4,000자 이내로 적어 주세요."),
      })
    )
    .max(100),
});

/**
 * 발주처가 '회신하기' — 비밀번호·쿠키 없음(토큰이 곧 접근권, §8-4). 여러 번 회신할 수 있고 링크는 닫히지 않는다.
 * 저장 후: 발송 last_replied_at · 세션 단계 이력(source=client) · 발송 담당자 쪽지 · 감사로그.
 */
export async function submitClientPlanReply(token: string, input: z.infer<typeof planReplySchema>): Promise<Result> {
  const parsed = planReplySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "입력값을 확인하세요." };
  const lookup = await lookupClientPlanReviewByToken(hashLinkToken(token));
  if (!lookup || !lookup.ok) {
    return { ok: false, error: "이 링크는 더 이상 열 수 없습니다 (요청 기업이 닫음). 담당자에게 새 링크를 요청해 주세요." };
  }
  const { doc, tenantId, projectId, sentBy } = lookup;
  const validSessions = new Map(doc.sessions.map((s) => [s.reviewSessionId, s]));
  const sessionReplies = parsed.data.sessions.filter((s) => validSessions.has(s.reviewSessionId));
  const general = parsed.data.general?.trim() || null;
  if (sessionReplies.length === 0 && !general) {
    return { ok: false, error: "세션별 요청사항이나 전체 요청사항을 하나 이상 적어 주세요." };
  }
  const respondent = parsed.data.respondentName?.trim() || null;
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const rows = [
    ...sessionReplies.map((s) => ({
      tenant_id: tenantId,
      review_id: doc.reviewId,
      slot_id: validSessions.get(s.reviewSessionId)?.slotId ?? null,
      review_session_id: s.reviewSessionId,
      body: s.body,
      respondent_name: respondent,
      source: "client" as const,
      created_at: now,
    })),
    ...(general
      ? [
          {
            tenant_id: tenantId,
            review_id: doc.reviewId,
            slot_id: null,
            review_session_id: null,
            body: general,
            respondent_name: respondent,
            source: "client" as const,
            created_at: now,
          },
        ]
      : []),
  ];
  const { error } = await admin.from("client_plan_review_replies").insert(rows);
  if (error) return { ok: false, error: "회신을 저장하지 못했습니다 (시스템 오류). 잠시 후 다시 시도해 주세요." };
  await admin.from("client_plan_reviews").update({ last_replied_at: now }).eq("id", doc.reviewId);

  // 세션 단계 이력 — 회신 도착 (세션별 회신은 그 세션에, 전체 요청사항은 발송의 모든 세션에)
  const touchedSlotIds = new Set<string>();
  for (const s of sessionReplies) {
    const slotId = validSessions.get(s.reviewSessionId)?.slotId;
    if (slotId) touchedSlotIds.add(slotId);
  }
  if (general) for (const s of doc.sessions) if (s.slotId) touchedSlotIds.add(s.slotId);
  for (const slotId of Array.from(touchedSlotIds)) {
    await logSlotStageEvent(admin, {
      tenantId,
      projectId,
      slotId,
      stage: "client_review",
      prevStage: "client_review",
      source: "client",
      note: `발주처 회신 도착${respondent ? ` — ${respondent}` : ""}`,
      actorUserId: null,
    });
  }
  // 발송 담당자에게 쪽지 — 시스템이 그 사람 이름으로 본인에게 남긴다(알림함 역할). 실패해도 회신은 저장됐다
  if (sentBy) {
    try {
      const { data: project } = await admin.from("projects").select("name, is_practice").eq("id", projectId).maybeSingle();
      await admin.from("staff_notes").insert({
        tenant_id: tenantId,
        sender_user_id: sentBy,
        recipient_user_id: sentBy,
        topic_kind: "project",
        project_id: projectId,
        topic_label: "발주처 회신",
        body: `[발주처 회신] ${project?.name ?? "프로젝트"} 섭외계획 검토에 ${respondent ?? doc.recipientName ?? "발주처"}의 회신이 ${rows.length}건 도착했습니다. 프로젝트 > 섭외후보 등록 탭의 세션 카드에서 확인하고 보완 또는 섭외진행을 고르세요.`,
        is_practice: project?.is_practice ?? false,
      });
    } catch {
      /* 알림은 보조 수단 — 세션 카드·내 업무에 같은 회신이 보인다 */
    }
  }
  await admin.from("audit_logs").insert({
    tenant_id: tenantId,
    actor_auth_user_id: null,
    actor_role: "client",
    action: "client_plan_review.replied",
    resource_type: "client_plan_review",
    resource_id: doc.reviewId,
    after_data: { project_id: projectId, round: doc.round, replies: rows.length, session_replies: sessionReplies.length, general: Boolean(general) },
  });
  return { ok: true };
}
