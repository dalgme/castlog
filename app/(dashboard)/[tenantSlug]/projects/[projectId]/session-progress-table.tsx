import Link from "next/link";
import { FileCheck2 } from "lucide-react";

import { formatKrw } from "@/lib/approvals/constants";
import { cn } from "@/lib/utils";
import {
  ENGAGEMENT_STAGE_DESCRIPTIONS,
  ENGAGEMENT_STAGE_LABELS,
  ENGAGEMENT_STAGE_TONE,
  STAGE_TONE_CLASS,
  type EngagementStage,
} from "@/lib/integrations/engagement-stage";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EngagementUrgentCancel } from "@/components/integrations/engagement-urgent-cancel";
import { EngagementCancelButton } from "@/components/integrations/engagement-cancel-button";

import { DispatchDialog } from "./dispatch-dialog";
import { EngagementHistoryDialog } from "./engagement-history-dialog";
import { ResendSmsButton, SmsHistoryCell } from "./sms-resend";
import { EngagementDecisionButtons, EngagementReviseButton } from "./engagement-decision";
import { COMPLETED_BADGE_CLASS } from "./completion-buttons";
import { CHANGE_PENDING_ROW, CHANGED_SESSION_ROW, type ProgressRow } from "./engagement-progress";

/**
 * 세션 카드의 **섭외진행 표** (기획 2026-12-26 §3) — 구 '승인 목록 및 섭외 진행' 탭의 코드별 진행 표를
 * 세션 하나로 좁혀 옮긴 것. 행마다 문자보내기·재발송·승인/거절·회수·수락서·긴급 취소·이력.
 */

const ACCEPTANCE_STAGES: readonly EngagementStage[] = ["accepted", "letter_issued", "letter_sent", "confirmed"];

function rowClass(stage: EngagementStage): string {
  if (stage === "declined") return "bg-neutral-300 text-neutral-800";
  if (stage === "expired" || stage === "canceled") return "bg-neutral-200 text-neutral-600";
  if (ACCEPTANCE_STAGES.includes(stage)) return "bg-yellow-100";
  return "";
}

export function SessionProgressTable({
  tenantSlug,
  projectId,
  projectName,
  projectDescription,
  rows,
  canManage,
  canCancel,
  canWithdraw,
  expertsLite,
  /** 이 세션의 발송 게이트가 닫힌 이유 — 열려 있으면 null */
  dispatchBlocked,
}: {
  tenantSlug: string;
  projectId: string;
  projectName: string;
  projectDescription: string | null;
  rows: ProgressRow[];
  canManage: boolean;
  canCancel: boolean;
  canWithdraw: boolean;
  expertsLite: boolean;
  dispatchBlocked: string | null;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-muted-foreground">
          전문가가 문자·메일 링크에서 수락·거절하면 자동으로 반영됩니다 (20초 간격).
        </p>
        <AutoRefresh />
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">전문가가 배정된 후보가 없습니다.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">순위</TableHead>
                <TableHead className="w-40">전문가</TableHead>
                <TableHead className="w-24 text-right">예정가</TableHead>
                <TableHead className="w-28">단계</TableHead>
                <TableHead className="w-44">요청 발송</TableHead>
                <TableHead>처리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r, idx) => (
                <TableRow
                  key={r.positionId}
                  className={cn(
                    rowClass(r.stage),
                    r.sessionChanged && CHANGED_SESSION_ROW,
                    !r.sessionChanged && r.changePending && CHANGE_PENDING_ROW
                  )}
                >
                  <TableCell className="text-xs tabular-nums text-muted-foreground">{idx + 1}</TableCell>
                  <TableCell className="w-40">
                    <span className="block text-sm font-medium">{r.expertName}</span>
                    <Link
                      href={`/${tenantSlug}/projects/${projectId}/positions/${r.positionId}`}
                      className="block font-mono text-[11px] text-brand underline-offset-4 hover:underline"
                    >
                      ({r.code})
                    </Link>
                  </TableCell>
                  <TableCell className="text-right text-xs tabular-nums">
                    {r.fee !== null ? formatKrw(r.fee) : "미정"}
                  </TableCell>
                  <TableCell>
                    <span
                      title={ENGAGEMENT_STAGE_DESCRIPTIONS[r.stage]}
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                        STAGE_TONE_CLASS[ENGAGEMENT_STAGE_TONE[r.stage]]
                      )}
                    >
                      {ENGAGEMENT_STAGE_LABELS[r.stage]}
                    </span>
                    {r.completedAt && ACCEPTANCE_STAGES.includes(r.stage) && (
                      <span className={cn("ml-1", COMPLETED_BADGE_CLASS)}>종료</span>
                    )}
                    {r.changeMark === "in_progress" && (
                      <span className="mt-1 block w-fit rounded-md bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                        변경품의 중
                      </span>
                    )}
                    {r.changeMark === "done" && (
                      <span className="mt-1 block w-fit rounded-md bg-lime-400 px-2 py-0.5 text-[11px] font-semibold text-lime-950">
                        변경 완료
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <SmsHistoryCell sms={r.sms ?? null} expertName={r.expertName} />
                      {canManage &&
                        (r.stage === "plan_approved" ||
                          r.stage === "assigned" ||
                          ((r.stage === "declined" || r.stage === "expired" || r.stage === "canceled") &&
                            r.redispatchable)) && (
                          <DispatchDialog
                            projectId={projectId}
                            projectName={projectName}
                            defaultSummary={projectDescription}
                            targetCount={1}
                            expertsLite={expertsLite}
                            disabled={dispatchBlocked !== null}
                            disabledReason={dispatchBlocked ?? ""}
                            triggerLabel={expertsLite ? "요청 기록" : "문자보내기"}
                            positionIds={[r.positionId]}
                            expertName={r.expertName}
                            size="xs"
                          />
                        )}
                      {canManage && !expertsLite && r.engagementId && r.stage === "requested" && (
                        <ResendSmsButton engagementId={r.engagementId} projectId={projectId} expertName={r.expertName} />
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1">
                      {canManage && r.engagementId && r.stage === "requested" ? (
                        <>
                          <EngagementDecisionButtons
                            engagementId={r.engagementId}
                            projectId={projectId}
                            expertName={r.expertName}
                            expertsLite={expertsLite}
                          />
                          <Badge variant="outline" className="font-normal">
                            회신 대기
                          </Badge>
                          {/* 회수 — 요청 중인 건을 거둔다 (기획 2026-12-26: 서버 액션은 있었는데 버튼이 없었다) */}
                          {canWithdraw && <EngagementCancelButton engagementId={r.engagementId} />}
                        </>
                      ) : (
                        <span className="inline-flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
                          {r.stage === "declined" ? (
                            canManage && r.engagementId ? null : (
                              <span className="rounded-md bg-red-600 px-2 py-0.5 font-semibold text-white">거절</span>
                            )
                          ) : r.stage === "expired" ? (
                            "만료됨"
                          ) : r.stage === "canceled" ? (
                            "취소됨"
                          ) : r.stage === "confirmed" ? (
                            "승인됨 · 확정"
                          ) : ACCEPTANCE_STAGES.includes(r.stage) ? (
                            "승인됨"
                          ) : (
                            "-"
                          )}
                          {canManage && r.engagementId && r.stage === "declined" && (
                            <EngagementReviseButton
                              engagementId={r.engagementId}
                              projectId={projectId}
                              expertName={r.expertName}
                              to="accepted"
                            />
                          )}
                          {canManage && r.engagementId && ACCEPTANCE_STAGES.includes(r.stage) && (
                            <EngagementReviseButton
                              engagementId={r.engagementId}
                              projectId={projectId}
                              expertName={r.expertName}
                              to="declined"
                            />
                          )}
                        </span>
                      )}
                      {r.engagementId && ACCEPTANCE_STAGES.includes(r.stage) && (
                        <Button asChild size="sm" variant="outline" className="h-7 px-2 text-[11px]">
                          <Link href={`/${tenantSlug}/experts/acceptances/${r.engagementId}`}>
                            <FileCheck2 className="mr-1 h-3.5 w-3.5" aria-hidden />
                            수락서
                          </Link>
                        </Button>
                      )}
                      {canCancel && r.engagementId && ACCEPTANCE_STAGES.includes(r.stage) && (
                        <EngagementUrgentCancel engagementId={r.engagementId} expertName={r.expertName} />
                      )}
                      {r.engagementId && <EngagementHistoryDialog engagementId={r.engagementId} expertName={r.expertName} />}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
