import { CheckCircle2 } from "lucide-react";

import { TenantBrand, PoweredByCastlog } from "@/components/brand/tenant-brand";
import { getPublicTenantBrand, type TenantBrand as TenantBrandData } from "@/lib/branding/tenant-logo";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AcceptanceLetter } from "@/components/integrations/acceptance-letter";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { lookupAcceptanceLetterByToken } from "@/lib/integrations/acceptance-letter-link";

import { PublicSignForm } from "./sign-form";

export const metadata = {
  title: "섭외 수락서",
  robots: { index: false, follow: false },
};

const EMPTY_BRAND: TenantBrandData = { name: null, logoSrc: null };

/**
 * 수락서 공개 링크 (/c/{token}) — 기획 지시 2026-12-26: 전문가 포털 없이, 문자·메일 링크에서 바로 수락서를
 * 확인하고 서명(그리기 또는 이미지 올리기)해 승인한다. 전문가가 만나는 상대는 그 회사다 (§16).
 */
export default async function PublicAcceptanceLetterPage({ params }: { params: { token: string } }) {
  const shell = (body: React.ReactNode, brand: TenantBrandData = EMPTY_BRAND) => (
    <main className="flex min-h-screen flex-col items-center gap-6 bg-secondary/50 p-4 py-8">
      <TenantBrand name={brand.name} logoSrc={brand.logoSrc} />
      {body}
      <PoweredByCastlog />
    </main>
  );

  if (!hasSupabaseEnv()) {
    return shell(
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>섭외 수락서</CardTitle>
          <CardDescription>서버 설정이 완료되지 않아 처리를 진행할 수 없습니다.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const lookup = await lookupAcceptanceLetterByToken(params.token);
  if (!lookup.ok) {
    const brand = lookup.tenantId ? await getPublicTenantBrand(lookup.tenantId) : EMPTY_BRAND;
    return shell(
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>섭외 수락서</CardTitle>
          <CardDescription>
            이 링크는 더 이상 열 수 없습니다. 이미 승인이 끝났거나 기업이 수락서를 다시 보낸 경우입니다. 최근에 받은 문자·메일의
            링크를 확인하시고, 없으면 요청 기업 담당자에게 새 링크를 요청해 주세요.
          </CardDescription>
        </CardHeader>
      </Card>,
      brand
    );
  }

  const { view, tenantName, engagementStatus } = lookup;
  const a = view.acceptance;
  const brand: TenantBrandData = { name: tenantName, logoSrc: view.logoSrc };
  const canceled = engagementStatus !== "accepted";

  return shell(
    <div className="w-full max-w-4xl space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{a.program_name ?? a.project_name ?? "섭외"} 수락서</CardTitle>
          <CardDescription>
            <span className="font-medium text-foreground">{tenantName ?? "요청 기업"}</span>이(가) {a.expert_name} 전문가님께 보낸
            수락서입니다. 내용을 확인하고 아래에서 서명·승인하시면 참여가 확정됩니다. 별도 로그인은 없습니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {canceled ? (
            <Alert className="border-amber-300 bg-amber-50">
              <AlertDescription className="text-sm text-amber-900">
                이 섭외는 회수·취소되어 승인할 수 없습니다. 자세한 내용은 {tenantName ?? "요청 기업"} 담당자에게 확인해 주세요.
              </AlertDescription>
            </Alert>
          ) : a.status === "confirmed" ? (
            <Alert className="border-emerald-300 bg-emerald-50">
              <AlertDescription className="flex items-start gap-2 text-sm text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>
                  확인·승인이 완료되었습니다. 참여가 확정되었습니다.
                  {a.signed_at && ` (${new Date(a.signed_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", hour12: false })})`}
                </span>
              </AlertDescription>
            </Alert>
          ) : a.status === "issued" ? (
            <Alert>
              <AlertDescription className="text-sm">
                기업이 수락서를 작성 중입니다. 동봉 자료·안내를 붙여 송부하면 문자·메일로 다시 안내되며, 그때 이 화면에서 승인할 수 있습니다.
              </AlertDescription>
            </Alert>
          ) : (
            <PublicSignForm
              token={params.token}
              tenantName={tenantName}
              hasSignature={a.has_signature}
              signaturePreviewUrl={view.signatureUrl}
              sealPreviewUrl={view.sealUrl}
            />
          )}
          <AcceptanceLetter {...view} />
          <p className="text-[11px] text-muted-foreground">
            지급에 필요한 정보(계좌·소득 유형 등)는 {tenantName ?? "요청 기업"} 담당자가 별도로 안내합니다. 이 화면은 수락서 확인·승인용입니다.
          </p>
        </CardContent>
      </Card>
    </div>,
    brand
  );
}
