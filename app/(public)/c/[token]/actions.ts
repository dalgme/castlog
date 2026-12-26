"use server";

import { headers } from "next/headers";
import { z } from "zod";

import { hasSupabaseEnv } from "@/lib/supabase/env";
import { signAcceptanceByToken, type PublicSignResult } from "@/lib/integrations/acceptance-letter-link";

const schema = z.object({
  /** 캔버스 서명(PNG) 또는 올린 서명·도장 이미지(PNG/JPG)의 data URL. 등록된 서명이 이미 있으면 생략 가능 */
  dataUrl: z.string().max(4_000_000).nullable().optional(),
  kind: z.enum(["signature", "seal"]).optional(),
  signerName: z.string().trim().max(60, "이름은 60자 이내로 적어 주세요.").nullable().optional(),
});

/** 공개 수락서 링크(/c) 승인 — 토큰이 곧 인증 수단 (service_role 처리). 로그인 없음 (기획 2026-12-26) */
export async function signPublicAcceptance(token: string, input: z.infer<typeof schema>): Promise<PublicSignResult> {
  if (!hasSupabaseEnv()) return { ok: false, error: "서버 설정이 완료되지 않았습니다." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "입력값을 확인하세요." };
  const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  return signAcceptanceByToken(token, { ...parsed.data, ip });
}
