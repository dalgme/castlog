"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { History, PlayCircle, Undo2, CheckCircle2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  SESSION_STAGE_LABELS,
  SESSION_STAGE_TONE,
  type SessionStage,
} from "@/lib/integrations/session-stage";

import {
  finishRevising,
  revertToRevising,
  startEngaging,
  type StageActionResult,
} from "./session-stage-actions";

/**
 * 세션 단계 전환 버튼들 (기획 2026-12-26 §3) — 섭외진행 시작 · 보완으로 되돌리기 · 보완 종료 · 이력.
 * 되돌릴 수 없는 전환(발송이 열리는 섭외진행 시작)은 한 번 되묻는다 (§14-3).
 */

function describeResult(
  result: StageActionResult,
  toast: ReturnType<typeof useToast>["toast"],
  successTitle: string
): boolean {
  if (!result.ok) {
    toast({ variant: "destructive", title: "처리하지 못했습니다", description: result.error });
    return false;
  }
  const skipped = result.skipped.filter((s) => !s.reason.includes("저장에 실패"));
  toast({
    title: successTitle,
    description:
      result.skipped.length > 0
        ? `${result.done}개 처리 · 제외 ${result.skipped.length}개 — ${skipped
            .slice(0, 2)
            .map((s) => `${s.label}: ${s.reason}`)
            .join(" / ")}`
        : `${result.done}개 세션을 처리했습니다.`,
  });
  return true;
}

export function StartEngagingButton({
  projectId,
  slotIds,
  label = "섭외진행 시작",
  size = "sm",
  variant = "default",
  disabled = false,
  disabledReason,
  skipsChangeApproval = false,
  className,
}: {
  projectId: string;
  slotIds: string[];
  label?: string;
  size?: "sm" | "xs";
  variant?: "default" | "outline" | "secondary";
  disabled?: boolean;
  disabledReason?: string;
  /** 승인 뒤 바뀐 세션 — 변경 품의를 건너뛰고 진행한다는 안내 (§8-1) */
  skipsChangeApproval?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();
  const sizeClass = size === "xs" ? "h-7 px-2 text-[11px]" : "";

  if (disabled) {
    return (
      <span className="inline-flex flex-col">
        <Button size="sm" variant="outline" disabled className={cn(sizeClass, className)}>
          <PlayCircle className="mr-1 h-3.5 w-3.5" aria-hidden />
          {label}
        </Button>
        {disabledReason && (
          <span className="mt-0.5 max-w-[16rem] text-[11px] leading-tight text-muted-foreground">
            {disabledReason}
          </span>
        )}
      </span>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant={variant} className={cn(sizeClass, className)} disabled={slotIds.length === 0}>
          <PlayCircle className="mr-1 h-3.5 w-3.5" aria-hidden />
          {label}
          {slotIds.length > 1 ? ` (${slotIds.length}세션)` : ""}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>섭외진행을 시작할까요?</DialogTitle>
          <DialogDescription asChild>
            <div className="space-y-2 text-left text-xs leading-relaxed">
              <p>
                선택한 {slotIds.length}개 세션이 <b>섭외진행</b> 단계가 됩니다. 세션 카드에 요청 발송·재발송·
                승인/거절·수락서 버튼이 열리고, 후보·순위·단가 편집은 잠깁니다. 후보를 바꾸려면 ‘보완으로
                되돌리기’를 누르세요.
              </p>
              {skipsChangeApproval && (
                <p className="rounded-md border border-rose-300 bg-rose-50 p-2 text-rose-900">
                  이 세션은 결재 승인 뒤 내용이 바뀌었습니다. 지금 시작하면 <b>변경 품의 없이</b> 보완한 내용으로
                  진행합니다(이력에 ‘변경 품의 생략’으로 남습니다). 상무·대표 결재를 받으려면 대신 ‘내부결재
                  상신’을 누르세요.
                </p>
              )}
            </div>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => setOpen(false)} disabled={pending}>
            취소
          </Button>
          <Button
            size="sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await startEngaging(projectId, slotIds);
                if (describeResult(result, toast, "섭외진행을 시작했습니다")) {
                  setOpen(false);
                  router.refresh();
                }
              })
            }
          >
            {pending ? "처리 중…" : "섭외진행 시작"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RevertToRevisingButton({
  projectId,
  slotId,
  inFlightCount = 0,
  size = "sm",
  label = "보완으로 되돌리기",
}: {
  projectId: string;
  slotId: string;
  /** 요청 중·수락된 건 수 — 있으면 경고 */
  inFlightCount?: number;
  size?: "sm" | "xs";
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className={size === "xs" ? "h-7 px-2 text-[11px]" : ""}>
          <Undo2 className="mr-1 h-3.5 w-3.5" aria-hidden />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>보완 단계로 되돌리기</DialogTitle>
          <DialogDescription asChild>
            <div className="space-y-2 text-left text-xs leading-relaxed">
              <p>
                후보·순위·단가·필요인원 편집이 다시 열립니다. 고친 뒤에는 <b>내부결재 상신</b>(변경 품의)
                또는 <b>섭외진행 시작</b>(변경 품의 생략)으로 이어집니다.
              </p>
              {inFlightCount > 0 && (
                <p className="rounded-md border border-amber-300 bg-amber-50 p-2 text-amber-900">
                  이미 요청·수락된 건이 {inFlightCount}건 있습니다. 되돌려도 그 요청은 취소되지 않습니다 —
                  바꿔야 할 자리는 행의 ‘회수’ 또는 ‘거절로 변경’으로 정리하세요.
                </p>
              )}
            </div>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1">
          <Label htmlFor={`revert-note-${slotId}`} className="text-xs">
            되돌리는 사유 (선택 — 카드에 고정 표시됩니다)
          </Label>
          <Textarea
            id={`revert-note-${slotId}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="예: 발주처 요청으로 2순위 후보 교체"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => setOpen(false)} disabled={pending}>
            취소
          </Button>
          <Button
            size="sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await revertToRevising(projectId, { slotId, note });
                if (describeResult(result, toast, "보완 단계로 되돌렸습니다")) {
                  setOpen(false);
                  setNote("");
                  router.refresh();
                }
              })
            }
          >
            {pending ? "처리 중…" : "보완으로"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** 보완 끝(변경 없음) — 결재 완료·초안으로 복귀 */
export function FinishRevisingButton({ projectId, slotId }: { projectId: string; slotId: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await finishRevising(projectId, slotId);
          if (describeResult(result, toast, "보완을 끝냈습니다")) router.refresh();
        })
      }
    >
      <CheckCircle2 className="mr-1 h-3.5 w-3.5" aria-hidden />
      {pending ? "처리 중…" : "보완 종료 (변경 없음)"}
    </Button>
  );
}

export type SessionStageEventView = {
  id: string;
  stage: SessionStage;
  prevStage: string | null;
  source: "user" | "approval" | "client" | "system";
  note: string | null;
  actorName: string | null;
  createdAt: string;
};

const SOURCE_LABELS: Record<SessionStageEventView["source"], string> = {
  user: "담당자",
  approval: "결재",
  client: "발주처",
  system: "시스템",
};

function fmtKst(iso: string): string {
  return new Date(iso).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    hour12: false,
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** 세션 단계 이력 — 작은 시계 버튼 → 시간순 목록 */
export function SessionHistoryDialog({
  title,
  events,
}: {
  title: string;
  events: SessionStageEventView[];
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" title="세션 단계 이력">
          <History className="mr-1 h-3.5 w-3.5" aria-hidden />
          이력{events.length > 0 ? ` ${events.length}` : ""}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-sm">단계 이력 — {title}</DialogTitle>
          <DialogDescription className="text-xs">
            상신·승인·반려·보완·섭외진행·발주처 검토의 시각과 처리자. 후보별 요청·수락 이력은 각 행의 시계
            버튼에서 봅니다.
          </DialogDescription>
        </DialogHeader>
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground">아직 기록된 단계 전환이 없습니다.</p>
        ) : (
          <ol className="divide-y text-xs">
            {events.map((e) => (
              <li key={e.id} className="flex flex-wrap items-start gap-x-2 gap-y-0.5 py-1.5">
                <span className="w-24 shrink-0 tabular-nums text-muted-foreground">{fmtKst(e.createdAt)}</span>
                <span
                  className={cn(
                    "rounded-full border px-1.5 py-0.5 text-[10px] font-semibold",
                    SESSION_STAGE_TONE[e.stage]?.chip ?? "bg-secondary"
                  )}
                >
                  {SESSION_STAGE_LABELS[e.stage] ?? e.stage}
                </span>
                <span className="text-muted-foreground">{SOURCE_LABELS[e.source]}</span>
                {e.actorName && <span className="font-medium">{e.actorName}</span>}
                {e.note && <span className="basis-full text-foreground/90">{e.note}</span>}
              </li>
            ))}
          </ol>
        )}
      </DialogContent>
    </Dialog>
  );
}
