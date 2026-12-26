"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, MessageSquareText, Send } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ClientPlanDoc } from "@/lib/integrations/client-plan-review-shared";
import { ClientPlanDocument } from "@/components/client-plan-review/plan-doc";

import { submitClientPlanReply } from "./actions";

function fmt(iso: string): string {
  return new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", hour12: false, month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

/**
 * 발주처 회신 폼 (기획 2026-12-26 §4-2, 보정 §8-4) — 세션별 피드백(요청사항) + 전체 요청사항 + 회신자 이름 → 회신하기.
 * 비밀번호·유효기간 없음. 회신은 여러 번 가능하며 이전 회신은 아래에 남는다.
 */
export function ClientPlanReplyForm({ token, doc }: { token: string; doc: ClientPlanDoc }) {
  const router = useRouter();
  const [perSession, setPerSession] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  const filled = Object.values(perSession).filter((v) => v.trim()).length + (general.trim() ? 1 : 0);

  function submit() {
    setError(null);
    startTransition(async () => {
      const r = await submitClientPlanReply(token, {
        respondentName: name,
        general,
        sessions: Object.entries(perSession)
          .filter(([, v]) => v.trim())
          .map(([reviewSessionId, body]) => ({ reviewSessionId, body })),
      });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setDone(true);
      setPerSession({});
      setGeneral("");
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {error && (
        <Alert variant="destructive">
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}
      {done && (
        <div className="flex items-start gap-3 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <div>
            <p className="font-bold">회신이 전달되었습니다</p>
            <p className="mt-0.5 text-xs">
              {doc.tenantName ?? "요청 기업"} 담당자가 요청사항을 반영해 섭외를 진행합니다. 추가 요청이 있으면 이 페이지에서 다시 회신하실 수 있습니다.
            </p>
          </div>
        </div>
      )}

      <ClientPlanDocument
        doc={doc}
        renderSessionExtra={(s) => (
          <div className="space-y-1">
            <label className="flex items-center gap-1 text-xs font-semibold text-foreground" htmlFor={`fb-${s.reviewSessionId}`}>
              <MessageSquareText className="h-3.5 w-3.5" aria-hidden />이 세션에 대한 요청사항 (선택)
            </label>
            <Textarea
              id={`fb-${s.reviewSessionId}`}
              rows={2}
              value={perSession[s.reviewSessionId] ?? ""}
              onChange={(e) => setPerSession((prev) => ({ ...prev, [s.reviewSessionId]: e.target.value }))}
              maxLength={4000}
              placeholder="예: 2순위 후보는 유사 사업 경험이 있는 분으로 교체 부탁드립니다"
              className="text-sm"
            />
          </div>
        )}
      />

      <section className="space-y-2 rounded-lg border bg-white p-4">
        <p className="text-sm font-bold">전체 요청사항</p>
        <Textarea
          rows={4}
          value={general}
          onChange={(e) => setGeneral(e.target.value)}
          maxLength={4000}
          placeholder="후보 구성 전반·일정·진행 방식에 대한 요청 (예: 전 세션 현장 경험 있는 멘토 우선 배정 부탁드립니다)"
        />
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground" htmlFor="respondent">회신자 이름·직함 (선택)</label>
          <Input id="respondent" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} placeholder="예: 홍길동 주무관" />
        </div>
      </section>

      <Button type="button" size="lg" className="h-12 w-full text-base" disabled={pending || filled === 0} onClick={submit}>
        <Send className="mr-1.5 h-4 w-4" aria-hidden /> {pending ? "보내는 중…" : "회신하기"}
      </Button>
      <p className="text-center text-[11px] text-muted-foreground">
        회신 내용은 {doc.tenantName ?? "요청 기업"} 담당자에게 바로 전달됩니다. 이 페이지는 담당자가 닫기 전까지 계속 열어 보실 수 있습니다.
      </p>

      {doc.replies.length > 0 && (
        <section className="rounded-lg border bg-white p-4">
          <p className="text-sm font-bold">이전 회신 {doc.replies.length}건</p>
          <ul className="mt-2 divide-y text-sm">
            {doc.replies.map((r) => (
              <li key={r.id} className="py-2">
                <p className="text-[11px] text-muted-foreground">
                  {fmt(r.createdAt)} · {r.slotLabel ?? "전체 요청사항"}
                  {r.respondentName ? ` · ${r.respondentName}` : ""}
                  {r.source === "manual" ? " · 담당자가 대신 기록" : ""}
                </p>
                <p className="mt-0.5 whitespace-pre-wrap">{r.body}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
