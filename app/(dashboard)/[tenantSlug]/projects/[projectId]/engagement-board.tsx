import Link from "next/link";
import { ClipboardCheck, FolderClock, Link2Off } from "lucide-react";

import { formatKrw } from "@/lib/approvals/constants";
import { cn } from "@/lib/utils";
import { roleTypeLabel } from "@/lib/integrations/engagement-roles";
import { durationLabel } from "@/lib/integrations/time-duration";
import { describeSchedule } from "@/lib/sessions/schedule";
import { pickDispatchTargets } from "@/lib/integrations/project-engagement";
import {
  ENGAGEMENT_STAGE_DESCRIPTIONS,
  ENGAGEMENT_STAGE_LABELS,
  ENGAGEMENT_STAGE_TONE,
  STAGE_TONE_CLASS,
  type EngagementStage,
} from "@/lib/integrations/engagement-stage";
import type { SlotPlanState } from "@/lib/integrations/engagement-plans";
import {
  deriveSessionStage,
  sessionDispatchGate,
  sessionEditLock,
  type WorkStage,
} from "@/lib/integrations/session-stage";
import type { AdjustTabData } from "@/lib/integrations/adjust-tab-shared";
import { CLIENT_OPINION_LABELS } from "@/lib/integrations/client-review-shared";
import type { ApproverOption } from "@/components/approvals/approver-picker";
import { UnitFeeBulkForm } from "@/components/sessions/unit-fee-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EngagementUrgentCancel } from "@/components/integrations/engagement-urgent-cancel";
import { EngagementCancelButton } from "@/components/integrations/engagement-cancel-button";

import type { SlotRow } from "./slot-table";
import { CandidateList } from "./candidate-list";
import { RequiredCountEditor } from "./required-count-editor";
import { EngagementHistoryDialog } from "./engagement-history-dialog";
import { ManualAcceptButton } from "./manual-accept-button";
import { PlanHistoryTable } from "./plan-history-table";
import { AcceptanceSendDialog } from "./acceptance-send-dialog";
import type { ApprovedPlanRow, ProgressRow } from "./engagement-progress";
import type { UnlinkedEngagement } from "./engagement-workbench";
import { EngagementSessionBoard, type SessionCardData } from "./session-board-client";
import { ClientReviewPanel } from "./client-review-panel";
import type { ClientPlanReviewView, ProjectClientContactView } from "@/lib/integrations/client-plan-review-shared";
import { SessionProgressTable } from "./session-progress-table";
import type { SessionStageEventView } from "./session-stage-buttons";
import type { ProjectStage } from "@/lib/integrations/project-stage";

/**
 * 섭외후보 등록 탭 (기획 승인 2026-12-26 — docs/decisions/engagement-tabs-consolidation.md).
 *
 * 후보 등록 → 내부결재 → 보완 → (발주처 검토) → 섭외진행 → 확정을 **세션 카드 하나**에서 끝낸다.
 * 구 리스트 작성·발주처 검토·섭외후보 조정·승인 목록 및 섭외 진행 4탭의 기능이 여기로 들어왔다.
 * 이 컴포넌트는 서버에서 세션별 단계를 판정하고 본문(후보 표 / 섭외진행 표)을 그려 클라이언트
 * 보드(선택·도구막대·단계 띠)에 넘긴다.
 */

export type SlotWorkStageView = { workStage: WorkStage; note: string | null };

/** 세션 일정 요약 — 날짜 유형·회차·진행 방식까지 (기획 2026-09-21) */
function scheduleLine(slot: SlotRow): string {
  const dur = durationLabel(slot.startsTime, slot.endsTime);
  return `${describeSchedule(slot.schedule)}${
    dur && slot.schedule.dateKind === "individual" && slot.schedule.dates.length <= 1 ? ` (${dur})` : ""
  }`;
}

function fmtKst(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    hour12: false,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function EngagementBoard({
  tenantSlug,
  projectId,
  projectName,
  projectDescription,
  projectStage,
  slots,
  slotPlanStates,
  workStages,
  workStagesKnown,
  rejectionNoteBySlot,
  lastChangeRejectionBySlot,
  approvalIdBySlot,
  planRevisionBySlot,
  eventsBySlot,
  progressRowsBySlot,
  stageByPosition,
  plans,
  approverOptions,
  relayOn,
  approvalsEnabled,
  expertsLite,
  canExecute,
  canInput,
  canCancel,
  canWithdraw,
  canUrgent,
  filledTotal,
  toolbarRight,
  attachmentPanel,
  acceptanceAttachmentPanel,
  unlinked,
  legacy,
  tenantName,
  clientContacts,
  clientReviewsBySlot,
  clientReviewNextRound,
  clientReviewReady,
}: {
  tenantSlug: string;
  projectId: string;
  projectName: string;
  projectDescription: string | null;
  projectStage: ProjectStage;
  slots: SlotRow[];
  /** 세션 → 결재 상태. null = 전자결재 미사용 */
  slotPlanStates: Record<string, SlotPlanState> | null;
  workStages: Record<string, SlotWorkStageView>;
  /** work_stage 컬럼이 있는 DB인가 — 없으면 단계 전환 버튼 대신 안내 */
  workStagesKnown: boolean;
  rejectionNoteBySlot: Record<string, string>;
  lastChangeRejectionBySlot: Record<string, string>;
  approvalIdBySlot: Record<string, string>;
  planRevisionBySlot: Record<string, number>;
  eventsBySlot: Record<string, SessionStageEventView[]>;
  progressRowsBySlot: Record<string, ProgressRow[]>;
  stageByPosition: Record<string, EngagementStage>;
  plans: ApprovedPlanRow[];
  approverOptions: ApproverOption[];
  relayOn: boolean;
  approvalsEnabled: boolean;
  expertsLite: boolean;
  /** 실행(상신·발송·수락서) — 레벨 4 */
  canExecute: boolean;
  /** 입력(후보·단가·첨부) — 레벨 5 */
  canInput: boolean;
  /** 확정 후 긴급 취소 — 레벨 3 */
  canCancel: boolean;
  /** 요청 회수 — 레벨 4 */
  canWithdraw: boolean;
  /** 변경 품의 긴급 진행(전결) — 팀장 이상 */
  canUrgent: boolean;
  /** 프로젝트 전체 수락(filled) 자리 수 — 수락서 송부 대상 */
  filledTotal: number;
  toolbarRight?: React.ReactNode;
  attachmentPanel?: React.ReactNode;
  acceptanceAttachmentPanel?: React.ReactNode;
  unlinked: UnlinkedEngagement[];
  /** 구 리스트 작성·발주처 검토 기록 — 있을 때만 열람용으로 */
  legacy: AdjustTabData | null;
  /** 발주처 검토 메일 (BO-2) */
  tenantName: string | null;
  clientContacts: ProjectClientContactView[];
  clientReviewsBySlot: Record<string, ClientPlanReviewView[]>;
  clientReviewNextRound: number;
  /** client_plan_reviews 표가 있는 DB인가 */
  clientReviewReady: boolean;
}) {
  const sessions: SessionCardData[] = [];
  const bodies: Record<string, React.ReactNode> = {};
  const closedStage =
    projectStage === "closing" || projectStage === "settlement_review" || projectStage === "settled";

  for (const slot of slots) {
    const live = slot.positions.filter((p) => p.status !== "canceled");
    const filledCount = live.filter((p) => p.status === "filled").length;
    const assignedCount = live.filter((p) => p.expertName || p.assignedExpertName).length;
    const inFlightCount = live.filter((p) => p.status === "requested" || p.status === "filled").length;
    const planState: SlotPlanState | "module_off" = slotPlanStates
      ? (slotPlanStates[slot.id] ?? "none")
      : "module_off";
    const work = workStages[slot.id] ?? { workStage: null, note: null };
    const slotReviews = clientReviewsBySlot[slot.id] ?? [];
    // 회신 도착 = 가장 최근 회차의 발송 중 하나라도 회신이 있다
    const latestRound = slotReviews.length > 0 ? Math.max(...slotReviews.map((r) => r.round)) : 0;
    const clientReplied = slotReviews.some(
      (r) => r.round === latestRound && r.replies.some((x) => x.slotId === slot.id || x.slotId === null)
    );
    const view = deriveSessionStage({
      completedAt: slot.completedAt,
      filledCount,
      requiredCount: slot.requiredCount,
      planState,
      workStage: work.workStage,
      clientReplied,
    });
    const lock = sessionEditLock(view);
    const editable = canInput && !closedStage && !lock.locked && view.stage !== "closed";

    const reason =
      view.reasonKind === "rejected"
        ? (rejectionNoteBySlot[slot.id] ?? null)
        : view.reasonKind === "work"
          ? work.note
          : view.reasonKind === "changed"
            ? "승인된 계획과 현재 후보·인원·비용·일정이 다릅니다. 내부결재(변경 품의)를 다시 받거나, 변경 품의를 생략하고 섭외진행을 시작할 수 있습니다."
            : null;

    const canSubmit =
      approvalsEnabled &&
      !closedStage &&
      workStagesKnown &&
      (view.stage === "draft" || view.stage === "revising") &&
      (planState === "none" || planState === "rejected" || planState === "changed");
    const canStart =
      !closedStage &&
      workStagesKnown &&
      view.stage !== "engaging" &&
      view.stage !== "in_approval" &&
      view.stage !== "confirmed" &&
      view.stage !== "closed" &&
      (planState === "approved" || planState === "changed" || planState === "module_off");
    const canRevert =
      !closedStage &&
      workStagesKnown &&
      (view.stage === "engaging" || view.stage === "approved" || view.stage === "client_review");
    const canFinishRevising =
      !closedStage &&
      view.stage === "revising" &&
      view.reasonKind === "work" &&
      planState !== "changed";
    // 발주처 검토 메일 — 결재 완료 세션, 승인 뒤 바뀐 세션(보완 재검토, §8-2), 검토 중 재발송. 결재 모듈이 없는 회사는 후보가 있으면 언제든
    const canClientMail =
      clientReviewReady &&
      !closedStage &&
      assignedCount > 0 &&
      view.stage !== "engaging" &&
      view.stage !== "in_approval" &&
      view.stage !== "confirmed" &&
      view.stage !== "closed" &&
      (planState === "approved" || planState === "changed" || planState === "module_off");

    const sorted = live
      .slice()
      .sort((a, b) => a.rank - b.rank)
      .map((p) => ({ status: p.status, assigned_expert_id: p.assignedExpertId }));
    const dispatchable =
      view.stage === "engaging" ? pickDispatchTargets(sorted, slot.requiredCount, false).length : 0;
    const dispatchGate = sessionDispatchGate({
      planState,
      workStage: work.workStage,
      workStageKnown: workStagesKnown,
    });

    sessions.push({
      slotId: slot.id,
      title: slot.sessionName ?? roleTypeLabel(slot.roleType) ?? slot.roleType,
      scheduleLine: scheduleLine(slot),
      location: slot.locationName,
      requiredCount: slot.requiredCount,
      assignedCount,
      filledCount,
      inFlightCount,
      view,
      reason,
      lastChangeRejection: lastChangeRejectionBySlot[slot.id] ?? null,
      approvalId: approvalIdBySlot[slot.id] ?? null,
      planRevision: planRevisionBySlot[slot.id] ?? null,
      dispatchable,
      lockReason: lock.locked ? lock.reason : null,
      events: eventsBySlot[slot.id] ?? [],
      can: {
        submit: canSubmit,
        start: canStart,
        startSkipsChange: planState === "changed",
        revert: canRevert,
        finishRevising: canFinishRevising,
        clientMail: canClientMail,
        dispatch: view.stage === "engaging" && !closedStage,
      },
    });

    const showProgress = view.stage === "engaging" || view.stage === "confirmed" || view.stage === "closed";
    const reviewPanel =
      slotReviews.length > 0 ? (
        <ClientReviewPanel
          projectId={projectId}
          slotId={slot.id}
          slotLabel={slot.sessionName ?? roleTypeLabel(slot.roleType) ?? slot.roleType}
          reviews={slotReviews}
          inClientReviewStage={view.stage === "client_review"}
          canManage={canExecute && !closedStage}
        />
      ) : null;
    const body = showProgress ? (
      <SessionProgressTable
        tenantSlug={tenantSlug}
        projectId={projectId}
        projectName={projectName}
        projectDescription={projectDescription}
        rows={progressRowsBySlot[slot.id] ?? []}
        canManage={canExecute && view.stage === "engaging"}
        canCancel={canCancel}
        canWithdraw={canWithdraw}
        expertsLite={expertsLite}
        dispatchBlocked={dispatchGate.ok ? null : dispatchGate.reason}
      />
    ) : (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <RequiredCountEditor
            key={`${slot.id}:${slot.requiredCount}`}
            slotId={slot.id}
            value={slot.requiredCount}
            candidateCount={slot.positions.length}
            editable={editable}
          />
          <UnitFeeBulkForm
            key={`${slot.id}:${slot.hourlyFeeOnline ?? ""}:${slot.hourlyFeeOffline ?? ""}:${slot.unitFeeOnline ?? ""}:${slot.unitFeeOffline ?? ""}:${slot.schedule.hoursPerSession ?? ""}`}
            slotId={slot.id}
            deliveryMode={slot.schedule.deliveryMode}
            hours={slot.schedule.hoursPerSession}
            online={slot.unitFeeOnline}
            offline={slot.unitFeeOffline}
            hourlyOnline={slot.hourlyFeeOnline}
            hourlyOffline={slot.hourlyFeeOffline}
            editable={editable}
          />
        </div>
        <CandidateList
          tenantSlug={tenantSlug}
          projectId={projectId}
          slotId={slot.id}
          requiredCount={slot.requiredCount}
          positions={slot.positions}
          stageByPosition={stageByPosition}
          canManage={canInput}
          canWithdraw={canWithdraw}
          // 요청·수락 처리는 섭외진행 단계의 표에서 — 여기서는 후보 편집만 (기획 2026-12-26)
          canExecute={false}
          expertsLite={expertsLite}
          editable={editable}
          schedule={slot.schedule}
          slotUnitOnline={slot.unitFeeOnline}
          slotUnitOffline={slot.unitFeeOffline}
          slotHourlyOnline={slot.hourlyFeeOnline}
          slotHourlyOffline={slot.hourlyFeeOffline}
        />
      </div>
    );
    bodies[slot.id] = reviewPanel ? (
      <div className="space-y-3">
        {reviewPanel}
        {body}
      </div>
    ) : (
      body
    );
  }

  const engagingCount = sessions.filter((s) => s.view.stage === "engaging").length;
  const showAcceptance =
    !expertsLite &&
    canExecute &&
    (projectStage === "requesting" || projectStage === "accepted_all" || projectStage === "letters_sent");

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle className="text-base">섭외후보 등록 · 진행</CardTitle>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                세션마다 후보를 등록하고 <b>내부결재 → 보완 → 섭외진행 → 확정</b>까지 이 화면에서 진행합니다.
                세션을 골라 한 번에 상신하거나 세션별로 따로 올릴 수 있고, 단계 띠에서 지금 할 수 있는 전환을
                바로 누릅니다. 확정 명단·안내문자·종료는 ‘섭외 확정’ 탭입니다.
              </p>
            </div>
          </div>
          {!workStagesKnown && (
            <p className="rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
              세션 단계 기능(마이그레이션 0019)이 아직 이 데이터베이스에 적용되지 않았습니다. 단계 전환
              버튼은 적용 뒤에 열립니다 (시스템 상태).
            </p>
          )}
          {closedStage && (
            <p className="rounded-md border bg-secondary/50 p-2 text-xs text-muted-foreground">
              종료·지급 단계의 프로젝트입니다 — 섭외 단계 전환과 후보 편집은 닫혀 있습니다.
            </p>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {slots.length === 0 ? (
            <div className="rounded-lg border border-dashed p-4 text-sm">
              <p className="text-muted-foreground">
                아직 세션이 없습니다. 섭외는 세션의 <strong>전문가 코드넘버</strong> 단위로 진행되므로, 먼저
                세션(날짜·역할·필요인원)을 등록해야 합니다.
              </p>
              <Button asChild size="sm" className="mt-3">
                <Link href={`/${tenantSlug}/projects/${projectId}?tab=basic`}>기본설정 탭에서 세션 등록</Link>
              </Button>
            </div>
          ) : (
            <EngagementSessionBoard
              tenantSlug={tenantSlug}
              projectId={projectId}
              projectName={projectName}
              projectDescription={projectDescription}
              sessions={sessions}
              bodies={bodies}
              approverOptions={approverOptions}
              relayOn={relayOn}
              approvalsEnabled={approvalsEnabled}
              expertsLite={expertsLite}
              canExecute={canExecute}
              canUrgent={canUrgent}
              clientReview={
                clientReviewReady
                  ? { projectName, tenantName, contacts: clientContacts, nextRound: clientReviewNextRound }
                  : null
              }
              toolbarRight={
                <>
                  {showAcceptance && (
                    <AcceptanceSendDialog
                      projectId={projectId}
                      targetCount={filledTotal}
                      alreadySent={projectStage === "letters_sent"}
                      disabled={projectStage === "requesting"}
                      disabledReason="아직 전원이 수락하지 않았습니다. 전원 수락 후 열립니다."
                    />
                  )}
                  {toolbarRight}
                </>
              }
            />
          )}

          {/* 첨부 — 발송 전에 붙인다. 섭외진행 세션이 있거나 전원 수락이면 */}
          {canInput && (engagingCount > 0 || projectStage === "plan_approved") && attachmentPanel}
          {canInput && !expertsLite && projectStage === "accepted_all" && acceptanceAttachmentPanel}
        </CardContent>
      </Card>

      {/* 결재 이력 (접기) */}
      {approvalsEnabled && (
        <details className="group rounded-lg border bg-card">
          <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm font-semibold">
            <ClipboardCheck className="h-4 w-4" aria-hidden />
            결재 이력 — 섭외계획 품의 리비전
            <span className="text-xs font-normal text-muted-foreground">
              ({plans.filter((p) => p.status === "approved").length}건 승인 · 전체 {plans.length}건)
            </span>
            <span className="ml-auto text-[11px] text-muted-foreground group-open:hidden">펼치기</span>
          </summary>
          <div className="border-t px-4 py-3">
            <PlanHistoryTable tenantSlug={tenantSlug} plans={plans} />
          </div>
        </details>
      )}

      {/* 이전 검토 기록 (구 리스트 작성·발주처 검토 — 열람 전용) */}
      {legacy?.list && (
        <details className="group rounded-lg border bg-card">
          <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm font-semibold">
            <FolderClock className="h-4 w-4" aria-hidden />
            이전 검토 기록 — {legacy.list.title}
            <span className="text-xs font-normal text-muted-foreground">
              내부 검토 의견 {legacy.list.comments.length}건 · 발주처 회신 {legacy.responses.length}건 (열람 전용)
            </span>
            <span className="ml-auto text-[11px] text-muted-foreground group-open:hidden">펼치기</span>
          </summary>
          <div className="space-y-3 border-t px-4 py-3 text-xs">
            <p className="text-muted-foreground">
              종전 ‘리스트 작성·발주처 검토’ 탭에서 남긴 기록입니다. 새 기록은 내부결재(반려 사유·피드백)와
              발주처 검토 메일 회신으로 남습니다.
            </p>
            {legacy.list.comments.length > 0 && (
              <div>
                <p className="font-semibold">내부 검토 의견</p>
                <ul className="mt-1 space-y-1">
                  {legacy.list.comments.map((c) => (
                    <li key={c.id} className="rounded-md bg-secondary/40 p-2">
                      <span className="font-medium">{c.authorName}</span>
                      <span className="ml-2 text-muted-foreground">{fmtKst(c.createdAt)}</span>
                      {c.entryId && (
                        <span className="ml-2 text-muted-foreground">
                          · {legacy.list?.entries.find((e) => e.id === c.entryId)?.expertName ?? "후보"}
                        </span>
                      )}
                      <p className="mt-0.5 whitespace-pre-wrap">{c.body}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {legacy.responses.length > 0 && (
              <div>
                <p className="font-semibold">발주처 회신</p>
                <ul className="mt-1 space-y-1">
                  {legacy.responses.map((r) => (
                    <li key={r.id} className="rounded-md bg-secondary/40 p-2">
                      <span className="font-medium">{r.round}라운드</span>
                      <span className="ml-2 text-muted-foreground">
                        {fmtKst(r.submittedAt)}
                        {r.respondentName ? ` · ${r.respondentName}` : ""}
                      </span>
                      {r.generalComment && <p className="mt-0.5 whitespace-pre-wrap">{r.generalComment}</p>}
                      {r.items.length > 0 && (
                        <ul className="mt-1 list-inside list-disc text-muted-foreground">
                          {r.items.map((it) => (
                            <li key={`${r.id}:${it.entryId}`}>
                              [{CLIENT_OPINION_LABELS[it.opinion]}]{" "}
                              {legacy.list?.entries.find((e) => e.id === it.entryId)?.expertName ?? "후보"}
                              {it.comment ? ` — ${it.comment}` : ""}
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </details>
      )}

      {/* 코드넘버 미연결 섭외 */}
      {unlinked.length > 0 && (
        <div className="rounded-lg border border-dashed bg-card p-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Link2Off className="h-4 w-4" aria-hidden />
            코드넘버 미연결 섭외 ({unlinked.length})
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            세션 자리에 붙어 있지 않은 건입니다. 세션을 만든 뒤 코드넘버에 연결하면 안내문자·지급이 그 자리를
            따라갑니다.
          </p>
          <ul className="mt-2 divide-y">
            {unlinked.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                <span className="font-medium">{e.expertName}</span>
                <span className="text-muted-foreground">{e.roleDescription}</span>
                {e.feeAmount !== null && (
                  <span className="text-xs text-muted-foreground">{formatKrw(e.feeAmount)}</span>
                )}
                <span
                  title={ENGAGEMENT_STAGE_DESCRIPTIONS[e.stage]}
                  className={cn(
                    "ml-auto rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                    STAGE_TONE_CLASS[ENGAGEMENT_STAGE_TONE[e.stage]]
                  )}
                >
                  {ENGAGEMENT_STAGE_LABELS[e.stage]}
                </span>
                {e.status === "accepted" && (
                  <Button asChild size="sm" variant="ghost">
                    <Link href={`/${tenantSlug}/experts/acceptances/${e.id}`}>수락서</Link>
                  </Button>
                )}
                {canExecute && e.status === "requested" && (
                  <ManualAcceptButton engagementId={e.id} expertName={e.expertName} expertsLite={expertsLite} />
                )}
                {canWithdraw && e.status === "requested" && <EngagementCancelButton engagementId={e.id} />}
                {canCancel && e.status === "accepted" && (
                  <EngagementUrgentCancel engagementId={e.id} expertName={e.expertName} />
                )}
                <EngagementHistoryDialog engagementId={e.id} expertName={e.expertName} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
