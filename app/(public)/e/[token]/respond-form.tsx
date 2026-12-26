"use client";

import { useState, useTransition } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RewrapPanel } from "@/components/integrations/rewrap-panel";

import {
  respondToEngagementByToken,
  getRewrapContext,
  submitRewrap,
  type RewrapContext,
} from "./actions";

/**
 * 섭외 수락·거절 폼 — 모바일 완전 대응 (공개 링크).
 * 수락 후에는 (1) 다음 단계 안내 — 수락서는 문자·메일 링크에서 확인·서명한다(포털 없음, 2026-12-26),
 * (2) 지급용 주민번호 키 전달(선택).
 */
export function EngagementRespondForm({
  token,
  tenantName,
  initialIntent = null,
}: {
  token: string;
  tenantName: string | null;
  /**
   * 메일의 수락/거절 버튼으로 들어온 경우 (기획 지시 2026-11-08) — 확인 단계를 바로 연다.
   * 링크를 여는 것만으로는 아무것도 확정되지 않는다 (메일 스캐너의 자동 열기 대비).
   */
  initialIntent?: "accepted" | "declined" | null;
}) {
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState<"accepted" | "declined" | null>(null);
  const [rewrap, setRewrap] = useState<RewrapContext | null>(null);
  // 확인 단계 — 수락·거절 모두 되돌릴 수 없는 응답이다. 모바일에서 버튼 두 개가
  // 나란한데 거절만 원터치로 확정되면 오터치를 되돌릴 수 없다 (검수 C1)
  const [confirming, setConfirming] = useState<"accepted" | "declined" | null>(
    initialIntent
  );

  function submit(decision: "accepted" | "declined") {
    setServerError(null);
    startTransition(async () => {
      const result = await respondToEngagementByToken(token, {
        decision,
        responseNote: note || undefined,
      });
      if (!result.ok) {
        setServerError(result.error);
        setConfirming(null);
        return;
      }
      setDone(result.decision);
      setConfirming(null);
      if (result.decision === "accepted") {
        const ctx = await getRewrapContext(token);
        setRewrap(ctx);
      }
    });
  }

  if (done) {
    return (
      <div className="space-y-3">
        <Alert>
          <AlertDescription>
            {done === "accepted"
              ? "섭외를 수락했습니다. 계약이 성립되었으며 기업 담당자에게 전달됩니다."
              : "섭외를 거절했습니다. 기업 담당자에게 전달됩니다. 잘못 응답하셨다면 기업 담당자에게 연락해 주세요 — 담당자가 다시 요청을 보낼 수 있습니다."}
          </AlertDescription>
        </Alert>
        {done === "accepted" && rewrap?.applicable && (
          <RewrapPanel
            ctx={rewrap}
            onSubmit={(input) => submitRewrap(token, input)}
          />
        )}
        {/* 다음 문 — "수락했는데 다음이 뭐예요?"에 답한다 (E2E 검수 P3-1). 포털 없이 링크로 (2026-12-26) */}
        {done === "accepted" && <NextStepNote tenantName={tenantName} />}
      </div>
    );
  }

  // 확인 단계 — 무엇이 일어나는지 한 번 더 말하고 확정한다
  if (confirming) {
    const accepting = confirming === "accepted";
    return (
      <div className="space-y-3">
        {serverError && (
          <Alert variant="destructive">
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}
        <div
          className={`rounded-lg border p-3 text-sm leading-relaxed ${
            accepting
              ? "border-brand/40 bg-brand/[0.05]"
              : "border-amber-300 bg-amber-50"
          }`}
        >
          {initialIntent === confirming && (
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              메일에서 ‘{accepting ? "수락" : "거절"}’을 누르셨습니다 — 아래에서 한 번 더 확인해 주세요
            </p>
          )}
          {accepting ? (
            <>
              <p className="font-semibold">섭외를 수락하시겠습니까?</p>
              <p className="mt-1 text-muted-foreground">
                수락 시 <b>계약이 성립</b>하며 수락서가 만들어집니다. 이후
                취소하려면 기업 담당자와의 절차가 필요합니다.
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold">섭외를 거절하시겠습니까?</p>
              <p className="mt-1 text-muted-foreground">
                거절하면 이 링크로는 다시 응답할 수 없습니다. 가능하다면 아래에
                사유를 남겨 주세요 — 기업이 다음 섭외에 참고합니다.
              </p>
              <Textarea
                rows={2}
                className="mt-2 bg-white"
                placeholder="거절 사유 (선택 — 예: 일정 겹침, 분야 상이)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={1000}
              />
            </>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            disabled={pending}
            onClick={() => setConfirming(null)}
          >
            돌아가기
          </Button>
          <Button
            type="button"
            className="flex-1"
            variant={accepting ? "default" : "destructive"}
            disabled={pending}
            onClick={() => submit(confirming)}
          >
            {pending
              ? "처리 중..."
              : accepting
                ? "예, 수락합니다"
                : "예, 거절합니다"}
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
      <Textarea
        rows={2}
        placeholder="의견 (선택)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={1000}
      />
      <div className="flex gap-2">
        <Button
          type="button"
          className="flex-1"
          disabled={pending}
          onClick={() => setConfirming("accepted")}
        >
          수락
        </Button>
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          disabled={pending}
          onClick={() => setConfirming("declined")}
        >
          거절
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        수락 시 계약이 성립하며, 응답 내역은 요청 기업에 기록됩니다.
        수락·거절 모두 한 번 더 확인 후 확정됩니다.
      </p>
    </div>
  );
}

/** 수락 뒤 다음 단계 안내 — 전문가 포털 없이, 수락서는 문자·메일 링크에서 확인·서명한다 (기획 2026-12-26) */
function NextStepNote({ tenantName }: { tenantName: string | null }) {
  const company = tenantName ?? "요청 기업";
  return (
    <div className="rounded-lg border bg-secondary/40 p-3 text-xs leading-relaxed text-muted-foreground">
      <p className="font-semibold text-foreground">다음 단계</p>
      <p className="mt-1">
        {company}가 수락서를 보내면 문자·메일로 링크가 옵니다. 그 링크에서 수락서 내용을 확인하고 스마트폰으로 서명(또는 서명·도장
        이미지 올리기)하여 승인하시면 참여가 확정됩니다. 별도 가입이나 로그인은 없습니다.
      </p>
      <p className="mt-1">지급에 필요한 정보(계좌·소득 유형 등)는 {company} 담당자가 별도로 안내합니다.</p>
    </div>
  );
}
