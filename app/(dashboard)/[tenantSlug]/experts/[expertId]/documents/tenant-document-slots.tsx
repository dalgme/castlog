"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileUp } from "lucide-react";

import { DOCUMENT_ACCEPT_ATTR, DOCUMENT_TYPE_LABELS } from "@/lib/experts/documents";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

import { replaceTenantExpertDocument, type ReplaceSlotType } from "./actions";

export type SlotSource = "us" | "expert" | "other";

export type DocumentSlotView = {
  type: ReplaceSlotType;
  current: {
    id: string;
    fileName: string;
    createdAt: string;
    source: SlotSource;
    /** 변환 상태 문구 (서버가 판정) — 없으면 표시 안 함 */
    conversion: { label: string; detail: string; tone: "muted" | "info" | "warn" } | null;
  } | null;
};

const SOURCE_LABELS: Record<SlotSource, string> = {
  us: "우리 회사 등록",
  expert: "전문가 본인 등록",
  other: "다른 기업 등록",
};

/**
 * 이력서·프로필 파일 등록·교체 패널 (기획 지시 2026-12-30 — '이력서 대리 등록' 2026-11-11 을 두 슬롯으로 넓힘).
 *
 * 규칙은 파일 일괄 등록과 같다(자사 등록분은 교체, 타사 등록분은 불가). 다른 점 하나 — 전문가 본인이 올린
 * 파일은 '본인 등록분 교체' 확인을 켠 경우에만 덮어쓴다(전문가에게 알림, 원본은 이력 보존).
 * 한글·오피스 파일은 올린 뒤 PDF 로 자동 변환된다(변환 서비스가 설정된 환경). 결과 문구는 서버가 돌려준다.
 */
export function TenantDocumentSlots({
  expertId,
  expertName,
  slots,
  converterConfigured,
}: {
  expertId: string;
  expertName: string;
  slots: DocumentSlotView[];
  converterConfigured: boolean;
}) {
  return (
    <div className="rounded-lg border bg-white p-4">
      <div className="flex items-start gap-2">
        <FileUp className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-brand-navy">이력서·프로필 파일 등록·교체</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            회사가 보유한 이력서·프로필 파일(PDF·HWP/HWPX·DOC/DOCX·PPT/PPTX·이미지)을 이 전문가의 서류함에 넣거나 새 파일로
            바꿉니다. 등록한 파일은 우리 회사가 바로 볼 수 있고, 이력서는 AI 이력 요약이 만들어집니다. 전문가 본인도 포털에서
            이 파일을 보고 바꿀 수 있습니다.
            {converterConfigured
              ? " 한글·오피스 파일은 올린 뒤 자동으로 PDF 로 바뀝니다."
              : " 이 환경에는 PDF 변환 서비스가 아직 연결되지 않아 한글·오피스 파일은 원본 형식으로 등록됩니다 — 미리보기가 필요하면 PDF 로 올려 주세요."}
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {slots.map((slot) => (
              <DocumentSlot key={slot.type} expertId={expertId} expertName={expertName} slot={slot} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function DocumentSlot({
  expertId,
  expertName,
  slot,
}: {
  expertId: string;
  expertName: string;
  slot: DocumentSlotView;
}) {
  const [pending, startTransition] = useTransition();
  const [fileName, setFileName] = useState<string | null>(null);
  const [override, setOverride] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { toast } = useToast();

  const label = DOCUMENT_TYPE_LABELS[slot.type] ?? slot.type;
  const current = slot.current;
  const needsOverride = current?.source === "expert";
  const lockedByOther = current?.source === "other";
  const canSubmit = Boolean(fileName) && !pending && !lockedByOther && (!needsOverride || override);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const picked = inputRef.current?.files?.[0];
    if (!picked) return;
    const formData = new FormData();
    formData.set("expertId", expertId);
    formData.set("docType", slot.type);
    formData.set("file", picked);
    // 한글 파일명 보전 — 문자열 필드로 함께 보낸다 (전문가 포털 업로드와 같은 방식)
    formData.set("fileName", picked.name);
    if (needsOverride && override) formData.set("override", "1");
    startTransition(async () => {
      const result = await replaceTenantExpertDocument(formData);
      if (result.ok) {
        const parts = [
          result.replaced
            ? `${expertName} 전문가의 ${label}을(를) 새 파일로 교체했습니다.`
            : `${expertName} 전문가의 ${label}을(를) 등록했습니다.`,
        ];
        if (result.overrodeExpertUpload) parts.push("전문가 본인에게 교체 알림을 보냈습니다.");
        if (result.pdfConversion === "queued") parts.push("한글·오피스 파일이라 PDF 로 자동 변환 중입니다.");
        if (result.pdfConversion === "waiting_config")
          parts.push("PDF 변환 서비스가 설정되지 않아 원본 형식으로 등록됐습니다. 미리보기가 필요하면 PDF 로 다시 올려 주세요.");
        if (slot.type === "resume") parts.push("AI 이력 요약은 잠시 뒤 만들어집니다.");
        toast({ description: parts.join(" ") });
        setFileName(null);
        setOverride(false);
        form.reset();
        router.refresh();
      } else {
        toast({ variant: "destructive", description: result.error });
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2 rounded-md border p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-sm font-semibold">{label}</span>
        {current ? (
          <Badge variant={current.source === "us" ? "secondary" : "outline"} className="text-[10px]">
            {SOURCE_LABELS[current.source]}
          </Badge>
        ) : (
          <Badge variant="outline" className="text-[10px]">
            미등록
          </Badge>
        )}
      </div>
      {current && (
        <p className="truncate text-xs text-muted-foreground" title={current.fileName}>
          {current.fileName} · {new Date(current.createdAt).toLocaleDateString("ko-KR")}
        </p>
      )}
      {current?.conversion && (
        <p
          className={
            current.conversion.tone === "warn"
              ? "text-xs text-amber-700"
              : "text-xs text-muted-foreground"
          }
        >
          <span className="font-medium">{current.conversion.label}</span> — {current.conversion.detail}
        </p>
      )}
      {lockedByOther ? (
        <p className="text-xs text-muted-foreground">
          다른 기업이 등록한 파일이 있어 우리 회사가 바꿀 수 없습니다(규칙). 전문가에게 포털에서 교체를 요청하세요.
        </p>
      ) : (
        <>
          <Input
            ref={inputRef}
            type="file"
            name="file"
            accept={DOCUMENT_ACCEPT_ATTR}
            className="text-xs file:mr-2 file:cursor-pointer file:rounded-md file:border-0 file:bg-brand file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
            onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
            disabled={pending}
          />
          {needsOverride && (
            <label className="flex items-start gap-2 rounded-md bg-amber-50 p-2 text-xs text-amber-900">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={override}
                onChange={(e) => setOverride(e.target.checked)}
                disabled={pending}
              />
              <span>
                <span className="font-semibold">본인 등록분 교체</span> — 전문가가 직접 올린 {label}을(를) 회사 보유 파일로
                바꿉니다. 전문가에게 알림이 가고, 이전 파일은 이력으로 보존됩니다.
              </span>
            </label>
          )}
          <Button type="submit" size="sm" variant={current ? "outline" : "default"} disabled={!canSubmit}>
            {pending ? "등록 중…" : current ? `${label} 교체` : `${label} 등록`}
          </Button>
        </>
      )}
    </form>
  );
}
