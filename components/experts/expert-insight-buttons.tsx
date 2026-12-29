"use client";

import { useEffect, useState, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import { ExternalLink, FileText, History, RefreshCw, Sparkles, Trash2, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { formatKrMobile } from "@/lib/auth/phone";
import type { ResumeSummaryView } from "@/lib/ai/resume-summary";
import type { ResumeAvailability } from "@/lib/experts/resume-availability";

import {
  addQualificationMemo,
  deleteQualificationMemo,
  getExpertProfileView,
  getExpertResumeInfo,
  getResumeSummary,
  listQualificationMemos,
  type ExpertProfileView,
  type QualificationMemoRow,
} from "@/app/(dashboard)/[tenantSlug]/experts/insight-actions";

/**
 * 전문가 인사이트 버튼 (기획 승인 2026-11-07 — 1단계, 08·09번):
 * 이력서 보기 · (프로필) · AI 이력 요약 · 자격메모 이력. 전문가 목록·섭외 후보 검색·섭외후보 등록·
 * (2단계) 리스트 작성에서 같은 부품을 쓴다. 표 행 안에서 쓰므로 클릭 전파를 막는다.
 *
 * 노출 규칙 (기획 지시 2026-12-29 · 개정 2026-12-30 — resume 판정이 넘어온 경우):
 *  - 이력서 파일(doc) 있음 → '이력서'가 파일 미리보기를 연다
 *  - 파일 없음 · 프로필 이력(text) 있음 → '이력서'가 프로필 이력 창을 연다 (보유자료 일괄등록 전문가)
 *  - 프로필 파일(profileDoc) 있음 → '프로필'이 그 파일 미리보기를 연다 (이력서·프로필을 별도 파일로 보관한 기업)
 *  - 프로필 파일은 없고 이력서 파일 + 프로필 이력이 둘 다 있음 → '프로필'이 프로필 이력 창을 연다
 *  - 셋 다 없음 → '이력서'·'프로필'·'AI 요약' 버튼을 노출하지 않는다 (눌러도 "없습니다"만 뜨는 버튼 금지, §14-7)
 *  resume을 안 넘긴 호출자는 종전처럼 버튼을 보이고 클릭 때 판정한다.
 */
export function ExpertInsightButtons({
  expertId,
  expertName,
  projectId = null,
  positionId = null,
  canWriteMemo = true,
  resume = null,
  size = "xs",
  className,
}: {
  expertId: string;
  expertName: string;
  /** 후보 리스트 맥락 — 메모에 프로젝트를 함께 남긴다 */
  projectId?: string | null;
  positionId?: string | null;
  canWriteMemo?: boolean;
  /** 이력서 파일·프로필 이력 유무 — 서버(목록 로더)가 판정해 넘긴다. null이면 클릭 때 판정 */
  resume?: ResumeAvailability | null;
  size?: "xs" | "sm";
  className?: string;
}) {
  const params = useParams<{ tenantSlug?: string }>();
  const tenantSlug = params?.tenantSlug ?? "";
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [memoOpen, setMemoOpen] = useState(false);
  const [noResumeOpen, setNoResumeOpen] = useState(false);
  const [profileMode, setProfileMode] = useState<"resume" | "profile" | null>(null);

  const known = resume !== null;
  const profileDoc = known && Boolean(resume.profileDoc);
  const showResume = !known || resume.doc || resume.text;
  const showProfile = profileDoc || (known && resume.doc && resume.text);
  const showSummary = showResume;

  const btn = cn(
    "inline-flex items-center gap-1 rounded-md border bg-background font-medium hover:bg-secondary disabled:opacity-50",
    size === "xs" ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-1 text-xs"
  );
  const icon = size === "xs" ? "h-3 w-3" : "h-3.5 w-3.5";

  function openResume(e: React.MouseEvent) {
    e.stopPropagation();
    // 파일이 없고 프로필 이력만 있는 걸 이미 알면 서버에 묻지 않고 바로 연다
    if (known && !resume.doc && resume.text) {
      setProfileMode("resume");
      return;
    }
    startTransition(async () => {
      const r = await getExpertResumeInfo(expertId);
      if (!r.ok) {
        toast({ variant: "destructive", description: r.error });
        return;
      }
      if (r.documentId) {
        window.open(`/${tenantSlug}/experts/documents/${r.documentId}/preview`, "_blank", "noopener");
        return;
      }
      if (r.hasProfileText) {
        setProfileMode("resume");
        return;
      }
      // 토스트는 놓치기 쉽다 — 대화상자로 분명히 알린다 (렛츠 보고 2026-12-26)
      setNoResumeOpen(true);
    });
  }

  function openProfile(e: React.MouseEvent) {
    e.stopPropagation();
    if (!profileDoc) {
      setProfileMode("profile");
      return;
    }
    // 프로필 파일이 있으면 이력서처럼 새 창 미리보기 (열람 기록이 남는다)
    startTransition(async () => {
      const r = await getExpertResumeInfo(expertId);
      if (!r.ok) {
        toast({ variant: "destructive", description: r.error });
        return;
      }
      if (r.profileDocumentId) {
        window.open(`/${tenantSlug}/experts/documents/${r.profileDocumentId}/preview`, "_blank", "noopener");
        return;
      }
      // 목록을 그린 뒤 파일이 교체·파기된 경우 — 프로필 이력 창으로 대신 연다
      setProfileMode("profile");
    });
  }

  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1", className)} onClick={(e) => e.stopPropagation()}>
      {showResume && (
        <button
          type="button"
          className={btn}
          disabled={pending}
          onClick={openResume}
          title={
            known && !resume.doc
              ? "프로필에 등록된 이력을 봅니다 (이력서 파일이 올라오면 그 파일을 엽니다)"
              : "이력서를 새 창에서 봅니다 (열람 기록이 남습니다)"
          }
        >
          <FileText className={cn(icon, "text-brand")} aria-hidden /> 이력서
        </button>
      )}
      {showProfile && (
        <button
          type="button"
          className={btn}
          disabled={pending}
          onClick={openProfile}
          title={profileDoc ? "프로필 파일을 새 창에서 봅니다 (열람 기록이 남습니다)" : "프로필(소속·학위·강의분야·이력)을 봅니다 — 이력서 파일과 별도"}
        >
          <UserRound className={cn(icon, "text-emerald-700")} aria-hidden /> 프로필
        </button>
      )}
      {showSummary && (
        <button type="button" className={btn} onClick={(e) => { e.stopPropagation(); setSummaryOpen(true); }} title="이력서(파일 또는 프로필 이력)를 AI가 요약한 참고 정보 — 판단은 사람이 합니다">
          <Sparkles className={cn(icon, "text-violet-600")} aria-hidden /> AI 요약
        </button>
      )}
      <button type="button" className={btn} onClick={(e) => { e.stopPropagation(); setMemoOpen(true); }} title="여러 프로젝트에서 이 전문가에게 남긴 자격메모를 모아 봅니다">
        <History className={cn(icon, "text-amber-700")} aria-hidden /> 자격메모
      </button>
      {profileMode && (
        <ExpertProfileDialog
          expertId={expertId}
          expertName={expertName}
          mode={profileMode}
          tenantSlug={tenantSlug}
          onClose={() => setProfileMode(null)}
        />
      )}
      {noResumeOpen && (
        <Dialog open onOpenChange={(v) => { if (!v) setNoResumeOpen(false); }}>
          <DialogContent className="sm:max-w-sm" onClick={(e) => e.stopPropagation()}>
            <DialogHeader>
              <DialogTitle>이력서가 아직 등록되지 않았습니다</DialogTitle>
              <DialogDescription>
                {expertName} 전문가의 활성 이력서가 없습니다. 전문가가 전문가 포털에서 올리거나, 보유한 파일이 있으면
                전문가 &gt; 서류 화면의 ‘이력서 대리 등록’으로 올릴 수 있습니다.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2">
              <Button type="button" size="sm" variant="outline" asChild>
                <a href={`/${tenantSlug}/experts/${expertId}/documents`} target="_blank" rel="noopener">서류 화면 열기</a>
              </Button>
              <Button type="button" size="sm" onClick={() => setNoResumeOpen(false)}>닫기</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      {summaryOpen && <ResumeSummaryDialog expertId={expertId} expertName={expertName} onClose={() => setSummaryOpen(false)} />}
      {memoOpen && (
        <QualificationMemoDialog
          expertId={expertId}
          expertName={expertName}
          projectId={projectId}
          positionId={positionId}
          canWrite={canWriteMemo}
          onClose={() => setMemoOpen(false)}
        />
      )}
    </span>
  );
}

const SOURCE_LABEL: Record<string, string> = { pdf: "PDF", image: "이미지", docx: "DOCX", hwp: "HWP", hwpx: "HWPX", profile: "프로필 텍스트" };

/**
 * 프로필 이력 창 — mode "resume"는 파일 이력서가 없는 전문가의 '이력서' 버튼이,
 * "profile"은 파일도 있는 전문가의 '프로필' 버튼이 연다. 내용은 같다(공개 프로필 + 프로필 이력).
 */
function ExpertProfileDialog({
  expertId, expertName, mode, tenantSlug, onClose,
}: {
  expertId: string; expertName: string; mode: "resume" | "profile"; tenantSlug: string; onClose: () => void;
}) {
  const [view, setView] = useState<ExpertProfileView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    startTransition(async () => {
      const r = await getExpertProfileView(expertId);
      if (!r.ok) setError(r.error);
      else setView(r.view);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expertId]);

  const meta: { label: string; value: string | null }[] = view
    ? [
        { label: "소속 · 직위", value: [view.organization, view.jobTitle].filter(Boolean).join(" · ") || null },
        { label: "출생연도", value: view.birthYear !== null ? `${view.birthYear}년생` : null },
        { label: "지역", value: view.region },
        { label: "전문분야", value: view.specialty ? `${view.specialty}${view.careerYears ? ` · 경력 ${view.careerYears}년` : ""}` : null },
        { label: "최종학위 · 자격증", value: view.degreeCertifications },
        { label: "강의분야", value: view.expertise.length > 0 ? view.expertise.join(" · ") : null },
        { label: "연락처", value: [view.phone ? formatKrMobile(view.phone) : null, view.email].filter(Boolean).join(" · ") || null },
      ].filter((m) => m.value)
    : [];

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="flex max-h-[88vh] flex-col overflow-hidden sm:max-w-2xl" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {mode === "resume" ? <FileText className="h-4 w-4 text-brand" aria-hidden /> : <UserRound className="h-4 w-4 text-emerald-700" aria-hidden />}
            {mode === "resume" ? "이력서" : "프로필"} — {expertName}
          </DialogTitle>
          <DialogDescription>
            {mode === "resume"
              ? "이력서 파일이 아직 없어 프로필에 등록된 이력(보유자료 일괄등록 · 전문가 포털 프로필)을 보여 줍니다. 파일이 올라오면 ‘이력서’ 버튼이 그 파일을 엽니다."
              : "전문가 프로필의 소속·학위·강의분야와 프로필 이력입니다. 이력서 파일은 ‘이력서’ 버튼으로 엽니다."}
          </DialogDescription>
        </DialogHeader>
        {pending && !view && !error && <p className="py-6 text-center text-sm text-muted-foreground">불러오는 중…</p>}
        {error && <p className="rounded-md border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">{error}</p>}
        {view && (
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
            {meta.length > 0 && (
              <dl className="grid gap-x-3 gap-y-1 rounded-lg border bg-secondary/30 p-3 text-sm sm:grid-cols-[8rem_1fr]">
                {meta.map((m) => (
                  <div key={m.label} className="contents">
                    <dt className="text-xs font-semibold text-muted-foreground sm:pt-0.5">{m.label}</dt>
                    <dd className="break-words">{m.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {view.bio ? (
              <section>
                <p className="mb-1 text-xs font-semibold text-muted-foreground">이력</p>
                <div className="whitespace-pre-wrap rounded-lg border p-3 text-sm leading-relaxed text-[#33405A]">{view.bio}</div>
              </section>
            ) : (
              <p className="text-sm text-muted-foreground">프로필에 적힌 이력이 없습니다.</p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
              <span className="text-muted-foreground">섭외 목적의 공개 프로필입니다. 평가·메모·서류는 각 버튼과 상세 화면에서 봅니다.</span>
              <span className="flex items-center gap-1.5">
                {view.resumeDocumentId && (
                  <Button type="button" size="sm" variant="outline" className="h-7 text-xs" asChild>
                    <a href={`/${tenantSlug}/experts/documents/${view.resumeDocumentId}/preview`} target="_blank" rel="noopener">
                      <FileText className="mr-1 h-3 w-3" aria-hidden /> 이력서 파일 열기
                    </a>
                  </Button>
                )}
                {view.profileDocumentId && (
                  <Button type="button" size="sm" variant="outline" className="h-7 text-xs" asChild>
                    <a href={`/${tenantSlug}/experts/documents/${view.profileDocumentId}/preview`} target="_blank" rel="noopener">
                      <UserRound className="mr-1 h-3 w-3" aria-hidden /> 프로필 파일 열기
                    </a>
                  </Button>
                )}
                <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" asChild>
                  <a href={`/${tenantSlug}/experts/${view.id}`} target="_blank" rel="noopener">
                    전문가 상세 <ExternalLink className="ml-1 h-3 w-3" aria-hidden />
                  </a>
                </Button>
              </span>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ResumeSummaryDialog({ expertId, expertName, onClose }: { expertId: string; expertName: string; onClose: () => void }) {
  const [view, setView] = useState<ResumeSummaryView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function load(regenerate = false) {
    setError(null);
    startTransition(async () => {
      const r = await getResumeSummary(expertId, { regenerate });
      if (!r.ok) setError(r.error);
      else setView(r.view);
    });
  }
  // 첫 로드는 렌더 중이 아니라 효과에서 — 렌더 중 transition 시작은 목록이 비어 있는 채로 남는 원인이었다 (2026-12-26)
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expertId]);

  return (
    <Dialog open onOpenChange={(v) => { if (!v && !pending) onClose(); }}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>AI 이력 요약 — {expertName}</DialogTitle>
          <DialogDescription>이력서 파일(없으면 프로필에 적힌 이력)을 AI가 다섯 항목으로 요약한 참고 정보입니다. 섭외 여부·비용 판단은 사람이 합니다.</DialogDescription>
        </DialogHeader>
        {pending && !view && <p className="py-6 text-center text-sm text-muted-foreground">이력을 읽고 요약하는 중… (처음이면 10~20초 걸릴 수 있습니다)</p>}
        {error && <p className="rounded-md border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">{error}</p>}
        {view?.status === "no_resume" && <p className="py-4 text-sm text-muted-foreground">이력서 파일도 프로필 이력도 없어 요약할 수 없습니다. 전문가가 포털에서 이력서를 올리거나, 보유 파일을 대리 업로드하거나, 보유자료 일괄등록으로 이력을 넣으면 만들어집니다.</p>}
        {view?.status === "not_ready" && <p className="py-4 text-sm text-muted-foreground">AI 이력 요약 저장소가 아직 열리지 않았습니다 (마이그레이션 0012 적용 전).</p>}
        {view?.status === "ai_disabled" && <p className="py-4 text-sm text-muted-foreground">AI가 설정되지 않아 요약을 만들 수 없습니다 (ANTHROPIC_API_KEY 미설정). 이력서 원문은 ‘이력서’ 버튼으로 볼 수 있습니다.</p>}
        {(view?.status === "unsupported" || view?.status === "failed") && (
          <div className="space-y-2 text-sm">
            <p className="rounded-md border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900">
              {view.status === "unsupported" ? "요약 불가: " : "요약 실패: "}{view.note}
            </p>
            <p className="text-xs text-muted-foreground">파일: {view.fileName}</p>
            {view.status === "failed" && (
              <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => load(true)}>
                <RefreshCw className="mr-1 h-3.5 w-3.5" aria-hidden /> 다시 시도
              </Button>
            )}
          </div>
        )}
        {view?.status === "ready" && (
          <div className="space-y-3">
            <dl className="divide-y rounded-lg border">
              {view.summary.split("\n").map((line, i) => {
                const idx = line.indexOf(":");
                const label = idx > 0 ? line.slice(0, idx).trim() : null;
                const body = idx > 0 ? line.slice(idx + 1).trim() : line.trim();
                if (!body && !label) return null;
                return (
                  <div key={i} className="grid grid-cols-[7rem_1fr] gap-2 px-3 py-2 text-sm">
                    <dt className="font-semibold text-muted-foreground">{label ?? "요약"}</dt>
                    <dd className="whitespace-pre-wrap">{body}</dd>
                  </div>
                );
              })}
            </dl>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <span>
                원본 {view.fileName} ({SOURCE_LABEL[view.sourceKind ?? ""] ?? view.sourceKind ?? "-"}) ·{" "}
                {new Date(view.generatedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", hour12: false })} 생성
                {view.model ? ` · ${view.model}` : ""}
              </span>
              <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" disabled={pending} onClick={() => load(true)}>
                <RefreshCw className="mr-1 h-3 w-3" aria-hidden /> 다시 요약
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">AI가 요약한 참고 정보입니다. 원문과 다를 수 있으니 중요한 사실은 ‘이력서’ 원문으로 확인하세요.{view.sourceKind === "profile" ? " 이 요약의 원문은 프로필 이력(텍스트)이며, 이력이 바뀌면 다음 열람 때 다시 만들어집니다." : ""}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function QualificationMemoDialog({
  expertId, expertName, projectId, positionId, canWrite, onClose,
}: {
  expertId: string; expertName: string; projectId: string | null; positionId: string | null; canWrite: boolean; onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [rows, setRows] = useState<QualificationMemoRow[] | null>(null);
  const [ready, setReady] = useState(true);
  const [draft, setDraft] = useState("");
  const [pending, startTransition] = useTransition();
  const [loadError, setLoadError] = useState<string | null>(null);

  function load() {
    setLoadError(null);
    startTransition(async () => {
      const r = await listQualificationMemos(expertId);
      if (!r.ok) {
        setLoadError(r.error);
        setRows([]);
      } else {
        setRows(r.rows);
        setReady(r.ready);
      }
    });
  }
  // 첫 로드는 효과에서 (위 ResumeSummaryDialog와 같은 수정, 2026-12-26)
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expertId]);

  function submit() {
    const body = draft.trim();
    if (!body) return;
    startTransition(async () => {
      const r = await addQualificationMemo({ expertId, projectId, positionId, body });
      if (!r.ok) {
        toast({ variant: "destructive", description: r.error });
        return;
      }
      setDraft("");
      load();
      router.refresh();
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const r = await deleteQualificationMemo(id);
      if (!r.ok) toast({ variant: "destructive", description: r.error });
      else {
        load();
        router.refresh();
      }
    });
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v && !pending) onClose(); }}>
      <DialogContent className="flex max-h-[85vh] flex-col overflow-hidden sm:max-w-lg" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>자격메모 이력 — {expertName}</DialogTitle>
          <DialogDescription>
            여러 프로젝트의 섭외 후보 리스트를 쓰며 이 전문가에게 남긴 자격메모가 모여 있습니다. 우리 회사 안에서만 보이고 전문가 본인·다른 회사에는 보이지 않습니다.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
          {rows === null && <p className="text-xs text-muted-foreground">불러오는 중…</p>}
          {loadError && <p className="rounded-md border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">{loadError}</p>}
          {rows !== null && !ready && <p className="text-sm text-muted-foreground">자격메모 저장소가 아직 열리지 않았습니다 (마이그레이션 0012 적용 전).</p>}
          {rows !== null && ready && rows.length === 0 && <p className="text-sm text-muted-foreground">아직 자격메모가 없습니다. 첫 메모를 남겨 보세요.</p>}
          {rows?.map((m) => (
            <div key={m.id} className="rounded-lg bg-secondary/60 p-2.5">
              <p className="whitespace-pre-wrap text-sm">{m.body}</p>
              <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                {m.projectName ? <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-semibold text-indigo-700">{m.projectName}</span> : <span className="rounded bg-neutral-100 px-1.5 py-0.5">프로젝트 외</span>}
                <span>{m.authorName ?? "?"} · {new Date(m.createdAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", hour12: false })}</span>
                {m.deletable && (
                  <button type="button" className="ml-auto inline-flex items-center gap-0.5 text-destructive hover:underline" disabled={pending} onClick={() => remove(m.id)} title="본인이 쓴 메모는 10분 안에만 지울 수 있습니다">
                    <Trash2 className="h-3 w-3" aria-hidden /> 지우기
                  </button>
                )}
              </p>
            </div>
          ))}
        </div>
        {canWrite && ready && (
          <div className="space-y-2 border-t pt-3">
            <Textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={500}
              placeholder={projectId ? "이 프로젝트 후보로서의 자격메모 (예: 해당 분야 강의 5년, 발주처 유사 사업 경험)" : "자격메모 (프로젝트 밖에서 남기는 일반 메모)"}
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">{draft.length} / 500 · 작성자·일시가 함께 남고, 지울 수 있는 시간은 10분입니다</span>
              <Button type="button" size="sm" onClick={submit} disabled={pending || !draft.trim()}>
                {pending ? "저장 중…" : "자격메모 추가"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
