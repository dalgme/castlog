import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import { isMissingColumnError } from "@/lib/supabase/errors";
import { scheduleResumeSummary } from "@/lib/ai/resume-summary";
import {
  EXPERT_DOCUMENT_BUCKET,
  MAX_DOCUMENT_SIZE_BYTES,
  fileExtension,
} from "@/lib/experts/documents";

/**
 * 전문가 서류 PDF 자동 변환 (기획 지시 2026-12-30 — docs/decisions/expert-document-replace-and-pdf.md)
 *
 * hwp/hwpx/doc/docx/ppt/pptx 로 올라온 서류를 PDF 로 바꿔 '미리보기'가 열리게 한다.
 * 변환 자체는 Vercel 런타임이 할 수 없어(LibreOffice·한글 변환기 없음) **별도 변환 서비스**
 * (services/doc-converter — LibreOffice + H2Orestart)가 한다. 앱은 이 모듈을 통해서만 그 서비스를 부른다.
 *
 *  - 업로드 직후 `requestPdfConversion` 이 상태를 pending 으로 두고, 서비스가 설정돼 있으면 바로 시도한다.
 *  - 서비스가 설정되지 않은 환경(DOC_CONVERTER_URL/SECRET 없음)에서는 pending 으로 남고 화면이
 *    "PDF 변환 대기 — 변환 서비스 미설정" 을 그대로 말한다. 설정이 들어오면 크론(/api/cron/doc-conversions)이
 *    대기 건을 처리한다 — 플랫폼 SMS(b안)와 같은 보류 방식(§15).
 *  - 변환 결과 PDF 는 **새 서류 행**으로 올라오고(converted_from_document_id = 원본), 원본은 replaced 로
 *    내려간다. 파기하지 않는다(§14-4). 원본 파일은 그대로 저장소에 남아 있다.
 *  - 실패는 3회까지 재시도하고, 그 뒤에는 화면이 "직접 PDF 로 교체" 를 안내한다 (§12-9).
 *
 * 보안: 원본은 서버 메모리에서만 다루고 변환 서비스에는 공유 비밀(Bearer)로만 보낸다. 변환 서비스는
 * 파일을 저장하지 않는다(요청 처리 후 임시 파일 삭제). 민감 서류(통장사본·신분증)는 이미지·PDF 로만
 * 올라오므로 변환 대상이 아니다.
 */

export const PDF_CONVERTIBLE_EXTENSIONS = ["hwp", "hwpx", "doc", "docx", "ppt", "pptx"] as const;

export function isPdfConvertible(fileName: string): boolean {
  return (PDF_CONVERTIBLE_EXTENSIONS as readonly string[]).includes(fileExtension(fileName));
}

/** 변환 서비스 설정 여부 — 두 env 가 모두 있어야 켜진다 */
export function isPdfConverterConfigured(): boolean {
  return Boolean(process.env.DOC_CONVERTER_URL && process.env.DOC_CONVERTER_SECRET);
}

export type ConversionStatus = "none" | "pending" | "processing" | "done" | "failed";

export type ConversionState = {
  status: ConversionStatus;
  error: string | null;
  attempts: number;
  /** 이 행이 자동 변환으로 만들어진 PDF 면 원본 서류 id */
  convertedFrom: string | null;
};

/** 재시도 상한 — 넘으면 크론이 더 집지 않고 화면이 수동 교체를 안내한다 */
export const CONVERSION_MAX_ATTEMPTS = 3;

/**
 * 화면용 상태 문구 (§12-9 — 원인과 다음 행동을 함께).
 * configured=false 인 환경에서 pending 은 '서비스 미설정' 임을 숨기지 않는다.
 */
export function describeConversion(
  state: ConversionState | null | undefined,
  configured: boolean
): { label: string; detail: string; tone: "muted" | "info" | "warn" } | null {
  if (!state) return null;
  if (state.convertedFrom) {
    return { label: "자동 변환 PDF", detail: "원본(한글·오피스 파일)에서 자동으로 만든 PDF 입니다.", tone: "info" };
  }
  switch (state.status) {
    case "pending":
      return configured
        ? { label: "PDF 변환 대기", detail: "잠시 뒤 자동으로 PDF 가 만들어집니다. 그때까지는 '원본' 으로 열 수 있습니다.", tone: "muted" }
        : {
            label: "PDF 변환 대기 — 변환 서비스 미설정",
            detail:
              "이 환경에는 PDF 변환 서비스가 아직 연결되지 않았습니다. 지금은 '원본' 으로만 열 수 있고, 미리보기가 필요하면 PDF 파일로 직접 교체하세요.",
            tone: "warn",
          };
    case "processing":
      return { label: "PDF 변환 중", detail: "변환 서비스가 처리하고 있습니다.", tone: "muted" };
    case "failed":
      return {
        label: state.attempts >= CONVERSION_MAX_ATTEMPTS ? "PDF 변환 실패" : "PDF 변환 실패 — 재시도 예정",
        detail:
          (state.error ? `${state.error} ` : "") +
          (state.attempts >= CONVERSION_MAX_ATTEMPTS
            ? "자동 변환이 되지 않는 파일입니다. PDF 로 저장해 직접 교체해 주세요."
            : "잠시 뒤 다시 시도합니다."),
        tone: "warn",
      };
    default:
      return null;
  }
}

type AnyClient = SupabaseClient<Database>;

/**
 * 서류 id 목록의 변환 상태 — 화면(기업·전문가 포털)이 세션 클라이언트로 읽는다.
 * 컬럼 미적용 DB(마이그레이션 전)에서는 빈 맵 — 화면이 죽으면 안 된다 (§14-10 부재 폴백).
 */
export async function loadConversionStates(
  client: AnyClient,
  documentIds: string[]
): Promise<Map<string, ConversionState>> {
  const map = new Map<string, ConversionState>();
  if (documentIds.length === 0) return map;
  const { data, error } = await client
    .from("expert_documents")
    .select("id, conversion_status, conversion_error, conversion_attempts, converted_from_document_id")
    .in("id", documentIds);
  if (error) return map;
  for (const row of data ?? []) {
    map.set(row.id, {
      status: (row.conversion_status as ConversionStatus) ?? "none",
      error: row.conversion_error,
      attempts: row.conversion_attempts ?? 0,
      convertedFrom: row.converted_from_document_id,
    });
  }
  return map;
}

export type ConversionRequestOutcome = "queued" | "waiting_config" | "not_ready";

/**
 * 업로드 직후 호출 — 변환 대기로 표시하고, 서비스가 있으면 기다리지 않고 바로 시도한다.
 * 컬럼 미적용 DB 에서는 not_ready (원본 그대로 등록되고 화면도 그대로).
 */
export async function requestPdfConversion(documentId: string): Promise<ConversionRequestOutcome> {
  const admin = createAdminClient();
  const { error } = await admin
    .from("expert_documents")
    .update({ conversion_status: "pending", conversion_requested_at: new Date().toISOString(), conversion_error: null })
    .eq("id", documentId);
  if (error) {
    if (isMissingColumnError(error)) return "not_ready";
    return "not_ready";
  }
  if (!isPdfConverterConfigured()) return "waiting_config";
  // 응답을 기다리지 않는다 — 실패해도 크론이 다시 집는다
  void processPdfConversion(documentId).catch(() => {
    /* 크론 재시도 */
  });
  return "queued";
}

export type ConversionOutcome =
  | { status: "done"; pdfDocumentId: string }
  | { status: "failed"; error: string }
  | { status: "skipped"; reason: string };

const CONVERTER_TIMEOUT_MS = 90_000;

function clipError(message: string): string {
  return message.length > 400 ? `${message.slice(0, 400)}…` : message;
}

/** 변환 서비스 호출 — 원본 바이트를 보내고 PDF 바이트를 받는다 */
async function callConverter(source: Blob, ext: string, fileName: string): Promise<Uint8Array> {
  const base = (process.env.DOC_CONVERTER_URL ?? "").replace(/\/+$/, "");
  const secret = process.env.DOC_CONVERTER_SECRET ?? "";
  const response = await fetch(`${base}/convert`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/octet-stream",
      "X-Source-Ext": ext,
      // 파일명은 ASCII 만 (헤더 안전) — 변환기는 확장자만 쓴다
      "X-Source-Name": encodeURIComponent(fileName),
    },
    body: source,
    signal: AbortSignal.timeout(CONVERTER_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) {
    const text = (await response.text().catch(() => "")).trim();
    throw new Error(`변환 서비스 응답 ${response.status}${text ? `: ${text.slice(0, 200)}` : ""}`);
  }
  const pdf = new Uint8Array(await response.arrayBuffer());
  if (pdf.byteLength < 5 || new TextDecoder("latin1").decode(pdf.subarray(0, 5)) !== "%PDF-") {
    throw new Error("변환 결과가 PDF 가 아닙니다.");
  }
  if (pdf.byteLength > MAX_DOCUMENT_SIZE_BYTES) {
    throw new Error("변환된 PDF 가 10MB 를 넘습니다.");
  }
  return pdf;
}

/**
 * 한 건 변환 — 원본 다운로드 → 변환 서비스 → PDF 업로드 → PDF 행 생성 → 원본 replaced.
 * 어떤 단계든 실패하면 원본은 그대로 active 로 남는다 (이용자는 '원본' 으로 계속 열 수 있다).
 */
export async function processPdfConversion(documentId: string): Promise<ConversionOutcome> {
  if (!isPdfConverterConfigured()) return { status: "skipped", reason: "not_configured" };
  const admin = createAdminClient();
  const { data: doc, error } = await admin
    .from("expert_documents")
    .select(
      "id, expert_id, document_type, storage_path, file_name, status, uploaded_by_tenant_id, conversion_status, conversion_attempts"
    )
    .eq("id", documentId)
    .maybeSingle();
  if (error || !doc) return { status: "skipped", reason: "not_found" };
  if (doc.status !== "active") return { status: "skipped", reason: "not_active" };
  if (doc.conversion_status === "done") return { status: "skipped", reason: "already_done" };
  const ext = fileExtension(doc.file_name);
  if (!isPdfConvertible(doc.file_name)) {
    await admin.from("expert_documents").update({ conversion_status: "none" }).eq("id", doc.id);
    return { status: "skipped", reason: "not_convertible" };
  }

  await admin.from("expert_documents").update({ conversion_status: "processing" }).eq("id", doc.id);

  const fail = async (message: string): Promise<ConversionOutcome> => {
    await admin
      .from("expert_documents")
      .update({
        conversion_status: "failed",
        conversion_error: clipError(message),
        conversion_attempts: (doc.conversion_attempts ?? 0) + 1,
      })
      .eq("id", doc.id);
    return { status: "failed", error: message };
  };

  try {
    const { data: blob, error: downloadError } = await admin.storage
      .from(EXPERT_DOCUMENT_BUCKET)
      .download(doc.storage_path);
    if (downloadError || !blob) return await fail("원본 파일을 저장소에서 읽지 못했습니다.");

    const pdf = await callConverter(blob, ext, doc.file_name);

    const pdfPath = `${doc.expert_id}/${doc.document_type}/${crypto.randomUUID()}.pdf`;
    const { error: uploadError } = await admin.storage
      .from(EXPERT_DOCUMENT_BUCKET)
      .upload(pdfPath, pdf, { contentType: "application/pdf", upsert: false });
    if (uploadError) return await fail("변환된 PDF 저장에 실패했습니다.");

    const baseName = doc.file_name.replace(/\.[^.]+$/, "");
    const { data: created, error: insertError } = await admin
      .from("expert_documents")
      .insert({
        expert_id: doc.expert_id,
        document_type: doc.document_type,
        storage_path: pdfPath,
        file_name: `${baseName}.pdf`,
        file_size_bytes: pdf.byteLength,
        mime_type: "application/pdf",
        uploaded_by_tenant_id: doc.uploaded_by_tenant_id,
        converted_from_document_id: doc.id,
        conversion_status: "none",
      })
      .select("id")
      .single();
    if (insertError || !created) {
      await admin.storage.from(EXPERT_DOCUMENT_BUCKET).remove([pdfPath]);
      return await fail("변환된 PDF 서류 등록에 실패했습니다.");
    }

    const { error: replaceError } = await admin
      .from("expert_documents")
      .update({ status: "replaced", conversion_status: "done", conversion_error: null })
      .eq("id", doc.id);
    if (replaceError) {
      // PDF 는 이미 활성 — 이중 활성 상태를 숨기지 않고 실패로 남긴다 (크론이 재시도 시 already_done 으로 정리)
      return await fail("원본 교체 처리에 실패했습니다 (PDF 는 등록됨).");
    }

    await admin.from("expert_document_history").insert({
      document_id: created.id,
      expert_id: doc.expert_id,
      action: "converted",
      actor_auth_user_id: null,
    });
    await admin.from("audit_logs").insert({
      tenant_id: doc.uploaded_by_tenant_id,
      actor_auth_user_id: null,
      actor_role: "system",
      action: "expert_document.pdf_convert",
      resource_type: "expert_document",
      resource_id: created.id,
      after_data: {
        expert_id: doc.expert_id,
        document_type: doc.document_type,
        source_document_id: doc.id,
        source_extension: ext,
      },
    });

    // 이력서면 PDF 기준으로 AI 이력 요약을 다시 만들어 둔다 (기다리지 않는다)
    if (doc.document_type === "resume") scheduleResumeSummary(created.id, null);

    return { status: "done", pdfDocumentId: created.id };
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "알 수 없는 오류";
    return await fail(
      message.includes("abort") || message.includes("timeout") ? "변환 서비스 응답 시간 초과" : message
    );
  }
}

export type SweepResult = {
  configured: boolean;
  picked: number;
  done: number;
  failed: number;
  skipped: number;
  notReady?: boolean;
};

/**
 * 크론 — 대기·실패(재시도 가능)·오래 멈춘 processing 건을 집어 순차 처리한다.
 * 서비스 미설정이면 아무것도 건드리지 않는다 (대기 건은 설정 뒤 처리).
 */
export async function sweepPendingConversions(limit = 5): Promise<SweepResult> {
  const configured = isPdfConverterConfigured();
  const result: SweepResult = { configured, picked: 0, done: 0, failed: 0, skipped: 0 };
  if (!configured) return result;

  const admin = createAdminClient();
  const staleBefore = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { data: rows, error } = await admin
    .from("expert_documents")
    .select("id, conversion_status, updated_at")
    .eq("status", "active")
    .in("conversion_status", ["pending", "failed", "processing"])
    .lt("conversion_attempts", CONVERSION_MAX_ATTEMPTS)
    .order("conversion_requested_at", { ascending: true, nullsFirst: true })
    .limit(limit * 2);
  if (error) {
    if (isMissingColumnError(error)) return { ...result, notReady: true };
    return result;
  }
  const targets = (rows ?? [])
    .filter((r) => r.conversion_status !== "processing" || r.updated_at < staleBefore)
    .slice(0, limit);
  for (const row of targets) {
    result.picked += 1;
    const outcome = await processPdfConversion(row.id);
    if (outcome.status === "done") result.done += 1;
    else if (outcome.status === "failed") result.failed += 1;
    else result.skipped += 1;
  }
  return result;
}
