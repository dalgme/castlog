"use client";

import { useMemo, useState, useTransition } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { respondToEngagementBundle } from "./actions";

export type BundleFormItem = {
  engagementId: string;
  sessionName: string | null;
  roleLabel: string | null;
  schedule: string | null;
  locationName: string | null;
  feeLabel: string | null;
  conflictCount: number;
  /** 같은 묶음의 다른 건과 날짜가 겹치는가 — 함께 수락하면 이중 일정 */
  siblingOverlap: boolean;
};

/**
 * 묶음 섭외 일괄 회신 폼 (기획 확정 2026-08-30 — 20번).
 * 건별로 수락/거절을 고른 뒤 한 번에 회신한다. 모든 건에 선택이 있어야
 * 회신 버튼이 열린다 — 일부만 회신하면 잔여 건이 조용히 만료되기 때문.
 * 수락·거절 모두 되돌릴 수 없으므로 /e와 같은 2단계 확인을 거친다.
 */
export function BundleRespondForm({
  token,
  items,
  tenantName,
}: {
  token: string;
  items: BundleFormItem[];
  tenantName: string | null;
}) {
  const [choices, setChoices] = useState<
    Record<string, "accepted" | "declined" | undefined>
  >({});
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState<{
    accepted: number;
    declined: number;
    failedCount: number;
  } | null>(null);

  const decided = items.filter((i) => choices[i.engagementId]);
  const allDecided = decided.length === items.length;
  const acceptCount = useMemo(
    () => items.filter((i) => choices[i.engagementId] === "accepted").length,
    [items, choices]
  );
  const declineCount = decided.length - acceptCount;

  function submit() {
    setServerError(null);
    startTransition(async () => {
      const result = await respondToEngagementBundle(token, {
        decisions: items.map((i) => ({
          engagementId: i.engagementId,
          decision: choices[i.engagementId]!,
        })),
        responseNote: note || undefined,
      });
      if (!result.ok) {
        setServerError(result.error);
        setConfirming(false);
        return;
      }
      setDone({
        accepted: result.accepted,
        declined: result.declined,
        failedCount: result.failed.length,
      });
      setConfirming(false);
    });
  }

  if (done) {
    return (
      <div className="space-y-3">
        <Alert>
          <AlertDescription>
            회신이 완료되었습니다 — 수락 {done.accepted}건
            {done.declined > 0 ? ` · 거절 ${done.declined}건` : ""}.
            {done.accepted > 0 &&
              " 수락한 건은 계약이 성립되었으며 기업 담당자에게 전달됩니다."}
            {done.failedCount > 0 &&
              ` ${done.failedCount}건은 그 사이 상태가 바뀌어 처리되지 않았습니다 — 기업 담당자에게 확인해 주세요.`}
          </AlertDescription>
        </Alert>
        {/* 다음 단계 — 수락서는 문자·메일 링크에서 확인·서명 (포털 없음, 기획 2026-12-26) */}
        {done.accepted > 0 && (
          <div className="rounded-lg border bg-secondary/40 p-3 text-xs leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">다음 단계</p>
            <p className="mt-1">
              {tenantName ?? "요청 기업"}이(가) 수락서를 보내면 문자·메일로 링크가 옵니다. 그 링크에서 내용을 확인하고 스마트폰으로
              서명(또는 서명·도장 이미지 올리기)하여 승인하시면 참여가 확정됩니다. 별도 가입이나 로그인은 없습니다.
            </p>
            <p className="mt-1">지급에 필요한 정보(계좌·소득 유형 등)는 {tenantName ?? "요청 기업"} 담당자가 별도로 안내합니다.</p>
          </div>
        )}
      </div>
    );
  }

  if (confirming) {
    return (
      <div className="space-y-3">
        {serverError && (
          <Alert variant="destructive">
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}
        <div className="rounded-lg border border-brand/40 bg-brand/[0.05] p-3 text-sm leading-relaxed">
          <p className="font-semibold">
            수락 {acceptCount}건 · 거절 {declineCount}건으로 회신하시겠습니까?
          </p>
          <p className="mt-1 text-muted-foreground">
            수락한 건은 <b>건별로 계약이 성립</b>하며 수락서가 만들어집니다.
            회신 후에는 이 링크로 다시 응답할 수 없습니다.
          </p>
          {declineCount > 0 && (
            <Textarea
              rows={2}
              className="mt-2 bg-white"
              placeholder="거절 사유 (선택 — 예: 일정 겹침, 분야 상이)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
            />
          )}
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-12 flex-1"
            disabled={pending}
            onClick={() => setConfirming(false)}
          >
            돌아가기
          </Button>
          <Button
            type="button"
            className="h-12 flex-1 text-base font-bold"
            disabled={pending}
            onClick={submit}
          >
            {pending ? "회신 중..." : "예, 이대로 회신합니다"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {serverError && (
        <Alert variant="destructive">
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}
      <ul className="space-y-2.5">
        {items.map((item, index) => {
          const choice = choices[item.engagementId];
          return (
            <li
              key={item.engagementId}
              className="space-y-2 rounded-lg border p-3"
            >
              <div className="text-sm">
                <p className="font-semibold">
                  {index + 1}. {item.sessionName || item.roleLabel || "세션"}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {[item.roleLabel, item.schedule, item.locationName, item.feeLabel]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {item.conflictCount > 0 && (
                  <p
                    role="note"
                    className="mt-1.5 rounded-md border border-amber-300 bg-amber-50 p-2 text-xs leading-relaxed text-amber-900"
                  >
                    <span aria-hidden>⚠ </span>
                    <span className="sr-only">주의: </span>
                    이 일정은 이미 확정하신 다른 일정 {item.conflictCount}건과
                    겹칩니다.
                  </p>
                )}
                {item.siblingOverlap && (
                  <p
                    role="note"
                    className="mt-1.5 rounded-md border border-amber-300 bg-amber-50 p-2 text-xs leading-relaxed text-amber-900"
                  >
                    <span aria-hidden>⚠ </span>
                    <span className="sr-only">주의: </span>
                    이 목록의 다른 요청과 날짜가 겹칩니다. 함께 수락하면 같은
                    날 두 일정이 확정되니 확인 후 응답해 주세요.
                  </p>
                )}
              </div>
              {/* 전문가는 휴대폰으로 응답한다 — 터치 타깃 44px 이상, 선택 상태를
                  접근성 트리에도 싣는다 (감사 UX H2) */}
              <div
                className="flex gap-2"
                role="group"
                aria-label={`${index + 1}번 요청 응답 선택`}
              >
                <Button
                  type="button"
                  className="h-11 flex-1 text-base"
                  variant={choice === "accepted" ? "default" : "outline"}
                  aria-pressed={choice === "accepted"}
                  disabled={pending}
                  onClick={() =>
                    setChoices((prev) => ({
                      ...prev,
                      [item.engagementId]: "accepted",
                    }))
                  }
                >
                  {choice === "accepted" ? "✓ 수락" : "수락"}
                </Button>
                <Button
                  type="button"
                  className="h-11 flex-1 text-base"
                  variant={choice === "declined" ? "destructive" : "outline"}
                  aria-pressed={choice === "declined"}
                  disabled={pending}
                  onClick={() =>
                    setChoices((prev) => ({
                      ...prev,
                      [item.engagementId]: "declined",
                    }))
                  }
                >
                  {choice === "declined" ? "✓ 거절" : "거절"}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">
        건별로 수락/거절을 선택한 뒤 한 번에 회신됩니다. 수락 시 해당 건의
        계약이 성립하며, 응답 내역은 요청 기업에 기록됩니다.
      </p>
      {/* 하단 고정 요약·회신 바 — 건수가 많아도 진행 상황과 회신 버튼이 늘 보인다 */}
      <div className="sticky bottom-0 -mx-6 border-t bg-background/95 px-6 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur">
        {/* aria-live는 두지 않는다 — 버튼의 aria-pressed·라벨 변화가 이미 낭독된다 */}
        <p className="mb-1.5 text-center text-xs tabular-nums text-muted-foreground">
          선택 {decided.length}/{items.length} · 수락 {acceptCount} · 거절 {declineCount}
        </p>
        <Button
          type="button"
          className="h-12 w-full text-base font-bold"
          disabled={pending || !allDecided}
          onClick={() => setConfirming(true)}
        >
          {allDecided
            ? `한 번에 회신하기 (수락 ${acceptCount} · 거절 ${declineCount})`
            : `모든 건을 선택해 주세요 (${decided.length}/${items.length})`}
        </Button>
      </div>
    </div>
  );
}
