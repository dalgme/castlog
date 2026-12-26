/**
 * 발주처 섭외계획 검토 메일 · 회신 (기획 승인 2026-12-26 — engagement-tabs-consolidation.md §4·§8).
 * 클라이언트 컴포넌트에서도 import 하는 타입·라벨 — server-only 의존을 두지 않는다.
 */

export type ClientReviewSendMethod = "link" | "pdf" | "both";

export const CLIENT_REVIEW_SEND_METHOD_LABELS: Record<ClientReviewSendMethod, string> = {
  link: "버튼(링크) — 새 탭에서 확인·회신",
  pdf: "PDF 첨부 — 파일로 확인",
  both: "버튼 + PDF 첨부",
};

export function isClientReviewSendMethod(v: string): v is ClientReviewSendMethod {
  return v === "link" || v === "pdf" || v === "both";
}

/** 회차 표기 — 1차는 "검토", 2차부터 "n차 보완 검토" (§8-2) */
export function clientReviewRoundLabel(round: number): string {
  return round <= 1 ? "검토" : `${round}차 보완 검토`;
}

export type ProjectClientContactView = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  org: string | null;
};

export type ClientPlanReplyView = {
  id: string;
  /** null = 전체 요청사항 */
  slotId: string | null;
  reviewSessionId: string | null;
  slotLabel: string | null;
  body: string;
  respondentName: string | null;
  source: "client" | "manual";
  createdByName: string | null;
  createdAt: string;
};

/** 발송 1건(수신자 1명) — 담당자 화면용 */
export type ClientPlanReviewView = {
  id: string;
  round: number;
  subject: string;
  recipientName: string | null;
  recipientEmail: string;
  sendMethod: ClientReviewSendMethod;
  sentByName: string | null;
  sentAt: string;
  openedAt: string | null;
  lastRepliedAt: string | null;
  revokedAt: string | null;
  /** 이 발송이 덮는 세션 */
  slotIds: string[];
  sessions: { slotId: string | null; slotLabel: string; staffMemo: string | null }[];
  replies: ClientPlanReplyView[];
};

/** 발주처가 보는 문서 — 후보의 이름·소속만 (연락처·단가·이력서 없음) */
export type ClientPlanDoc = {
  reviewId: string;
  round: number;
  tenantName: string | null;
  projectName: string;
  clientName: string | null;
  periodText: string | null;
  greeting: string | null;
  recipientName: string | null;
  sentAt: string;
  revoked: boolean;
  sessions: ClientPlanDocSession[];
  replies: ClientPlanReplyView[];
};

export type ClientPlanDocSession = {
  reviewSessionId: string;
  slotId: string | null;
  slotLabel: string;
  scheduleText: string | null;
  locationName: string | null;
  roleText: string | null;
  requiredCount: number;
  staffMemo: string | null;
  candidates: { rank: number; isTarget: boolean; name: string; affiliation: string | null }[];
};
