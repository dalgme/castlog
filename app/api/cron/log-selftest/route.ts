import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// 시험 배포 전용 — 운영 브랜치에는 넣지 않는다
export async function GET(request: Request) {
  const context = (globalThis as unknown as Record<symbol, { get?: () => { url?: string; headers?: Record<string, string>; waitUntil?: unknown } }>)[
    Symbol.for("@vercel/request-context")
  ]?.get?.();
  console.warn("[selftest] function warn 010-1234-5678");
  if (new URL(request.url).searchParams.get("throw")) throw new Error("[selftest] thrown");
  return NextResponse.json({
    vercelEnv: process.env.VERCEL_ENV ?? null,
    url: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    service: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    publishable: Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
    contextUrl: context?.url ?? null,
    contextHeaders: Boolean(context?.headers?.["x-vercel-id"]),
    waitUntil: typeof context?.waitUntil,
    installed: Boolean((globalThis as unknown as Record<symbol, unknown>)[Symbol.for("app.runtime-log.installed")]),
  });
}
