"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { deniedExec } from "@/lib/monitoring/action-denials";
import { canExecTenant } from "@/lib/auth/exec-policy";
import { roleFromUser, tenantIdFromUser } from "@/lib/auth/tenant";
import { getTenantModules, isExpertsLite } from "@/lib/modules/server";
import { buildPublicLink } from "@/lib/routing/links";
import { generateLinkToken, hashLinkToken } from "@/lib/auth/tokens";
import { ENGAGEMENT_EXPIRES_DAYS } from "@/lib/integrations/engagements";
import { formatEventSchedule } from "@/lib/integrations/engagement-roles";
import { FEE_UNDECIDED_LINE, feeTermsLines, sendEngagementSms } from "@/lib/integrations/engagement-sms";
import { sendEngagementEmail } from "@/lib/integrations/engagement-email";
import { composeEngagementRequestMail } from "@/lib/email/mail-templates";
import { formatKstDateTimeFull, roleTypeLabel } from "@/lib/integrations/engagement-roles";
import { feeTermsFeeLine } from "@/lib/sessions/fees";
import { loadEngagementFeeTerms } from "@/lib/integrations/engagement-terms";
import {
  logEngagementEvent,
  staffActorLabel,
} from "@/lib/integrations/engagement-events";
import { notifyExpert } from "@/lib/experts/notifications";
import { logAudit } from "@/lib/audit/log";
import { blockInPractice } from "@/lib/practice/server";
import { gateDeputyAction } from "@/lib/integrations/deputy-approvals";

export type ReminderResult =
  | { ok: true }
  | {
      ok: false;
      error: string;
      /** 부PM 게이트 거부 — 화면이 그 자리에서 승인 요청 UI를 띄운다 (검수 A1) */
      needsPmApproval?: true;
      projectId?: string | null;
    };


/**
 * 미회신 섭외 재안내 (리마인드 · 링크 재발급).
 *
 * 새 섭외건을 만들지 않는다 — 같은 건에 대해 동의 링크만 다시 발급해 보낸다.
 * 새 건을 만들면 전문가 화면에 같은 요청이 두 개로 보이고 자리(포지션)도 두 번
 * 잠긴다.
 *
 * **이전 링크는 이때 무효가 된다.** 토큰은 해시로만 저장하므로(원문 미보관)
 * 기존 링크를 그대로 다시 보낼 방법이 없다. 되살릴 수 없는 값을 되살린 척하는
 * 대신, 새 링크를 발급하고 문자에 그 사실을 밝힌다.
 *
 * 회신 마감도 함께 연장한다 — 만료가 임박한 채로 재안내하면 안내받고도 못 누른다.
 *
 * 업무연락이므로 광고 수신동의와 무관하다 (CLAUDE.md §5-1).
 */
export async function remindEngagement(
  engagementId: string
): Promise<ReminderResult> {
  if (!hasSupabaseEnv()) {
    return { ok: false, error: "서버 설정이 완료되지 않았습니다." };
  }
  const practice = await blockInPractice("sending");
  if (!practice.ok) return practice;

  const modules = await getTenantModules();
  if (!modules.experts) {
    return { ok: false, error: "전문가 모듈이 비활성화된 테넌트입니다." };
  }
  // 라이트 모드 — 재안내는 문자 발송 그 자체라 건별로 막는다. 발송 없이
  // 이벤트만 남기면 이력이 '보낸 것처럼' 보인다 (규칙 거부, §12-9).
  if (await isExpertsLite()) {
    return {
      ok: false,
      error:
        "라이트 모드에서는 문자 재안내를 보내지 않습니다. 전화로 확인한 뒤 '섭외 완료(수락서 생성)' 버튼으로 처리하세요. 발송이 필요하면 설정 > 기업관리에서 라이트 모드를 끌 수 있습니다.",
    };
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
  if (!(await canExecTenant("acceptanceSend", user))) {
    return { ok: false, error: await deniedExec("acceptanceSend") };
  }

  const { data: engagement } = await supabase
    .from("expert_engagements")
    .select(
      "id, expert_id, project_id, status, program_name, session_name, role_type, role_description, fee_amount, event_summary, special_notes, starts_on, ends_on, starts_time, ends_time, schedule_text, location_name, location_address, token_expires_at, bundle_id"
    )
    .eq("id", engagementId)
    .maybeSingle();
  if (!engagement) return { ok: false, error: "섭외 건을 찾을 수 없습니다." };
  if (engagement.status !== "requested") {
    return { ok: false, error: "회신 대기 중인 건만 재안내할 수 있습니다." };
  }

  // 부PM 실행 게이트 — 외부로 나가는 발송이다. 재안내는 세션 문자가 아니라
  // 섭외 건의 링크 재발급이므로 별도 action_type + engagement 대상으로 건다
  // (검수 A1 — 이전에는 session_sms/targetId null이라 승인 규약이 어긋났다).
  if (engagement.project_id) {
    const gate = await gateDeputyAction({
      projectId: engagement.project_id,
      actionType: "engagement.remind",
      targetId: engagementId,
    });
    if (!gate.ok) {
      return {
        ok: false,
        error: gate.error,
        ...(gate.needsPmApproval
          ? { needsPmApproval: true as const, projectId: engagement.project_id }
          : {}),
      };
    }
  }

  // 동의 링크 재발급 — 토큰 원문은 저장하지 않으므로 기존 링크를 재사용할 수 없다.
  // 상태를 다시 확인하며 갱신한다(그 사이 수락됐으면 덮어쓰지 않는다).
  const token = generateLinkToken();
  const expiresAt = new Date(
    Date.now() + ENGAGEMENT_EXPIRES_DAYS * 24 * 3600 * 1000
  ).toISOString();
  const { data: updated } = await supabase
    .from("expert_engagements")
    .update({ token_hash: hashLinkToken(token), token_expires_at: expiresAt })
    .eq("id", engagementId)
    .eq("status", "requested")
    .select("id")
    .maybeSingle();
  if (!updated) {
    return { ok: false, error: "그 사이 상태가 바뀌었습니다. 새로고침 후 확인해 주세요." };
  }

  // 묶음 발송 건이면 묶음 링크(/b) 마감도 같이 늘린다 — 건 마감만 늘리면
  // "어제 받은 묶음 링크는 만료, 오늘 링크는 유효"가 된다. 묶음 상태 전환은
  // service_role 전용이라 admin 클라이언트로 (E2E 검수 전문가 P2-7)
  // 마감 지난 링크를 한 번 열었으면 묶음이 이미 expired로 바뀌어 있다 — 마감만
  // 늘리면 링크는 여전히 죽어 있으므로 상태도 되살린다. admin은 RLS를 우회하니
  // tenant_id를 직접 건다.
  if (engagement.bundle_id) {
    const admin = createAdminClient();
    await admin
      .from("engagement_bundles")
      .update({ token_expires_at: expiresAt, status: "requested" })
      .eq("id", engagement.bundle_id)
      .eq("tenant_id", tenantId)
      .in("status", ["requested", "expired"])
      .lt("token_expires_at", expiresAt);
    // 같은 묶음의 다른 세션 건도 마감을 같이 늘린다 — 건별 마감은 만료 크론이
    // 따로 보므로, 이 건만 늘리면 문자가 "묶음 링크도 같은 마감까지"라고
    // 말해 놓고 나머지 세션은 그 사이 만료·자리 해제된다 (리뷰 H1)
    await admin
      .from("expert_engagements")
      .update({ token_expires_at: expiresAt })
      .eq("bundle_id", engagement.bundle_id)
      .eq("tenant_id", tenantId)
      .eq("status", "requested")
      .neq("id", engagementId)
      .lt("token_expires_at", expiresAt);
  }

  const { data: tenant } = await supabase
    .from("tenants")
    .select("name")
    .eq("id", tenantId)
    .maybeSingle();

  // 기간 섭외(컨설팅 34번)는 종료일까지 — 재안내가 하루짜리로 읽히면 안 된다.
  // 요청 시점 일정 문구 스냅샷(여러 날·회차·진행 방식)이 있으면 그것을 쓴다 (2026-09-21)
  const schedule =
    engagement.schedule_text ??
    formatEventSchedule(
      engagement.starts_on,
      engagement.ends_on,
      engagement.starts_time,
      engagement.ends_time
    );
  const deadline = new Date(expiresAt).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // 전문가 알림함에는 항상 남긴다(문자 설정이 없어도 전달은 되어야 한다).
  await notifyExpert({
    expertId: engagement.expert_id,
    category: "engagement_request",
    title: "[재안내] 섭외 요청에 회신이 필요합니다",
    body:
      `${tenant?.name ?? "기업"} · ${engagement.program_name ?? "섭외 요청"}` +
      `${schedule ? ` · ${schedule}` : ""} · 회신 마감 ${deadline}`,
    link: "/expert/engagements",
    tenantId,
  });

  // 재발송 문자도 섭외 요청 문자와 같은 조건(진행 방식·총 회차·회차당 시간·회차당 단가)을 싣는다
  // (기획 지시 2026-09-21). 조회 실패는 조건 없이 보낸다 — 재안내를 죽이지 않는다
  const feeTerms = await loadEngagementFeeTerms(supabase, engagementId).catch(() => null);
  const termLines = feeTermsLines(feeTerms);
  const consentUrl = buildPublicLink("engagementConsent", token);

  await sendEngagementSms({
    tenantId,
    senderUserId: user.id,
    expertId: engagement.expert_id,
    engagementIds: [engagementId],
    body: [
      `[재안내] ${tenant?.name ?? "기업"} 섭외 요청에 아직 회신이 없어 다시 안내드립니다.`,
      engagement.bundle_id
        ? `아래 링크로 회신해 주세요(앞서 받은 묶음 링크도 같은 마감까지 쓸 수 있습니다).`
        : `아래 새 링크로 회신해 주세요(이전 링크는 사용할 수 없습니다).`,
      engagement.program_name ?? null,
      schedule ? `일정: ${schedule}` : null,
      ...termLines,
      engagement.location_name ? `장소: ${engagement.location_name}` : null,
      `회신 마감: ${deadline}`,
      consentUrl,
    ]
      .filter(Boolean)
      .join("\n"),
  });

  // 재발송은 문자만 나가고 있었다 — 이메일도 함께 다시 보낸다 (렛츠 보고 2026-12-26). 첫 요청 메일과
  // 같은 작성기·같은 정보량. 이메일이 없는 전문가는 sendEngagementEmail이 조용히 건너뛴다
  {
    const { data: expertRow } = await supabase.from("experts").select("name").eq("id", engagement.expert_id).maybeSingle();
    const mail = composeEngagementRequestMail({
      tenantName: tenant?.name ?? "기업",
      expertName: expertRow?.name ?? null,
      programName: engagement.program_name,
      sessionName: engagement.session_name,
      roleLabel: roleTypeLabel(engagement.role_type) ?? engagement.role_description,
      schedule,
      termLines,
      feeFallbackLine: feeTermsFeeLine(feeTerms)
        ? null
        : engagement.fee_amount !== null
          ? `의뢰비용: ${engagement.fee_amount.toLocaleString("ko-KR")}원`
          : FEE_UNDECIDED_LINE,
      locationLine: engagement.location_name
        ? `${engagement.location_name}${engagement.location_address ? ` (${engagement.location_address})` : ""}`
        : null,
      eventSummary: engagement.event_summary,
      specialNotes: engagement.special_notes,
      deadlineText: formatKstDateTimeFull(expiresAt),
      url: consentUrl,
      acceptUrl: `${consentUrl}?intent=accept`,
      declineUrl: `${consentUrl}?intent=decline`,
    });
    await sendEngagementEmail({
      tenantId,
      senderUserId: user.id,
      expertId: engagement.expert_id,
      subject: `[재안내] ${mail.subject}`,
      body: `[재안내] 아직 회신이 없어 다시 안내드립니다. 이전 링크는 사용할 수 없으며 아래 새 링크로 회신해 주세요.\n\n${mail.text}`,
      html: mail.html,
      projectId: engagement.project_id,
      engagementIds: [engagementId],
      purpose: "engagement_request",
    });
  }

  await logAudit(supabase, user, {
    action: "engagement.remind",
    resourceType: "expert_engagements",
    resourceId: engagementId,
    afterData: { project_id: engagement.project_id },
  });

  await logEngagementEvent({
    tenantId,
    engagementId,
    type: "reminded",
    actorKind: "staff",
    actorLabel: await staffActorLabel(user.id),
  });

  revalidatePath("/[tenantSlug]/experts/engagements", "page");
  return { ok: true };
}
