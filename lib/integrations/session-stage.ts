/**
 * 세션별 섭외 단계 (기획 승인 2026-12-26 — docs/decisions/engagement-tabs-consolidation.md §2).
 *
 * 섭외후보 등록 탭 한 곳에서 "등록 → 내부결재 → 보완 → 발주처 검토 → 섭외진행 → 확정"을
 * 세션(슬롯) 단위로 보여 준다. 판정은 **뒤에서 앞으로** — 종료·확정 같은 사실이 결재·클릭
 * 기록보다 먼저다. 결재 상태는 기존 섭외계획 게이트(slotStates)에서, 담당자의 선택은
 * engagement_slots.work_stage 에서 읽는다. 서버 액션·화면이 같은 함수를 쓴다.
 *
 * 'use client' 파일에서도 import 하므로 server-only 의존을 두지 않는다.
 */

import type { SlotPlanState } from "./engagement-plans";

export type SessionStage =
  | "draft"
  | "in_approval"
  | "revising"
  | "approved"
  | "client_review"
  | "engaging"
  | "confirmed"
  | "closed";

/** 담당자가 세션 카드에서 고른 단계 — engagement_slots.work_stage */
export type WorkStage = "engaging" | "revising" | "client_review" | null;

export const SESSION_STAGE_LABELS: Record<SessionStage, string> = {
  draft: "초안",
  in_approval: "내부결재 중",
  revising: "보완",
  approved: "결재 완료",
  client_review: "발주처 검토",
  engaging: "섭외진행",
  confirmed: "확정",
  closed: "종료",
};

export const SESSION_STAGE_DESCRIPTIONS: Record<SessionStage, string> = {
  draft:
    "후보를 등록하고 순위·단가를 정하는 단계입니다. 필요인원만큼 배정되면 ‘내부결재 상신’을 할 수 있습니다.",
  in_approval:
    "섭외계획 품의가 결재 진행 중입니다. 후보·순위·단가 편집은 잠깁니다. 결재가 끝나면 ‘결재 완료’가 됩니다.",
  revising:
    "반려·요청사항·되돌리기로 보완 중인 세션입니다. 후보를 고친 뒤 다시 내부결재를 올리거나(변경 품의) 바로 섭외진행을 시작할 수 있습니다.",
  approved:
    "내부결재가 끝났습니다. ‘섭외진행 시작’으로 섭외 요청을 열거나, 발주처 검토 메일을 먼저 보낼 수 있습니다.",
  client_review:
    "발주처에 섭외계획 검토 메일을 보낸 상태입니다. 회신이 오면 요청사항을 보고 보완 또는 섭외진행을 고릅니다.",
  engaging:
    "섭외 요청을 보내고 회신을 받는 단계입니다. 후보를 바꿔야 하면 ‘보완으로 되돌리기’를 누른 뒤 편집하세요.",
  confirmed: "필요인원이 전원 수락했습니다 (계약 성립). 명단은 ‘섭외 확정’ 탭에 있습니다.",
  closed: "세션이 종료 처리되었습니다.",
};

/** 단계 띠에 그리는 순서 — 종료는 띠 밖(배지)에 둔다 */
export const SESSION_STAGE_STRIP: readonly SessionStage[] = [
  "draft",
  "in_approval",
  "revising",
  "approved",
  "client_review",
  "engaging",
  "confirmed",
];

/** 단계 색 — Tailwind 리터럴 (기획 §14-6 디자인 잠금: 단계마다 한 색) */
export const SESSION_STAGE_TONE: Record<
  SessionStage,
  { chip: string; dot: string; ring: string }
> = {
  draft: {
    chip: "bg-slate-100 text-slate-800 border-slate-300",
    dot: "bg-slate-500",
    ring: "ring-slate-400",
  },
  in_approval: {
    chip: "bg-amber-100 text-amber-900 border-amber-300",
    dot: "bg-amber-500",
    ring: "ring-amber-400",
  },
  revising: {
    chip: "bg-rose-100 text-rose-900 border-rose-300",
    dot: "bg-rose-500",
    ring: "ring-rose-400",
  },
  approved: {
    chip: "bg-emerald-100 text-emerald-900 border-emerald-300",
    dot: "bg-emerald-500",
    ring: "ring-emerald-400",
  },
  client_review: {
    chip: "bg-cyan-100 text-cyan-900 border-cyan-300",
    dot: "bg-cyan-600",
    ring: "ring-cyan-400",
  },
  engaging: {
    chip: "bg-blue-100 text-blue-900 border-blue-300",
    dot: "bg-blue-600",
    ring: "ring-blue-400",
  },
  confirmed: {
    chip: "bg-lime-100 text-lime-900 border-lime-300",
    dot: "bg-lime-600",
    ring: "ring-lime-400",
  },
  closed: {
    chip: "bg-violet-100 text-violet-900 border-violet-300",
    dot: "bg-violet-600",
    ring: "ring-violet-400",
  },
};

export type SessionStageInput = {
  /** 세션 종료 시각 */
  completedAt: string | null;
  /** 수락(filled)된 자리 수 */
  filledCount: number;
  requiredCount: number;
  /** 세션의 결재 상태 — approvals 모듈이 꺼진 테넌트는 "module_off" */
  planState: SlotPlanState | "module_off";
  workStage: WorkStage;
  /** 발주처 검토 메일을 보낸 뒤 회신이 하나라도 왔는가 (BO-2) */
  clientReplied?: boolean;
};

export type SessionStageView = {
  stage: SessionStage;
  /** 발주처 검토의 부제 — 회신 대기 / 회신 도착 */
  sub: "awaiting_reply" | "replied" | null;
  /**
   * 보완 사유의 출처 — 화면이 사유 문구를 어디서 가져올지 정한다.
   * rejected: 반려 사유(계획 last_rejection_note) / changed: 승인 뒤 변경 /
   * work: 담당자가 되돌리며 남긴 메모(work_stage_note) / client: 발주처 요청사항
   */
  reasonKind: "rejected" | "changed" | "work" | null;
  /** 결재는 승인됐지만 그 뒤 내용이 바뀐 세션 — 변경 품의 또는 '변경 품의 생략' 선택 (§8-1) */
  changedAfterApproval: boolean;
};

/**
 * 세션 단계 판정 (§2-2). 입력의 사실 관계가 어긋나면 뒤쪽(사실) 우선.
 */
export function deriveSessionStage(input: SessionStageInput): SessionStageView {
  const base = (
    stage: SessionStage,
    extra: Partial<Omit<SessionStageView, "stage">> = {}
  ): SessionStageView => ({
    stage,
    sub: null,
    reasonKind: null,
    changedAfterApproval: input.planState === "changed",
    ...extra,
  });

  if (input.completedAt) return base("closed");
  if (input.requiredCount > 0 && input.filledCount >= input.requiredCount) {
    return base("confirmed");
  }
  const ps = input.planState;
  if (ps === "in_progress") return base("in_approval");
  if (ps === "rejected") return base("revising", { reasonKind: "rejected" });

  // 승인 뒤 내용이 바뀐 세션 — 섭외진행을 눌러 '변경 품의 생략'을 택했으면 그대로 진행 (§8-1)
  if (ps === "changed") {
    if (input.workStage === "engaging") return base("engaging");
    if (input.workStage === "client_review") {
      return base("client_review", { sub: input.clientReplied ? "replied" : "awaiting_reply" });
    }
    return base("revising", {
      reasonKind: input.workStage === "revising" ? "work" : "changed",
    });
  }

  if (ps === "approved" || ps === "module_off") {
    if (input.workStage === "engaging") return base("engaging");
    if (input.workStage === "client_review") {
      return base("client_review", { sub: input.clientReplied ? "replied" : "awaiting_reply" });
    }
    if (input.workStage === "revising") return base("revising", { reasonKind: "work" });
    // 결재 모듈이 없는 회사는 결재 단계가 없다 — 초안에서 바로 섭외진행을 연다
    return base(ps === "module_off" ? "draft" : "approved");
  }

  // none — 어느 살아 있는 계획에도 없음
  if (input.workStage === "revising") return base("revising", { reasonKind: "work" });
  if (input.workStage === "engaging") {
    // 결재 없이 섭외진행이 켜진 흔적(결재 모듈을 나중에 켠 회사 등) — 사실대로 보여 준다
    return base("engaging");
  }
  return base("draft");
}

/**
 * 섭외 요청 발송 가능 판정 — 서버 게이트(assertEngagementAllowed·dispatch)와 화면이 함께 쓴다.
 * approvals 켜짐: approved 세션이거나, changed 세션이 '변경 품의 생략'으로 섭외진행 중일 때.
 * approvals 꺼짐: 결재 판정이 없다 — 섭외진행을 켠 세션만.
 * 어느 쪽이든 담당자가 **섭외진행 시작을 눌러야**(work_stage=engaging) 열린다 (지시 07).
 */
export function sessionDispatchGate(input: {
  planState: SlotPlanState | "module_off";
  workStage: WorkStage;
  /** work_stage 컬럼이 없는 DB(마이그레이션 전) — 단계 클릭 요건을 적용하지 않는다 (§14-10) */
  workStageKnown?: boolean;
}): { ok: true } | { ok: false; reason: string } {
  const workStageKnown = input.workStageKnown !== false;
  const engaging = input.workStage === "engaging";
  if (input.planState === "module_off") {
    if (!workStageKnown || engaging) return { ok: true };
    return {
      ok: false,
      reason:
        "이 세션은 아직 섭외진행 단계가 아닙니다 (상태 미충족). 세션 카드에서 ‘섭외진행 시작’을 누른 뒤 요청을 보내 주세요.",
    };
  }
  if (input.planState === "approved" || (input.planState === "changed" && engaging)) {
    if (!workStageKnown || engaging) return { ok: true };
    return {
      ok: false,
      reason:
        "내부결재는 끝났지만 아직 섭외진행 단계가 아닙니다 (상태 미충족). 세션 카드에서 ‘섭외진행 시작’을 누른 뒤 요청을 보내 주세요.",
    };
  }
  switch (input.planState) {
    case "in_progress":
      return {
        ok: false,
        reason:
          "이 세션의 섭외계획 품의가 결재 진행 중입니다 (상태 미충족). 승인되면 ‘섭외진행 시작’을 눌러 요청을 보낼 수 있습니다.",
      };
    case "rejected":
      return {
        ok: false,
        reason:
          "이 세션이 담긴 섭외계획 품의가 반려되었습니다 (규칙). 후보를 보완한 뒤 ‘내부결재 상신’으로 다시 올려 주세요.",
      };
    case "changed":
      return {
        ok: false,
        reason:
          "결재 승인 뒤 이 세션의 내용이 바뀌었습니다 (규칙). ‘내부결재 상신’(변경 품의)을 올리거나, 세션 카드의 ‘섭외진행 시작’으로 변경 품의를 생략하고 진행해 주세요.",
      };
    case "none":
    default:
      return {
        ok: false,
        reason:
          "이 세션은 아직 내부결재를 거치지 않았습니다 (규칙). 세션을 선택해 ‘내부결재 상신’을 올리고 승인받은 뒤 진행해 주세요.",
      };
  }
}

/**
 * 후보·순위·단가·필요인원 편집 가능 여부 — 결재 중과 섭외진행 중은 잠근다 (§2-2).
 * 섭외진행 중 바꾸려면 ‘보완으로 되돌리기’를 먼저 누른다.
 */
export function sessionEditLock(view: SessionStageView): { locked: false } | { locked: true; reason: string } {
  if (view.stage === "in_approval") {
    return {
      locked: true,
      reason:
        "내부결재가 진행 중이라 후보·순위·단가·필요인원을 편집할 수 없습니다 (규칙). 결재가 끝나거나 결재건을 상신 취소한 뒤 조정하세요.",
    };
  }
  if (view.stage === "engaging") {
    return {
      locked: true,
      reason:
        "섭외진행 중이라 후보·순위·단가·필요인원이 잠겨 있습니다 (규칙). 세션 카드의 ‘보완으로 되돌리기’를 누른 뒤 편집하세요.",
    };
  }
  return { locked: false };
}

export function isWorkStage(value: unknown): value is Exclude<WorkStage, null> {
  return value === "engaging" || value === "revising" || value === "client_review";
}

export function isSessionStage(value: unknown): value is SessionStage {
  return (
    typeof value === "string" &&
    (SESSION_STAGE_STRIP as readonly string[]).concat("closed").includes(value)
  );
}
