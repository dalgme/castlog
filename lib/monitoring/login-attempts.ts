import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";

import { insertLogRows } from "@/lib/monitoring/runtime-log";

/**
 * 로그인 시도 기록 (login_attempts).
 *
 * - 이메일·휴대폰·IP는 원문을 저장하지 않고 sha256 값만 남긴다 — 같은 계정·같은
 *   곳에서 반복되는 실패를 알아볼 수 있으면 충분하다.
 * - best-effort: 기록 실패가 로그인 결과를 바꾸지 않는다.
 */
export async function recordLoginAttempt(input: {
  identifier: string;
  method: "password" | "sms_otp";
  success: boolean;
  userId?: string | null;
  /** 실패 사유 코드 (인증 서버의 오류 코드) */
  reason?: string | null;
}): Promise<void> {
  if (!process.env.VERCEL_ENV) return;
  try {
    const requestHeaders = headers();
    const ip =
      requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      requestHeaders.get("x-real-ip")?.trim() ||
      null;
    await insertLogRows("login_attempts", [
      {
        identifier_hash: sha256(input.identifier.trim().toLowerCase()).slice(0, 32),
        user_id: input.userId ?? null,
        ip_hash: ip ? sha256(ip).slice(0, 16) : null,
        method: input.method,
        success: input.success ? "true" : "false",
        reason: input.success ? null : (input.reason?.slice(0, 60) ?? "unknown"),
        user_agent: requestHeaders.get("user-agent")?.slice(0, 300) ?? null,
      },
    ]);
  } catch {
    // 기록 실패는 삼킨다 — 로그인 응답이 본체다
  }
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
