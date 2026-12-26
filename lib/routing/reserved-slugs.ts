/**
 * 테넌트 슬러그 예약어 (설계문서 5.2)
 *
 * - a~z 단일 문자 26개 전부: 공개 짧은 경로용으로 영구 예약.
 *   인쇄된 QR·발송된 문자는 회수가 불가능하므로, 향후 새 공개 경로가
 *   필요할 때 즉시 쓸 수 있도록 미리 전부 막아둔다.
 * - 새 공개 경로를 추가할 때는 이 파일의 PUBLIC_LINK_PATHS도 함께 갱신할 것.
 */

/** 단일 문자 a~z — 전부 예약 */
export const SINGLE_LETTER_SLUGS: readonly string[] = Array.from(
  { length: 26 },
  (_, i) => String.fromCharCode(97 + i)
);

/** 시스템 예약어 */
export const SYSTEM_RESERVED_SLUGS: readonly string[] = [
  "expert",
  "admin",
  "platform-admin",
  "api",
  "login",
  "logout",
  "signup",
  "forgot-password",
  "reset-password",
  "static",
  "assets",
  "public",
  "help",
  "support",
  "about",
  "contact",
  // /join/{tenant-slug} · /legal/{doc} — 정적 경로가 테넌트 경로보다 먼저 잡히므로
  // 같은 이름의 테넌트가 생기면 그 테넌트가 통째로 가려진다.
  "join",
  "legal",
  "terms",
  "privacy",
  "dashboard",
  "settings",
  "auth",
  "account",
  "_next",
];

/** 전체 예약어 집합 */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  ...SINGLE_LETTER_SLUGS,
  ...SYSTEM_RESERVED_SLUGS,
]);

/**
 * Phase 1에서 실제 사용하는 공개 짧은 경로.
 * Phase 2+ 예정: /s 설문 · /r 모집신청 · /g 방명록 · /c 위촉장 · /i 행사안내
 *               /m 멘토링 · /f 자료 · /v 수료증 · /a 출석
 */
export const PUBLIC_LINK_PATHS = {
  engagementConsent: "e", // 섭외 동의 (매직링크)
  engagementBundle: "b", // 묶음 섭외 동의 — 한 전문가·여러 세션 건을 URL 1개로 (기획 2026-08-30)
  expertJoin: "j", // 전문가 등록 요청 (신규)
  documentSubmit: "d", // 서류 제출·갱신 (기존 전문가)
  unsubscribe: "u", // 수신거부 — 광고성 발송 시 법적 필수
  externalSend: "x", // 외부 송신 — 전문가가 외부로 보낸 서류 다운로드(만료 링크)
  publicProfile: "p", // 전문가 공개 프로필 / 미니 이력서 (공유·QR)
  clientReview: "l", // 발주처 검토 웹문서 — 섭외 후보 리스트 · 섭외계획 검토 회신 (기획 2026-11-07 · 2026-12-26)
  acceptanceLetter: "c", // 수락서 확인·서명 — 전문가 포털 없이 공개 링크로 (기획 2026-12-26; 구 '위촉장서명' 예약 자리)
} as const;

export type PublicLinkKind = keyof typeof PUBLIC_LINK_PATHS;
