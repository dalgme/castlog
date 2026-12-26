import { Star } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ClientPlanDoc } from "@/lib/integrations/client-plan-review-shared";

/**
 * 발주처가 보는 섭외계획 문서 (기획 2026-12-26 §4-2) — 세션마다 일정·시간·장소·역할·후보명(★ 섭외 대상 / 예비)·담당자 메모.
 * 연락처·단가·이력서는 없다. 공개 회신 페이지와 담당자 미리보기가 같은 컴포넌트를 쓴다.
 * 서버·클라이언트 어디서나 그릴 수 있도록 상태를 갖지 않는다.
 */
export function ClientPlanDocument({
  doc,
  renderSessionExtra,
  className,
}: {
  doc: ClientPlanDoc;
  /** 세션 아래 입력란(회신 페이지) */
  renderSessionExtra?: (session: ClientPlanDoc["sessions"][number]) => React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-4", className)}>
      <div className="rounded-lg border bg-white p-4 text-sm">
        <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
          <dt className="text-muted-foreground">행사명</dt>
          <dd className="font-semibold">{doc.projectName}</dd>
          {doc.clientName && (
            <>
              <dt className="text-muted-foreground">발주처</dt>
              <dd>{doc.clientName}</dd>
            </>
          )}
          {doc.periodText && (
            <>
              <dt className="text-muted-foreground">기간</dt>
              <dd>{doc.periodText}</dd>
            </>
          )}
          <dt className="text-muted-foreground">검토 대상</dt>
          <dd>세션 {doc.sessions.length}개</dd>
        </dl>
        {doc.greeting && <p className="mt-3 whitespace-pre-wrap border-t pt-3 text-sm leading-relaxed">{doc.greeting}</p>}
      </div>

      <ol className="space-y-3">
        {doc.sessions.map((s, i) => (
          <li key={s.reviewSessionId} className="rounded-lg border bg-white">
            <div className="border-b px-4 py-3">
              <p className="text-base font-bold">
                <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-navy text-xs font-bold text-white">
                  {i + 1}
                </span>
                {s.slotLabel}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {[s.scheduleText, s.locationName, s.roleText, `필요인원 ${s.requiredCount}명`].filter(Boolean).join(" · ")}
              </p>
              {s.staffMemo && (
                <p className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <span className="font-semibold">담당자 메모</span> · {s.staffMemo}
                </p>
              )}
            </div>
            <div className="px-4 py-3">
              {s.candidates.length === 0 ? (
                <p className="text-sm text-muted-foreground">등록된 후보가 없습니다.</p>
              ) : (
                <ul className="divide-y">
                  {s.candidates.map((c) => (
                    <li key={`${s.reviewSessionId}-${c.rank}-${c.name}`} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 py-2 text-sm">
                      <span className="w-12 text-xs tabular-nums text-muted-foreground">{c.rank}순위</span>
                      <span className="font-semibold">{c.name}</span>
                      {c.affiliation && <span className="text-xs text-muted-foreground">{c.affiliation}</span>}
                      <span
                        className={cn(
                          "ml-auto inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                          c.isTarget ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-neutral-200 bg-neutral-50 text-neutral-500"
                        )}
                      >
                        {c.isTarget && <Star className="h-3 w-3 fill-current" aria-hidden />}
                        {c.isTarget ? "섭외 대상" : "예비"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {renderSessionExtra && <div className="mt-3 border-t pt-3">{renderSessionExtra(s)}</div>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
