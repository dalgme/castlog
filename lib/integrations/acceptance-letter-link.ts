import "server-only";

import { createHash, randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Tables } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMissingColumnError } from "@/lib/supabase/errors";
import { generateLinkToken, hashLinkToken } from "@/lib/auth/tokens";
import { buildPublicLink } from "@/lib/routing/links";
import { EXPERT_DOCUMENT_BUCKET, MAX_SIGNATURE_BYTES } from "@/lib/experts/documents";
import { refreshAcceptanceSignatureSnapshot } from "@/lib/integrations/acceptance";
import { refreshProjectEngagementStage } from "@/lib/integrations/project-engagement";
import { logEngagementEvent } from "@/lib/integrations/engagement-events";
import { getPublicTenantBrand } from "@/lib/branding/tenant-logo";
import type { AcceptanceAttachmentView, AcceptanceView } from "@/lib/integrations/acceptance-view";

type Admin = SupabaseClient<Database>;

/**
 * 수락서 공개 링크 (/c/{token}) — 기획 지시 2026-12-26: **전문가 포털을 거치지 않는다.**
 *  - 송부할 때 토큰을 발급해 문자·메일에 싣는다. 원문은 링크로만, DB에는 해시만.
 *  - 전문가는 로그인 없이 수락서를 보고, 스마트폰으로 서명을 그리거나 서명·도장 이미지를 올려 승인한다.
 *  - 승인하면 수락서가 확정되고(전원 승인 시 프로젝트 '확정'), 링크는 닫힌다.
 *  - 이미지는 암호화 버킷에만 저장하고 서명 만료 URL로만 노출한다 (§5).
 */

const SIGNED_URL_EXPIRES_SECONDS = 120;
const ATTACHMENT_URL_EXPIRES_SECONDS = 600;

/** 송부 시 토큰 발급(재송부면 새 토큰 — 옛 링크는 닫힌다). 컬럼 미적용 DB면 null */
export async function issueAcceptanceLetterLink(
  admin: Admin,
  acceptanceId: string
): Promise<string | null> {
  const token = generateLinkToken();
  const { error } = await admin
    .from("engagement_acceptances")
    .update({ letter_token_hash: hashLinkToken(token), letter_token_issued_at: new Date().toISOString() })
    .eq("id", acceptanceId);
  if (error) {
    if (!isMissingColumnError(error)) console.warn("[acceptance-letter] token issue failed:", error.message);
    return null;
  }
  try {
    return buildPublicLink("acceptanceLetter", token);
  } catch {
    return `/c/${token}`;
  }
}

export type AcceptanceLetterLookup =
  | { ok: true; view: AcceptanceView; tenantName: string | null; engagementStatus: string }
  | { ok: false; reason: "not_found" | "closed"; tenantId: string | null };

/** 토큰으로 수락서 열람 데이터 — service_role. 처음 열면 letter_opened_at 기록 + 감사로그 */
export async function lookupAcceptanceLetterByToken(token: string): Promise<AcceptanceLetterLookup> {
  const admin = createAdminClient();
  const { data: acceptance, error } = await admin
    .from("engagement_acceptances")
    .select("*")
    .eq("letter_token_hash", hashLinkToken(token))
    .maybeSingle();
  if (error || !acceptance) return { ok: false, reason: "not_found", tenantId: null };

  const { data: engagement } = await admin
    .from("expert_engagements")
    .select("status")
    .eq("id", acceptance.engagement_id)
    .maybeSingle();

  const sign = async (path: string | null, expiresIn = SIGNED_URL_EXPIRES_SECONDS, downloadName?: string) => {
    if (!path) return null;
    const { data } = await admin.storage.from(EXPERT_DOCUMENT_BUCKET).createSignedUrl(path, expiresIn);
    if (!data?.signedUrl) return null;
    return downloadName ? `${data.signedUrl}&download=${encodeURIComponent(downloadName)}` : data.signedUrl;
  };
  const { data: attachmentRows } = await admin
    .from("engagement_acceptance_attachments")
    .select("id, file_name, storage_path, mime_type")
    .eq("acceptance_id", acceptance.id)
    .order("created_at", { ascending: true });
  const [signatureUrl, sealUrl, mapUrl, attachments, brand] = await Promise.all([
    sign(acceptance.signature_path),
    sign(acceptance.seal_path),
    sign(acceptance.map_image_path),
    Promise.all(
      (attachmentRows ?? []).map(async (a): Promise<AcceptanceAttachmentView> => {
        const ext = a.file_name.toLowerCase().split(".").pop() ?? "";
        const inline =
          a.mime_type === "application/pdf" ||
          (a.mime_type ?? "").startsWith("image/") ||
          ["pdf", "jpg", "jpeg", "png", "gif"].includes(ext);
        return {
          id: a.id,
          fileName: a.file_name,
          mimeType: a.mime_type,
          url: await sign(a.storage_path, ATTACHMENT_URL_EXPIRES_SECONDS, inline ? undefined : a.file_name),
        };
      })
    ),
    getPublicTenantBrand(acceptance.tenant_id),
  ]);

  if (!acceptance.letter_opened_at) {
    await admin
      .from("engagement_acceptances")
      .update({ letter_opened_at: new Date().toISOString() })
      .eq("id", acceptance.id)
      .is("letter_opened_at", null);
  }
  await admin.from("audit_logs").insert({
    tenant_id: acceptance.tenant_id,
    actor_auth_user_id: null,
    actor_role: "expert",
    action: "engagement_acceptance.view",
    resource_type: "engagement_acceptance",
    resource_id: acceptance.id,
    after_data: { via: "public_link" },
  });

  return {
    ok: true,
    view: { acceptance, logoSrc: brand.logoSrc, signatureUrl, sealUrl, mapUrl, attachments },
    tenantName: brand.name,
    engagementStatus: engagement?.status ?? "unknown",
  };
}

// ─── 서명·승인 ────────────────────────────────────────────────────────────────

function sniffImage(bytes: Buffer): { mime: "image/png" | "image/jpeg"; ext: "png" | "jpg" } | null {
  const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 8 && pngSig.every((b, i) => bytes[i] === b)) return { mime: "image/png", ext: "png" };
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  return null;
}

function decodeImageDataUrl(dataUrl: string): { ok: true; bytes: Buffer; mime: "image/png" | "image/jpeg"; ext: "png" | "jpg" } | { ok: false; error: string } {
  const m = /^data:(image\/png|image\/jpeg);base64,([\s\S]+)$/.exec(dataUrl.trim());
  if (!m) return { ok: false, error: "서명·도장 이미지는 PNG 또는 JPG만 올릴 수 있습니다." };
  let bytes: Buffer;
  try {
    bytes = Buffer.from(m[2] ?? "", "base64");
  } catch {
    return { ok: false, error: "이미지를 해석할 수 없습니다. 다른 파일로 다시 시도해 주세요." };
  }
  if (bytes.length === 0) return { ok: false, error: "빈 이미지는 저장할 수 없습니다." };
  if (bytes.length > MAX_SIGNATURE_BYTES) return { ok: false, error: "이미지 용량이 2MB를 넘습니다. 더 작은 파일로 올려 주세요." };
  const sniffed = sniffImage(bytes);
  if (!sniffed) return { ok: false, error: "실제 이미지 형식이 PNG·JPG가 아닙니다." };
  return { ok: true, bytes, mime: sniffed.mime, ext: sniffed.ext };
}

/**
 * 공개 링크에서 그린 서명 / 올린 도장 이미지를 전문가 서류(expert_documents: signature·seal)로 등록한다 —
 * 다음 수락서에는 자동으로 배치되게. 같은 유형의 기존 건은 replaced.
 */
async function registerSignatureImage(
  admin: Admin,
  expertId: string,
  kind: "signature" | "seal",
  bytes: Buffer,
  mime: string,
  ext: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const storagePath = `${expertId}/${kind}/${randomUUID()}.${ext}`;
  const { error: uploadError } = await admin.storage
    .from(EXPERT_DOCUMENT_BUCKET)
    .upload(storagePath, bytes, { contentType: mime, upsert: false });
  if (uploadError) return { ok: false, error: "서명 이미지를 저장하지 못했습니다 (시스템 오류). 다시 시도해 주세요." };
  const { data: previous } = await admin
    .from("expert_documents")
    .select("id")
    .eq("expert_id", expertId)
    .eq("document_type", kind)
    .eq("status", "active");
  const { error: insertError } = await admin.from("expert_documents").insert({
    expert_id: expertId,
    document_type: kind,
    storage_path: storagePath,
    file_name: `${kind}-${new Date().toISOString().slice(0, 10)}.${ext}`,
    file_size_bytes: bytes.length,
    mime_type: mime,
  });
  if (insertError) return { ok: false, error: "서명 정보를 기록하지 못했습니다 (시스템 오류). 다시 시도해 주세요." };
  if (previous && previous.length > 0) {
    await admin
      .from("expert_documents")
      .update({ status: "replaced" })
      .in(
        "id",
        previous.map((d) => d.id)
      );
  }
  return { ok: true };
}

export type PublicSignResult = { ok: true } | { ok: false; error: string };

/**
 * 공개 링크 승인(서명) — 포털의 signAcceptance와 같은 효과: 서명 등록 → 수락서에 배치 → 확정 → 프로젝트 단계 재판정.
 * 토큰이 곧 접근권이다. 서명이 끝나면 토큰을 비워 링크를 닫는다.
 */
export async function signAcceptanceByToken(
  token: string,
  input: { dataUrl?: string | null; kind?: "signature" | "seal"; signerName?: string | null; ip?: string | null }
): Promise<PublicSignResult> {
  const admin = createAdminClient();
  const { data: acceptance } = await admin
    .from("engagement_acceptances")
    .select("id, tenant_id, expert_id, engagement_id, status, has_signature, expert_name")
    .eq("letter_token_hash", hashLinkToken(token))
    .maybeSingle();
  if (!acceptance) return { ok: false, error: "이 링크는 더 이상 열 수 없습니다 (닫힘·만료). 요청 기업 담당자에게 새 링크를 요청해 주세요." };
  if (acceptance.status === "confirmed") return { ok: false, error: "이미 승인이 완료된 수락서입니다." };
  if (acceptance.status !== "sent" && acceptance.status !== "signed") {
    return { ok: false, error: "아직 기업이 송부하지 않은 수락서입니다 (상태 미충족). 기업이 송부하면 문자·메일로 안내됩니다." };
  }
  const { data: live } = await admin
    .from("expert_engagements")
    .select("status, project_id, is_practice")
    .eq("id", acceptance.engagement_id)
    .maybeSingle();
  if (live?.status !== "accepted") {
    return { ok: false, error: "이 섭외는 이미 회수·취소되어 승인할 수 없습니다. 요청 기업 담당자에게 확인해 주세요." };
  }

  if (input.dataUrl) {
    const decoded = decodeImageDataUrl(input.dataUrl);
    if (!decoded.ok) return decoded;
    const kind = input.kind ?? "signature";
    // 서명은 PNG만(캔버스), 도장은 PNG·JPG 모두
    if (kind === "signature" && decoded.mime !== "image/png") {
      return { ok: false, error: "서명은 화면에서 그린 PNG 서명만 저장합니다. 이미지 파일은 ‘도장(이미지) 올리기’를 쓰세요." };
    }
    const registered = await registerSignatureImage(admin, acceptance.expert_id, kind, decoded.bytes, decoded.mime, decoded.ext);
    if (!registered.ok) return registered;
  }

  const hasSignature = acceptance.has_signature || (await refreshAcceptanceSignatureSnapshot(acceptance.id));
  // 도장만 올린 경우 has_signature는 false(서명 아님)일 수 있다 — seal_path가 있으면 승인 가능
  if (!hasSignature) {
    const { data: again } = await admin
      .from("engagement_acceptances")
      .select("seal_path")
      .eq("id", acceptance.id)
      .maybeSingle();
    if (!again?.seal_path) {
      return { ok: false, error: "서명이 없습니다. 아래 칸에 서명을 그리거나 서명·도장 이미지를 올린 뒤 승인해 주세요." };
    }
  }

  const now = new Date().toISOString();
  const ipHash = input.ip ? createHash("sha256").update(input.ip).digest("hex").slice(0, 32) : null;
  const { error } = await admin
    .from("engagement_acceptances")
    .update({
      status: "confirmed",
      signed_at: now,
      confirmed_at: now,
      signed_via: "public_link",
      signer_ip: ipHash,
      signer_name: input.signerName?.trim() || null,
      // 서명이 끝났으니 링크를 닫는다 — 문서는 기업 화면·PDF로 남는다
      letter_token_hash: null,
    })
    .eq("id", acceptance.id)
    .neq("status", "confirmed");
  if (error) return { ok: false, error: "승인 처리에 실패했습니다 (시스템 오류). 잠시 후 다시 시도해 주세요." };

  await admin.from("audit_logs").insert({
    tenant_id: acceptance.tenant_id,
    actor_auth_user_id: null,
    actor_role: "expert",
    action: "engagement_acceptance.confirm",
    resource_type: "engagement_acceptance",
    resource_id: acceptance.id,
    after_data: { via: "public_link", signer_name: input.signerName?.trim() || null },
  });
  if (live.project_id) await refreshProjectEngagementStage(live.project_id);
  await logEngagementEvent({
    tenantId: acceptance.tenant_id,
    engagementId: acceptance.engagement_id,
    type: "acceptance_confirmed",
    actorKind: "expert",
    actorLabel: acceptance.expert_name ?? "전문가",
    isPractice: live.is_practice ?? false,
  });
  return { ok: true };
}

export type { Tables };
