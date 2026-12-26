import "server-only";

import { existsSync } from "fs";
import path from "path";

import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";

import type { ClientPlanDoc } from "@/lib/integrations/client-plan-review-shared";
import { clientReviewRoundLabel } from "@/lib/integrations/client-plan-review-shared";

/**
 * 발주처 섭외계획 검토 PDF (기획 보정 2026-12-26 §8-3) — 메일에 첨부해 보내는 방식.
 * 회신 페이지와 같은 내용(세션·일정·장소·역할·후보명·메모)만 담는다. 연락처·단가·이력서는 없다.
 * 폰트는 수락서 PDF와 같은 나눔고딕 (lib/pdf/acceptance-pdf.tsx 참조).
 */

let fontsRegistered = false;
function registerFonts() {
  if (fontsRegistered) return;
  const dir = path.join(process.cwd(), "public", "fonts");
  const useLocal = existsSync(path.join(dir, "NanumGothic-Regular.ttf"));
  const base = (process.env.NEXT_PUBLIC_BASE_URL ?? "").replace(/\/+$/, "");
  const src = (file: string) => (useLocal ? path.join(dir, file) : `${base}/fonts/${file}`);
  Font.register({
    family: "NanumGothic",
    fonts: [
      { src: src("NanumGothic-Regular.ttf") },
      { src: src("NanumGothic-Bold.ttf"), fontWeight: 700 },
    ],
  });
  fontsRegistered = true;
}

const styles = StyleSheet.create({
  page: { fontFamily: "NanumGothic", fontSize: 10, lineHeight: 1.5, padding: 44, color: "#1f2937" },
  tenant: { fontSize: 9, color: "#6b7280", marginBottom: 2 },
  title: { fontSize: 17, fontWeight: 700, marginBottom: 2 },
  meta: { fontSize: 9, color: "#6b7280", marginBottom: 12 },
  greeting: { fontSize: 10, marginBottom: 14, color: "#374151" },
  session: { marginBottom: 12, border: "0.5 solid #e5e7eb", borderRadius: 4, padding: 8 },
  sessionTitle: { fontSize: 11, fontWeight: 700, marginBottom: 2 },
  sessionMeta: { fontSize: 9, color: "#4b5563" },
  memo: { fontSize: 9, color: "#9a3412", marginTop: 3 },
  candRow: { flexDirection: "row", borderBottom: "0.5 solid #f3f4f6", paddingVertical: 3, marginTop: 1 },
  candRank: { width: 34, color: "#6b7280" },
  candName: { width: 110, fontWeight: 700 },
  candAff: { flex: 1, color: "#4b5563" },
  candTag: { width: 48, textAlign: "right", color: "#065f46" },
  candTagSub: { width: 48, textAlign: "right", color: "#9ca3af" },
  replyBox: { marginTop: 14, padding: 8, border: "0.5 solid #e5e7eb", borderRadius: 4 },
  replyTitle: { fontSize: 10, fontWeight: 700, marginBottom: 4 },
  replyLine: { fontSize: 9, color: "#374151", marginBottom: 2 },
  footer: { position: "absolute", bottom: 24, left: 44, right: 44, fontSize: 8, color: "#9ca3af", textAlign: "center" },
});

export async function renderClientPlanReviewPdf(doc: ClientPlanDoc): Promise<Buffer> {
  registerFonts();
  const roundLabel = clientReviewRoundLabel(doc.round);
  const tenant = doc.tenantName ?? "요청 기업";
  const pdf = (
    <Document title={`${doc.projectName} 섭외계획 ${roundLabel}`} author={tenant} creator="CASTLOG">
      <Page size="A4" style={styles.page}>
        <Text style={styles.tenant}>{tenant}</Text>
        <Text style={styles.title}>
          {doc.projectName} 섭외계획 {roundLabel}
        </Text>
        <Text style={styles.meta}>
          {[doc.clientName ? `발주처 ${doc.clientName}` : null, doc.periodText ? `기간 ${doc.periodText}` : null, `세션 ${doc.sessions.length}개`]
            .filter(Boolean)
            .join(" · ")}
          {" · "}
          {new Date(doc.sentAt).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" })} 발송
        </Text>
        {doc.greeting && <Text style={styles.greeting}>{doc.greeting}</Text>}

        {doc.sessions.map((s, i) => (
          <View key={s.reviewSessionId} style={styles.session} wrap={false}>
            <Text style={styles.sessionTitle}>
              {i + 1}. {s.slotLabel}
            </Text>
            <Text style={styles.sessionMeta}>
              {[s.scheduleText, s.locationName, s.roleText, `필요인원 ${s.requiredCount}명`].filter(Boolean).join(" · ")}
            </Text>
            {s.staffMemo && <Text style={styles.memo}>담당자 메모: {s.staffMemo}</Text>}
            {s.candidates.length === 0 ? (
              <Text style={styles.sessionMeta}>등록된 후보가 없습니다.</Text>
            ) : (
              s.candidates.map((c) => (
                <View key={`${s.reviewSessionId}-${c.rank}-${c.name}`} style={styles.candRow}>
                  <Text style={styles.candRank}>{c.rank}순위</Text>
                  <Text style={styles.candName}>{c.name}</Text>
                  <Text style={styles.candAff}>{c.affiliation ?? ""}</Text>
                  <Text style={c.isTarget ? styles.candTag : styles.candTagSub}>{c.isTarget ? "섭외 대상" : "예비"}</Text>
                </View>
              ))
            )}
          </View>
        ))}

        <View style={styles.replyBox}>
          <Text style={styles.replyTitle}>요청사항 회신</Text>
          <Text style={styles.replyLine}>
            후보 교체·추가·일정 조정 등 요청사항이 있으시면 이 메일에 회신해 주세요. 반영하여 섭외를 진행하겠습니다.
          </Text>
          {doc.replies.length > 0 && (
            <>
              <Text style={[styles.replyTitle, { marginTop: 6 }]}>이전 회신</Text>
              {doc.replies.map((r) => (
                <Text key={r.id} style={styles.replyLine}>
                  [{r.slotLabel ?? "전체"}] {r.body}
                  {r.respondentName ? ` — ${r.respondentName}` : ""}
                </Text>
              ))}
            </>
          )}
        </View>

        <Text style={styles.footer}>
          {tenant} · 본 문서는 섭외 진행을 위한 검토용이며 후보의 연락처·비용은 포함하지 않습니다 · 캐스트로그로 생성
        </Text>
      </Page>
    </Document>
  );
  return renderToBuffer(pdf);
}
