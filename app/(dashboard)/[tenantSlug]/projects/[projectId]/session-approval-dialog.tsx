"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileSignature, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ApproverPicker, type ApproverOption } from "@/components/approvals/approver-picker";
import { useToast } from "@/hooks/use-toast";

import {
  previewSessionSubmission,
  submitSessionsForApproval,
  type SubmissionPreview,
} from "./session-stage-actions";

/**
 * 내부결재 상신 대화상자 (기획 2026-12-26 §3) — 세션 단건·다중 공용.
 * 열리면 서버가 선택 세션을 **신규 품의 / 변경 품의** 묶음으로 나눠 보여 주고(제외 세션은 이유와 함께),
 * 품의서 본문 미리보기·결재라인·메모를 확인한 뒤 올린다. 상신 액션도 같은 묶음 함수를 쓴다.
 */
export function SessionApprovalDialog({
  projectId,
  slotIds,
  approverOptions,
  relayOn,
  canUrgent = false,
  triggerLabel = "내부결재 상신",
  size = "sm",
  variant = "default",
  disabled = false,
  disabledReason,
}: {
  projectId: string;
  slotIds: string[];
  approverOptions: ApproverOption[];
  relayOn: boolean;
  /** 변경 품의 긴급 진행(전결) — 팀장 이상 */
  canUrgent?: boolean;
  triggerLabel?: string;
  size?: "sm" | "xs";
  variant?: "default" | "outline" | "secondary";
  disabled?: boolean;
  disabledReason?: string;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<SubmissionPreview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [approverIds, setApproverIds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();
  const sizeClass = size === "xs" ? "h-7 px-2 text-[11px]" : "";
  const key = slotIds.join(",");

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setLoading(true);
    setLoadError(null);
    setPreview(null);
    previewSessionSubmission(projectId, slotIds).then((r) => {
      if (!alive) return;
      setLoading(false);
      if (r.ok) setPreview(r.preview);
      else setLoadError(r.error);
    });
    return () => {
      alive = false;
    };
    // slotIds는 문자열 키로 비교한다 — 배열 참조가 매 렌더 바뀐다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, projectId, key]);

  if (disabled) {
    return (
      <span className="inline-flex flex-col">
        <Button size="sm" variant="outline" disabled className={sizeClass}>
          <FileSignature className="mr-1 h-3.5 w-3.5" aria-hidden />
          {triggerLabel}
        </Button>
        {disabledReason && (
          <span className="mt-0.5 max-w-[16rem] text-[11px] leading-tight text-muted-foreground">
            {disabledReason}
          </span>
        )}
      </span>
    );
  }

  const hasChange = preview?.groups.some((g) => g.kind === "change") ?? false;
  const canSubmit = Boolean(preview && preview.groups.length > 0) && !pending && !loading;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant={variant} className={sizeClass} disabled={slotIds.length === 0}>
          <FileSignature className="mr-1 h-3.5 w-3.5" aria-hidden />
          {triggerLabel}
          {slotIds.length > 1 ? ` (${slotIds.length}세션)` : ""}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>내부결재 상신 — 섭외계획 품의</DialogTitle>
          <DialogDescription className="text-xs">
            선택한 세션을 품의 문서로 묶어 결재선에 올립니다. 한 번도 결재받지 않은 세션은 <b>신규 품의</b>,
            승인 뒤 내용이 바뀐 세션은 그 계획의 <b>변경 품의</b>로 각각 올라갑니다. 결재가 끝나면 세션이
            ‘결재 완료’가 되고, 그때 ‘섭외진행 시작’을 누릅니다.
          </DialogDescription>
        </DialogHeader>

        {loading && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> 선택 세션을 판정하는 중…
          </p>
        )}
        {loadError && (
          <p className="rounded-md border border-red-300 bg-red-50 p-2 text-xs text-red-900">{loadError}</p>
        )}

        {preview && (
          <div className="space-y-3">
            {preview.groups.length === 0 && (
              <p className="rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
                상신할 수 있는 세션이 없습니다. 아래 제외 사유를 확인해 주세요.
              </p>
            )}
            {preview.groups.map((g, i) => (
              <div
                key={`${g.kind}-${g.planId ?? i}`}
                className={
                  g.kind === "new"
                    ? "rounded-md border border-emerald-300 bg-emerald-50/60 p-2.5"
                    : "rounded-md border border-rose-300 bg-rose-50/60 p-2.5"
                }
              >
                <p className="text-xs font-bold">
                  {g.kind === "new" ? "신규 품의" : `변경 품의 (승인 계획 R${g.planRevision ?? "?"} 기준)`}
                  <span className="ml-2 font-normal text-muted-foreground">
                    세션 {g.labels.length}건
                    {g.flow.mode === "post_report" ? " · 사후보고(즉시 확정)" : " · 사전 품의"}
                  </span>
                </p>
                <ul className="mt-1 list-inside list-disc text-xs">
                  {g.labels.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
                {g.kind === "change" && g.slotIds.length > g.labels.length && (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    변경 품의는 그 계획에 담긴 세션 {g.slotIds.length}건 전체로 올라갑니다 (바뀐 세션만 표시).
                  </p>
                )}
              </div>
            ))}
            {preview.skipped.length > 0 && (
              <div className="rounded-md border bg-secondary/40 p-2.5">
                <p className="text-xs font-semibold text-muted-foreground">제외된 세션 {preview.skipped.length}건</p>
                <ul className="mt-1 space-y-0.5 text-[11px] text-muted-foreground">
                  {preview.skipped.map((s) => (
                    <li key={s.slotId}>
                      <b className="text-foreground">{s.label}</b> — {s.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {preview.groups.length > 0 && (
              <>
                {preview.note && (
                  <details className="rounded-md border">
                    <summary className="cursor-pointer px-2.5 py-1.5 text-xs font-semibold">
                      품의서 본문 미리보기 (자동 작성)
                    </summary>
                    <pre className="max-h-60 overflow-auto whitespace-pre-wrap border-t bg-secondary/30 p-2.5 text-[11px] leading-relaxed">
                      {preview.note}
                    </pre>
                  </details>
                )}
                <ApproverPicker
                  options={approverOptions}
                  selected={approverIds}
                  onChange={setApproverIds}
                  disabled={pending}
                  relayOn={relayOn}
                />
                <div className="space-y-1">
                  <Label htmlFor="session-approval-note" className="text-xs">
                    상신 메모 (선택 — 변경 품의에서는 변경 사유로 쓰입니다)
                  </Label>
                  <Textarea
                    id="session-approval-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={3}
                    maxLength={2000}
                    placeholder="예: 발주처 회신 반영 — 2차 멘토링 1순위 교체"
                  />
                </div>
                {hasChange && canUrgent && (
                  <label className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
                    <Checkbox checked={urgent} onCheckedChange={(v) => setUrgent(v === true)} className="mt-0.5" />
                    <span>
                      <b>변경 품의 긴급 진행(전결)</b> — 결재선을 거치지 않고 즉시 확정하고, 상급자에게는
                      사후보고 문서가 갑니다. 팀장 이상만 쓸 수 있습니다.
                    </span>
                  </label>
                )}
              </>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => setOpen(false)} disabled={pending}>
            닫기
          </Button>
          <Button
            size="sm"
            disabled={!canSubmit}
            onClick={() =>
              startTransition(async () => {
                const result = await submitSessionsForApproval(projectId, {
                  slotIds,
                  approverIds,
                  note,
                  urgent: hasChange && canUrgent && urgent,
                });
                if (!result.ok) {
                  toast({ variant: "destructive", title: "상신하지 못했습니다", description: result.error });
                  return;
                }
                const auto = result.submitted.filter((s) => s.autoApproved).length;
                toast({
                  title: auto === result.submitted.length ? "즉시 확정되었습니다 (사후보고)" : "내부결재를 상신했습니다",
                  description:
                    `${result.submitted.length}건 상신` +
                    (result.failed.length > 0
                      ? ` · 실패 ${result.failed.length}건 — ${result.failed[0]?.error ?? ""}`
                      : "") +
                    (result.skipped.length > 0 ? ` · 제외 ${result.skipped.length}건` : ""),
                });
                setOpen(false);
                setNote("");
                setApproverIds([]);
                setUrgent(false);
                router.refresh();
              })
            }
          >
            {pending ? "상신 중…" : "상신"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
