"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, Check, ChevronRight, Lock, MessageSquareText } from "lucide-react";

import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import type { ApproverOption } from "@/components/approvals/approver-picker";
import {
  SESSION_STAGE_DESCRIPTIONS,
  SESSION_STAGE_LABELS,
  SESSION_STAGE_STRIP,
  SESSION_STAGE_TONE,
  type SessionStage,
  type SessionStageView,
} from "@/lib/integrations/session-stage";

import { DispatchDialog } from "./dispatch-dialog";
import { SessionApprovalDialog } from "./session-approval-dialog";
import { ClientReviewMailDialog } from "./client-review-mail-dialog";
import type { ProjectClientContactView } from "@/lib/integrations/client-plan-review-shared";
import {
  FinishRevisingButton,
  RevertToRevisingButton,
  SessionHistoryDialog,
  StartEngagingButton,
  type SessionStageEventView,
} from "./session-stage-buttons";

/**
 * 섭외후보 등록 탭의 세션 보드 (기획 승인 2026-12-26 §3).
 *
 * 세션마다 카드 하나 — 체크박스 · 제목 · **단계 띠**(상태이자 버튼) · 보완 사유 띠 · 단계별 버튼,
 * 그 아래 서버가 그린 본문(후보 표 또는 섭외진행 표). 선택 상태는 이 컴포넌트가 들고 상단
 * 도구막대의 다중 선택 상신·섭외진행 시작과 카드 체크박스를 잇는다.
 */

export type SessionCardData = {
  slotId: string;
  title: string;
  scheduleLine: string;
  location: string | null;
  requiredCount: number;
  /** 전문가가 붙은 후보 수 */
  assignedCount: number;
  filledCount: number;
  /** 요청 중 + 수락 — 되돌리기 경고용 */
  inFlightCount: number;
  view: SessionStageView;
  /** 보완 사유(반려 사유·되돌린 메모 등) — 카드에 고정 표시 */
  reason: string | null;
  /** 최근 변경 품의 반려 사유 — 결재 완료 세션에 참고로 */
  lastChangeRejection: string | null;
  /** 결재 중인 품의 문서 */
  approvalId: string | null;
  /** 이 세션이 담긴 계획 리비전 (표시용) */
  planRevision: number | null;
  /** 섭외진행 중 지금 보내면 나갈 요청 수 */
  dispatchable: number;
  /** 편집 잠금 사유 — null이면 편집 가능 */
  lockReason: string | null;
  events: SessionStageEventView[];
  /** 전환 가능 여부 — 서버 판정과 같은 규칙(화면용) */
  can: {
    submit: boolean;
    start: boolean;
    startSkipsChange: boolean;
    revert: boolean;
    finishRevising: boolean;
    /** 발주처 검토 메일을 보낼 수 있는가 (결재 완료·보완 재검토·검토 중 재발송) */
    clientMail: boolean;
    /** 섭외진행 중 — 도구막대의 다중 세션 발송(전문가별 묶음)에 포함 */
    dispatch: boolean;
  };
};

/** 발주처 검토 메일 대화상자에 필요한 프로젝트 정보 — null이면 기능 비노출(표 미적용 DB) */
export type ClientReviewContext = {
  projectName: string;
  tenantName: string | null;
  contacts: ProjectClientContactView[];
  nextRound: number;
};

export function EngagementSessionBoard({
  tenantSlug,
  projectId,
  projectName,
  projectDescription,
  sessions,
  bodies,
  toolbarRight,
  approverOptions,
  relayOn,
  approvalsEnabled,
  expertsLite,
  canExecute,
  canUrgent,
  clientReview,
}: {
  tenantSlug: string;
  projectId: string;
  projectName: string;
  projectDescription: string | null;
  sessions: SessionCardData[];
  /** 세션별 본문 (서버 렌더) */
  bodies: Record<string, ReactNode>;
  toolbarRight?: ReactNode;
  approverOptions: ApproverOption[];
  relayOn: boolean;
  approvalsEnabled: boolean;
  expertsLite: boolean;
  /** 실행(상신·발송) 권한 */
  canExecute: boolean;
  canUrgent: boolean;
  clientReview: ClientReviewContext | null;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const selectable = useMemo(
    () => sessions.filter((s) => s.can.submit || s.can.start || s.can.clientMail || s.can.dispatch).map((s) => s.slotId),
    [sessions]
  );
  const allChecked = selectable.length > 0 && selectable.every((id) => selected.includes(id));
  const selectedSessions = sessions.filter((s) => selected.includes(s.slotId));
  const submitIds = selectedSessions.filter((s) => s.can.submit).map((s) => s.slotId);
  const startIds = selectedSessions.filter((s) => s.can.start).map((s) => s.slotId);
  const startSkips = selectedSessions.some((s) => s.can.start && s.can.startSkipsChange);
  const clientMailSlots = selectedSessions.filter((s) => s.can.clientMail).map((s) => ({ slotId: s.slotId, label: s.title }));
  const dispatchSessions = selectedSessions.filter((s) => s.can.dispatch);
  const dispatchCount = dispatchSessions.reduce((n, s) => n + s.dispatchable, 0);

  const toggle = (id: string) =>
    setSelected((cur) => (cur.includes(id) ? cur.filter((v) => v !== id) : [...cur, id]));

  // 단계별 세션 수 — 도구막대 요약 칩
  const counts = SESSION_STAGE_STRIP.concat("closed").map((st) => ({
    stage: st,
    n: sessions.filter((s) => s.view.stage === st).length,
  })).filter((c) => c.n > 0);

  return (
    <div className="space-y-3">
      {/* ── 도구막대 ─────────────────────────────────────────── */}
      <div className="sticky top-14 z-10 rounded-lg border bg-background/95 p-2.5 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs font-medium">
            <Checkbox
              checked={allChecked}
              disabled={selectable.length === 0}
              onCheckedChange={(v) => setSelected(v === true ? selectable : [])}
              aria-label="전체 선택"
            />
            전체
          </label>
          <span className="rounded-md bg-secondary px-2 py-1 text-xs tabular-nums">
            선택 <b>{selected.length}</b>세션
          </span>
          <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
          {canExecute ? (
            <>
              {approvalsEnabled && (
                <SessionApprovalDialog
                  projectId={projectId}
                  slotIds={submitIds}
                  approverOptions={approverOptions}
                  relayOn={relayOn}
                  canUrgent={canUrgent}
                  triggerLabel="내부결재 상신"
                  disabled={submitIds.length === 0}
                  disabledReason={
                    selected.length === 0
                      ? "세션을 선택하세요 (초안·보완 세션)"
                      : "선택한 세션 중 상신할 수 있는(초안·보완) 세션이 없습니다"
                  }
                />
              )}
              <StartEngagingButton
                projectId={projectId}
                slotIds={startIds}
                label="섭외진행 시작"
                variant="secondary"
                disabled={startIds.length === 0}
                disabledReason={
                  selected.length === 0
                    ? approvalsEnabled
                      ? "세션을 선택하세요 (결재 완료 세션)"
                      : "세션을 선택하세요"
                    : "선택한 세션 중 섭외진행을 시작할 수 있는 세션이 없습니다"
                }
                skipsChangeApproval={startSkips}
              />
              <DispatchDialog
                projectId={projectId}
                projectName={projectName}
                defaultSummary={projectDescription}
                targetCount={dispatchCount}
                expertsLite={expertsLite}
                disabled={dispatchSessions.length === 0 || dispatchCount === 0}
                disabledReason={
                  selected.length === 0
                    ? "세션을 선택하세요 (섭외진행 세션)"
                    : dispatchSessions.length === 0
                      ? "선택한 세션 중 섭외진행 중인 세션이 없습니다"
                      : "선택한 세션에 지금 보낼 자리가 없습니다 (이미 요청·수락됨)"
                }
                triggerLabel={
                  expertsLite
                    ? `섭외 요청 기록 (${dispatchSessions.length}세션)`
                    : `섭외 요청 발송 (${dispatchSessions.length}세션 · 전문가별 묶음)`
                }
                slotIds={dispatchSessions.map((s) => s.slotId)}
                sessionLabel={dispatchSessions.length === 1 ? dispatchSessions[0]?.title ?? null : `${dispatchSessions.length}개 세션`}
                size="sm"
              />
              {clientReview && (
                <ClientReviewMailDialog
                  projectId={projectId}
                  projectName={clientReview.projectName}
                  tenantName={clientReview.tenantName}
                  slots={clientMailSlots}
                  contacts={clientReview.contacts}
                  nextRound={clientReview.nextRound}
                  disabled={clientMailSlots.length === 0}
                  disabledReason={
                    selected.length === 0
                      ? "세션을 선택하세요 (결재 완료 세션)"
                      : "선택한 세션 중 발주처 검토를 보낼 수 있는(결재 완료) 세션이 없습니다"
                  }
                />
              )}
            </>
          ) : (
            <span className="text-[11px] text-muted-foreground">
              상신·섭외진행은 실행 권한(대리 이상)이 필요합니다. 후보 입력은 각 세션에서 할 수 있습니다.
            </span>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-2">{toolbarRight}</div>
        </div>
        {counts.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {counts.map((c) => (
              <span
                key={c.stage}
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                  SESSION_STAGE_TONE[c.stage].chip
                )}
              >
                {SESSION_STAGE_LABELS[c.stage]} {c.n}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* ── 세션 카드 ─────────────────────────────────────────── */}
      <ul className="space-y-3">
        {sessions.map((s) => {
          const tone = SESSION_STAGE_TONE[s.view.stage];
          const checkable = s.can.submit || s.can.start || s.can.clientMail || s.can.dispatch;
          const isSelected = selected.includes(s.slotId);
          return (
            <li
              key={s.slotId}
              id={`slot-${s.slotId}`}
              className={cn(
                "scroll-mt-28 rounded-lg border bg-card transition-shadow",
                isSelected && "ring-2 ring-offset-1",
                isSelected && tone.ring
              )}
            >
              {/* 머리 — 체크·제목·일정·인원·이력 */}
              <div className="flex flex-wrap items-start gap-x-3 gap-y-1 border-b px-3 py-2">
                <label className="mt-0.5 flex items-center" title={checkable ? "선택" : "이 단계에서는 선택할 수 없습니다"}>
                  <Checkbox
                    checked={isSelected}
                    disabled={!checkable}
                    onCheckedChange={() => toggle(s.slotId)}
                    aria-label={`${s.title} 선택`}
                  />
                </label>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-sm font-semibold">{s.title}</span>
                    <span className="text-xs text-muted-foreground">{s.scheduleLine}</span>
                    {s.location && <span className="text-xs text-muted-foreground">{s.location}</span>}
                    <span className="text-xs tabular-nums text-muted-foreground">
                      필요 {s.requiredCount}명 · 후보 {s.assignedCount}명
                      {s.filledCount > 0 ? ` · 수락 ${s.filledCount}명` : ""}
                    </span>
                    {s.planRevision !== null && (
                      <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                        품의 R{s.planRevision}
                      </span>
                    )}
                  </div>
                </div>
                <SessionHistoryDialog title={s.title} events={s.events} />
              </div>

              {/* 단계 띠 — 상태이자 버튼 */}
              <div className="px-3 pt-2.5">
                <StageStrip
                  current={s.view.stage}
                  sub={s.view.sub}
                  renderAction={(stage) => stageStripAction(stage, s, projectId, approverOptions, relayOn, canUrgent, canExecute, clientReview)}
                />
              </div>

              {/* 보완 사유 / 반려 사유 / 되돌린 메모 — 고정 표시 */}
              {s.view.stage === "revising" && (
                <div className="mx-3 mt-2 flex items-start gap-2 rounded-md border border-rose-300 bg-rose-50 p-2 text-xs text-rose-900">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {s.view.reasonKind === "rejected"
                        ? "내부결재 반려 — 보완 후 다시 상신하세요"
                        : s.view.reasonKind === "changed"
                          ? "결재 승인 뒤 내용이 바뀌었습니다 — 변경 품의 또는 변경 품의 생략(섭외진행 시작) 중 고르세요"
                          : "보완 중"}
                    </p>
                    {s.reason && <p className="mt-0.5 whitespace-pre-wrap leading-relaxed">{s.reason}</p>}
                  </div>
                </div>
              )}
              {s.view.stage === "in_approval" && (
                <div className="mx-3 mt-2 flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span className="flex-1">결재가 진행 중이라 후보·순위·단가 편집이 잠겨 있습니다.</span>
                  {s.approvalId && (
                    <Button asChild size="sm" variant="outline" className="h-7 px-2 text-[11px]">
                      <Link href={`/${tenantSlug}/approvals/${s.approvalId}`}>결재건 보기</Link>
                    </Button>
                  )}
                </div>
              )}
              {s.view.stage === "approved" && s.lastChangeRejection && (
                <div className="mx-3 mt-2 flex items-start gap-2 rounded-md border bg-secondary/50 p-2 text-xs text-muted-foreground">
                  <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>최근 변경 품의 반려 사유: {s.lastChangeRejection} — 이전 승인 계획이 유효합니다.</span>
                </div>
              )}
              {s.lockReason && s.view.stage !== "in_approval" && s.view.stage !== "engaging" && (
                <p className="mx-3 mt-2 text-[11px] text-muted-foreground">{s.lockReason}</p>
              )}

              {/* 단계별 버튼 */}
              {canExecute && (
                <div className="flex flex-wrap items-center gap-2 px-3 pt-2.5">
                  {s.can.submit && approvalsEnabled && (
                    <SessionApprovalDialog
                      projectId={projectId}
                      slotIds={[s.slotId]}
                      approverOptions={approverOptions}
                      relayOn={relayOn}
                      canUrgent={canUrgent}
                      triggerLabel={s.view.reasonKind === "changed" ? "변경 품의 상신" : "이 세션만 상신"}
                      size="xs"
                      variant={s.view.stage === "revising" ? "default" : "outline"}
                      disabled={s.assignedCount < s.requiredCount}
                      disabledReason={
                        s.assignedCount < s.requiredCount
                          ? `필요인원 ${s.requiredCount}명 중 ${s.assignedCount}명 배정 — 후보를 채우면 상신할 수 있습니다`
                          : undefined
                      }
                    />
                  )}
                  {s.can.start && (
                    <StartEngagingButton
                      projectId={projectId}
                      slotIds={[s.slotId]}
                      label={s.can.startSkipsChange ? "변경 품의 생략하고 섭외진행" : "섭외진행 시작"}
                      size="xs"
                      variant={s.view.stage === "approved" ? "default" : "outline"}
                      skipsChangeApproval={s.can.startSkipsChange}
                    />
                  )}
                  {s.can.clientMail && clientReview && (
                    <ClientReviewMailDialog
                      projectId={projectId}
                      projectName={clientReview.projectName}
                      tenantName={clientReview.tenantName}
                      slots={[{ slotId: s.slotId, label: s.title }]}
                      contacts={clientReview.contacts}
                      nextRound={clientReview.nextRound}
                      triggerLabel={
                        s.view.stage === "client_review"
                          ? "발주처 검토 메일 다시 보내기"
                          : s.view.reasonKind === "changed" || s.view.reasonKind === "work"
                            ? `발주처 ${clientReview.nextRound > 1 ? `${clientReview.nextRound}차 보완 ` : ""}검토 메일`
                            : "발주처 검토 메일"
                      }
                      size="xs"
                    />
                  )}
                  {s.view.stage === "engaging" && (
                    <DispatchDialog
                      projectId={projectId}
                      projectName={projectName}
                      defaultSummary={projectDescription}
                      targetCount={s.dispatchable}
                      expertsLite={expertsLite}
                      disabled={s.dispatchable === 0}
                      disabledReason={
                        s.dispatchable === 0
                          ? "지금 보낼 자리가 없습니다 — 순위 상위 필요인원이 이미 요청·수락되었거나 배정된 후보가 없습니다. 개별 요청은 행의 ‘문자보내기’를 쓰세요."
                          : ""
                      }
                      triggerLabel={expertsLite ? `섭외 요청 기록 (${s.dispatchable}명)` : `섭외 요청 발송 (${s.dispatchable}명)`}
                      slotIds={[s.slotId]}
                      sessionLabel={s.title}
                      size="sm"
                    />
                  )}
                  {s.can.finishRevising && <FinishRevisingButton projectId={projectId} slotId={s.slotId} />}
                  {s.can.revert && (
                    <RevertToRevisingButton
                      projectId={projectId}
                      slotId={s.slotId}
                      inFlightCount={s.inFlightCount}
                      size="xs"
                      label={s.view.stage === "engaging" ? "보완으로 되돌리기" : "보완으로"}
                    />
                  )}
                  {(s.view.stage === "confirmed" || s.view.stage === "closed") && (
                    <Button asChild size="sm" variant="outline" className="h-7 px-2 text-[11px]">
                      <Link href={`/${tenantSlug}/projects/${projectId}?tab=confirmed`}>
                        <Check className="mr-1 h-3.5 w-3.5" aria-hidden />
                        섭외 확정 탭에서 보기
                      </Link>
                    </Button>
                  )}
                </div>
              )}

              {/* 본문 — 서버가 그린 후보 표 / 섭외진행 표 */}
              <div className="p-3">{bodies[s.slotId]}</div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** 단계 띠 안에서 클릭 가능한 단계에 붙는 동작 — 현재 단계에서 그 단계로 갈 수 있을 때만 */
function stageStripAction(
  target: SessionStage,
  s: SessionCardData,
  projectId: string,
  approverOptions: ApproverOption[],
  relayOn: boolean,
  canUrgent: boolean,
  canExecute: boolean,
  clientReview: ClientReviewContext | null
): ReactNode | null {
  if (!canExecute) return null;
  if (target === "client_review" && s.can.clientMail && clientReview) {
    return (
      <ClientReviewMailDialog
        projectId={projectId}
        projectName={clientReview.projectName}
        tenantName={clientReview.tenantName}
        slots={[{ slotId: s.slotId, label: s.title }]}
        contacts={clientReview.contacts}
        nextRound={clientReview.nextRound}
        triggerLabel={s.view.stage === "client_review" ? "다시 보내기" : "메일 보내기"}
        size="xs"
      />
    );
  }
  if (target === "in_approval" && s.can.submit && s.assignedCount >= s.requiredCount) {
    return (
      <SessionApprovalDialog
        projectId={projectId}
        slotIds={[s.slotId]}
        approverOptions={approverOptions}
        relayOn={relayOn}
        canUrgent={canUrgent}
        triggerLabel="상신"
        size="xs"
        variant="outline"
      />
    );
  }
  if (target === "engaging" && s.can.start) {
    return (
      <StartEngagingButton
        projectId={projectId}
        slotIds={[s.slotId]}
        label="시작"
        size="xs"
        variant="outline"
        skipsChangeApproval={s.can.startSkipsChange}
      />
    );
  }
  if (target === "revising" && s.can.revert) {
    return (
      <RevertToRevisingButton projectId={projectId} slotId={s.slotId} inFlightCount={s.inFlightCount} size="xs" label="되돌리기" />
    );
  }
  return null;
}

/**
 * 단계 띠 — 초안 ─ 내부결재 중 ─ 보완 ─ 결재 완료 ─ 발주처 검토 ─ 섭외진행 ─ 확정.
 * 현재 단계는 진하게, 지난 단계는 체크, 클릭 가능한 단계 아래에는 작은 버튼. 좁은 화면은 가로 스크롤.
 */
function StageStrip({
  current,
  sub,
  renderAction,
}: {
  current: SessionStage;
  sub: SessionStageView["sub"];
  renderAction: (stage: SessionStage) => ReactNode | null;
}) {
  const idx = SESSION_STAGE_STRIP.indexOf(current);
  return (
    <ol className="flex items-start gap-0 overflow-x-auto pb-1" aria-label="세션 단계">
      {SESSION_STAGE_STRIP.map((stage, i) => {
        const isCurrent = stage === current;
        // 보완·발주처 검토는 선택 경로 — 지나갔다고 체크하지 않는다
        const passed =
          current === "closed" ||
          (idx >= 0 && i < idx && stage !== "revising" && stage !== "client_review");
        const tone = SESSION_STAGE_TONE[stage];
        const action = renderAction(stage);
        return (
          <li key={stage} className="flex min-w-[5.5rem] flex-1 flex-col items-center">
            <div className="flex w-full items-center">
              <span className={cn("h-px flex-1", i === 0 ? "bg-transparent" : passed || isCurrent ? "bg-foreground/40" : "bg-border")} />
              <span
                title={SESSION_STAGE_DESCRIPTIONS[stage]}
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-bold",
                  isCurrent
                    ? cn("border-transparent text-white shadow", tone.dot)
                    : passed
                      ? "border-foreground/40 bg-background text-foreground/70"
                      : "border-border bg-background text-muted-foreground"
                )}
              >
                {passed && !isCurrent ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
              </span>
              <span className={cn("h-px flex-1", i === SESSION_STAGE_STRIP.length - 1 ? "bg-transparent" : passed ? "bg-foreground/40" : "bg-border")} />
            </div>
            <span
              className={cn(
                "mt-1 whitespace-nowrap text-[11px]",
                isCurrent ? "font-bold text-foreground" : passed ? "text-foreground/70" : "text-muted-foreground"
              )}
            >
              {SESSION_STAGE_LABELS[stage]}
              {isCurrent && stage === "client_review" && sub && (
                <span className="ml-1 font-normal text-muted-foreground">
                  · {sub === "replied" ? "회신 도착" : "회신 대기"}
                </span>
              )}
            </span>
            {action && <div className="mt-1">{action}</div>}
          </li>
        );
      })}
      {current === "closed" && (
        <li className="ml-2 flex items-center">
          <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-semibold", SESSION_STAGE_TONE.closed.chip)}>종료</span>
        </li>
      )}
    </ol>
  );
}
