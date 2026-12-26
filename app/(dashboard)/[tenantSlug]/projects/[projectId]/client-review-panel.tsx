import { Mail, MessageSquareText } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  CLIENT_REVIEW_SEND_METHOD_LABELS,
  clientReviewRoundLabel,
  type ClientPlanReviewView,
} from "@/lib/integrations/client-plan-review-shared";

import { FinishClientReviewButton, ManualReplyDialog, RevokeReviewButton } from "./client-review-panel-buttons";

function fmt(iso: string): string {
  return new Date(iso).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    hour12: false,
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * 세션 카드의 발주처 검토 칸 (기획 2026-12-26 §4) — 이 세션이 담긴 발송(최신 먼저)과 회신.
 * 회신 도착은 진하게 띄우고, 담당자는 여기서 보완(후보 수정)·검토 마침·수기 회신·링크 닫기를 고른다.
 */
export function ClientReviewPanel({
  projectId,
  slotId,
  slotLabel,
  reviews,
  inClientReviewStage,
  canManage,
}: {
  projectId: string;
  slotId: string;
  slotLabel: string;
  reviews: ClientPlanReviewView[];
  /** 세션이 지금 '발주처 검토' 단계인가 — 아니면 이력으로만 보여 준다 */
  inClientReviewStage: boolean;
  canManage: boolean;
}) {
  if (reviews.length === 0) return null;
  const latestRound = Math.max(...reviews.map((r) => r.round));
  const visible = inClientReviewStage ? reviews.filter((r) => r.round === latestRound) : reviews.slice(0, 1);
  const replies = visible.flatMap((r) =>
    r.replies.filter((x) => x.slotId === slotId || x.slotId === null).map((x) => ({ ...x, round: r.round, recipient: r.recipientName ?? r.recipientEmail }))
  );
  const awaiting = inClientReviewStage && replies.length === 0;

  return (
    <div
      className={cn(
        "rounded-md border p-2.5 text-xs",
        inClientReviewStage ? (awaiting ? "border-cyan-300 bg-cyan-50/60" : "border-cyan-400 bg-cyan-50") : "bg-secondary/30"
      )}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="flex items-center gap-1 font-bold text-cyan-900">
          <Mail className="h-3.5 w-3.5" aria-hidden />
          발주처 {clientReviewRoundLabel(latestRound)}
          {inClientReviewStage && (
            <span className={cn("ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold", awaiting ? "bg-cyan-200 text-cyan-900" : "bg-emerald-600 text-white")}>
              {awaiting ? "회신 대기" : `회신 ${replies.length}건 도착`}
            </span>
          )}
        </p>
        <ul className="flex flex-wrap gap-x-3 text-muted-foreground">
          {visible.map((r) => (
            <li key={r.id}>
              {r.recipientName ?? r.recipientEmail} · {fmt(r.sentAt)} · {CLIENT_REVIEW_SEND_METHOD_LABELS[r.sendMethod].split(" — ")[0]}
              {r.sentByName ? ` · ${r.sentByName}` : ""}
              {r.revokedAt ? " · 링크 닫힘" : r.openedAt ? ` · 열람 ${fmt(r.openedAt)}` : r.sendMethod !== "pdf" ? " · 미열람" : ""}
            </li>
          ))}
        </ul>
        {canManage && (
          <span className="ml-auto flex flex-wrap items-center gap-1">
            {visible[0] && <ManualReplyDialog projectId={projectId} reviewId={visible[0].id} slotId={slotId} slotLabel={slotLabel} />}
            {inClientReviewStage && <FinishClientReviewButton projectId={projectId} slotId={slotId} />}
            {visible.filter((r) => !r.revokedAt && r.sendMethod !== "pdf").map((r) => (
              <RevokeReviewButton key={r.id} projectId={projectId} reviewId={r.id} />
            ))}
          </span>
        )}
      </div>
      {replies.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {replies.map((x) => (
            <li key={x.id} className="rounded-md border border-cyan-200 bg-white p-2">
              <p className="flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground">
                <MessageSquareText className="h-3 w-3 text-cyan-700" aria-hidden />
                <span>{x.slotId === null ? "전체 요청사항" : "이 세션"}</span>
                <span>· {fmt(x.createdAt)}</span>
                <span>· {x.respondentName ?? x.recipient}</span>
                {x.source === "manual" && <span>· 담당자 수기 입력{x.createdByName ? ` (${x.createdByName})` : ""}</span>}
              </p>
              <p className="mt-0.5 whitespace-pre-wrap text-sm text-foreground">{x.body}</p>
            </li>
          ))}
        </ul>
      )}
      {inClientReviewStage && (
        <p className="mt-2 text-[11px] text-cyan-900/80">
          {awaiting
            ? "발주처가 회신하면 여기에 표시되고 담당자에게 쪽지가 갑니다. 회신 없이 진행하려면 ‘검토 마침’을 누르세요."
            : "요청사항을 반영하려면 ‘보완으로’를 눌러 후보를 고치고(변경 품의 또는 생략), 그대로 진행하려면 ‘검토 마침’ 뒤 ‘섭외진행 시작’을 누르세요."}
        </p>
      )}
    </div>
  );
}
