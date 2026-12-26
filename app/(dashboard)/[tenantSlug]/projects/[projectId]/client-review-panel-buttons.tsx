"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Link2Off, PenLine } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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

import { addManualClientReply, finishClientReview, revokeClientPlanReview } from "./client-plan-review-actions";

/** 담당자 수기 회신 입력 — 전화·메일 답장·PDF 회신을 기록으로 남긴다 */
export function ManualReplyDialog({
  projectId,
  reviewId,
  slotId,
  slotLabel,
}: {
  projectId: string;
  reviewId: string;
  slotId: string;
  slotLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<"slot" | "all">("slot");
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]">
          <PenLine className="mr-1 h-3 w-3" aria-hidden />
          수기 회신 입력
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>발주처 회신 수기 입력</DialogTitle>
          <DialogDescription className="text-xs">
            전화·메일 답장·PDF 회신으로 받은 요청사항을 기록합니다. 다음 품의서에 ‘발주처 회신’ 첨부로 들어갑니다.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex gap-2 text-xs">
            <label className="flex items-center gap-1">
              <input type="radio" checked={scope === "slot"} onChange={() => setScope("slot")} /> 이 세션 ({slotLabel})
            </label>
            <label className="flex items-center gap-1">
              <input type="radio" checked={scope === "all"} onChange={() => setScope("all")} /> 전체 요청사항
            </label>
          </div>
          <div className="space-y-1">
            <Label htmlFor={`mr-body-${reviewId}`} className="text-xs">
              회신 내용
            </Label>
            <Textarea id={`mr-body-${reviewId}`} rows={4} value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`mr-name-${reviewId}`} className="text-xs">
              회신자 (선택)
            </Label>
            <Input id={`mr-name-${reviewId}`} value={name} onChange={(e) => setName(e.target.value)} maxLength={100} placeholder="예: 홍길동 주무관 (전화)" />
          </div>
        </div>
        <DialogFooter>
          <Button size="sm" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            취소
          </Button>
          <Button
            size="sm"
            disabled={pending || !body.trim()}
            onClick={() =>
              startTransition(async () => {
                const r = await addManualClientReply(projectId, {
                  reviewId,
                  slotId: scope === "slot" ? slotId : null,
                  body,
                  respondentName: name,
                });
                if (!r.ok) {
                  toast({ variant: "destructive", title: "저장하지 못했습니다", description: r.error });
                  return;
                }
                toast({ title: "회신을 기록했습니다" });
                setOpen(false);
                setBody("");
                setName("");
                router.refresh();
              })
            }
          >
            {pending ? "저장 중…" : "기록"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** 링크 닫기(회수) — 유효기간이 없는 링크를 닫는 유일한 길 */
export function RevokeReviewButton({ projectId, reviewId }: { projectId: string; reviewId: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px] text-muted-foreground">
          <Link2Off className="mr-1 h-3 w-3" aria-hidden />
          링크 닫기
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>이 발송의 링크를 닫을까요?</DialogTitle>
          <DialogDescription className="text-xs">
            발주처가 더 이상 열어 볼 수 없게 됩니다. 이미 받은 회신은 그대로 남습니다. 다시 보내려면 새로 발송하세요.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button size="sm" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            취소
          </Button>
          <Button
            size="sm"
            variant="destructive"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const r = await revokeClientPlanReview(projectId, reviewId);
                if (!r.ok) {
                  toast({ variant: "destructive", title: "닫지 못했습니다", description: r.error });
                  return;
                }
                toast({ title: "링크를 닫았습니다" });
                setOpen(false);
                router.refresh();
              })
            }
          >
            {pending ? "처리 중…" : "링크 닫기"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** 발주처 검토 마침(후보 변경 없음) — 결재 완료로 돌아가 섭외진행 시작을 누를 수 있게 */
export function FinishClientReviewButton({ projectId, slotId }: { projectId: string; slotId: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();
  return (
    <Button
      size="sm"
      variant="outline"
      className="h-7 px-2 text-[11px]"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const r = await finishClientReview(projectId, slotId);
          if (!r.ok) {
            toast({ variant: "destructive", title: "처리하지 못했습니다", description: r.error });
            return;
          }
          toast({ title: "발주처 검토를 마쳤습니다", description: "이제 ‘섭외진행 시작’을 누를 수 있습니다." });
          router.refresh();
        })
      }
    >
      <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden />
      {pending ? "처리 중…" : "검토 마침 (변경 없음)"}
    </Button>
  );
}
