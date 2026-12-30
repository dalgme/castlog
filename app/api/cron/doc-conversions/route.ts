import { NextResponse, type NextRequest } from "next/server";

import { hasSupabaseEnv } from "@/lib/supabase/env";
import { sweepPendingConversions } from "@/lib/experts/pdf-conversion";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * 전문가 서류 PDF 자동 변환 대기 건 처리 (Vercel Cron — vercel.json 참조, 10분 주기).
 *
 * 업로드 직후 시도가 실패했거나(응답 뒤 프로세스 종료 등) 변환 서비스가 나중에 설정된 경우의 보험.
 * 인증은 다른 크론과 동일: CRON_SECRET이 있으면 Bearer만, 없으면 Vercel Cron 헤더만 통과시킨다.
 * 변환 서비스 미설정(DOC_CONVERTER_URL/SECRET 없음)이면 아무것도 건드리지 않고 configured:false 를 돌려준다.
 */
export async function GET(request: NextRequest) {
  if (!hasSupabaseEnv()) {
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  const secret = process.env.CRON_SECRET;
  const authorized = secret
    ? request.headers.get("authorization") === `Bearer ${secret}`
    : request.headers.get("x-vercel-cron") !== null;

  if (!authorized) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const result = await sweepPendingConversions(5);
  return NextResponse.json({ ok: true, ...result });
}
