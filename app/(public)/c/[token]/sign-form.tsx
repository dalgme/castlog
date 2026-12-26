"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ImageUp, PenLine } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SignatureCanvas } from "@/components/expert/signature-canvas";
import { cn } from "@/lib/utils";

import { signPublicAcceptance } from "./actions";

/**
 * 공개 수락서 승인 폼 (기획 지시 2026-12-26 — 전문가 포털 미사용).
 * 스마트폰으로 서명을 그리거나, 서명·도장 이미지 파일을 올려 '확인 및 승인'한다.
 * 등록된 서명이 이미 배치돼 있으면 그대로 승인할 수 있다. 모바일 완전 대응(§10).
 */
export function PublicSignForm({
  token,
  tenantName,
  hasSignature,
  signaturePreviewUrl,
  sealPreviewUrl,
}: {
  token: string;
  tenantName: string | null;
  hasSignature: boolean;
  signaturePreviewUrl: string | null;
  sealPreviewUrl: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"draw" | "upload">("draw");
  const [drawn, setDrawn] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<{ dataUrl: string; name: string } | null>(null);
  const [signerName, setSignerName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const preset = hasSignature || Boolean(sealPreviewUrl);
  const ready = preset || (mode === "draw" ? drawn !== null : uploaded !== null);

  function onFile(file: File | null) {
    setError(null);
    if (!file) return;
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setError("PNG 또는 JPG 이미지만 올릴 수 있습니다.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("이미지 용량이 2MB를 넘습니다. 더 작은 파일로 올려 주세요.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setUploaded({ dataUrl: String(reader.result), name: file.name });
    reader.readAsDataURL(file);
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      const payload =
        mode === "draw" && drawn
          ? { dataUrl: drawn, kind: "signature" as const }
          : mode === "upload" && uploaded
            ? { dataUrl: uploaded.dataUrl, kind: "seal" as const }
            : {};
      const r = await signPublicAcceptance(token, { ...payload, signerName });
      if (!r.ok) {
        setError(r.error);
        setConfirming(false);
        return;
      }
      setDone(true);
      router.refresh();
    });
  }

  if (done) {
    return (
      <Alert className="border-emerald-300 bg-emerald-50">
        <AlertDescription className="flex items-start gap-2 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>
            <b>확인·승인이 완료되었습니다. 참여가 확정되었습니다.</b>
            <br />
            서명이 수락서에 기록되었고 {tenantName ?? "요청 기업"} 담당자에게 전달되었습니다. 이 링크는 닫혔으며, 수락서 사본이
            필요하시면 담당자에게 요청해 주세요.
          </span>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border-2 border-brand bg-white p-4">
      <div>
        <p className="text-sm font-bold text-brand-navy">아래 수락서 내용을 확인하신 뒤 승인해 주세요</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          승인하시면 서명이 수락서에 기록되고 참여가 <strong>확정</strong>됩니다. 별도 로그인은 없습니다. 확정 후 부득이하게
          참여가 어려워지면 {tenantName ?? "요청 기업"} 담당자에게 연락해 주세요.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {preset ? (
        <div className="rounded-md bg-secondary/40 p-2.5">
          <p className="text-xs text-muted-foreground">등록해 두신 서명·날인이 수락서에 배치되어 있습니다. 그대로 승인하시거나 아래에서 새로 서명할 수 있습니다.</p>
          <div className="mt-2 flex flex-wrap gap-3">
            {signaturePreviewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={signaturePreviewUrl} alt="등록된 서명" className="h-14 rounded border bg-white object-contain px-2" />
            )}
            {sealPreviewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={sealPreviewUrl} alt="등록된 날인" className="h-14 rounded border bg-white object-contain px-2" />
            )}
          </div>
        </div>
      ) : null}

      <div className="flex gap-1 rounded-md bg-secondary/60 p-1 text-xs">
        <button
          type="button"
          onClick={() => setMode("draw")}
          className={cn("flex flex-1 items-center justify-center gap-1 rounded px-2 py-1.5 font-semibold", mode === "draw" ? "bg-white shadow" : "text-muted-foreground")}
        >
          <PenLine className="h-3.5 w-3.5" aria-hidden /> 직접 서명 (스마트폰·마우스)
        </button>
        <button
          type="button"
          onClick={() => setMode("upload")}
          className={cn("flex flex-1 items-center justify-center gap-1 rounded px-2 py-1.5 font-semibold", mode === "upload" ? "bg-white shadow" : "text-muted-foreground")}
        >
          <ImageUp className="h-3.5 w-3.5" aria-hidden /> 서명·도장 이미지 올리기
        </button>
      </div>

      {mode === "draw" ? (
        <div className="space-y-1">
          <SignatureCanvas onChange={setDrawn} disabled={pending} heightClass="h-44" />
          <p className="text-[11px] text-muted-foreground">손가락이나 펜으로 서명해 주세요. 그린 서명은 다음 수락서에도 자동으로 쓰입니다.</p>
        </div>
      ) : (
        <div className="space-y-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0] ?? null)}
          />
          <Button type="button" variant="outline" className="w-full" onClick={() => fileRef.current?.click()} disabled={pending}>
            <ImageUp className="mr-1.5 h-4 w-4" aria-hidden />
            {uploaded ? `다른 파일 선택 (현재: ${uploaded.name})` : "서명 또는 도장 이미지 선택 (PNG·JPG, 2MB 이하)"}
          </Button>
          {uploaded && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={uploaded.dataUrl} alt="올린 서명·도장 미리보기" className="mx-auto max-h-28 rounded border bg-white object-contain p-2" />
          )}
          <p className="text-[11px] text-muted-foreground">올린 이미지는 암호화 저장소에만 보관되며 수락서의 날인 자리에 배치됩니다.</p>
        </div>
      )}

      <div className="space-y-1">
        <label className="text-xs text-muted-foreground" htmlFor="signer-name">서명자 이름 (선택)</label>
        <Input id="signer-name" value={signerName} onChange={(e) => setSignerName(e.target.value)} maxLength={60} placeholder="예: 홍길동" />
      </div>

      {confirming ? (
        <div className="space-y-2 rounded-lg border border-brand/40 bg-brand/5 p-3 text-sm">
          <p className="font-semibold">위 내용으로 참여를 확정하시겠습니까?</p>
          <p className="text-xs text-muted-foreground">승인은 되돌릴 수 없습니다. 서명이 수락서에 기록되고 {tenantName ?? "요청 기업"}에 전달됩니다.</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1" disabled={pending} onClick={() => setConfirming(false)}>돌아가기</Button>
            <Button type="button" className="flex-1" disabled={pending} onClick={submit}>
              {pending ? "처리 중…" : "예, 승인합니다"}
            </Button>
          </div>
        </div>
      ) : (
        <Button type="button" size="lg" className="h-12 w-full text-base" disabled={!ready || pending} onClick={() => setConfirming(true)}>
          <CheckCircle2 className="mr-1.5 h-4 w-4" aria-hidden /> 수락서 정보 확인 완료 및 승인(서명)
        </Button>
      )}
      {!ready && <p className="text-center text-[11px] text-muted-foreground">서명을 그리거나 이미지를 올리면 승인할 수 있습니다.</p>}
    </div>
  );
}
