"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { isMissingColumnError } from "@/lib/supabase/errors";
import { requireExecGrade } from "@/lib/auth/exec-gate";
import { requireProjectTeam } from "@/lib/projects/team";
import { getTenantModules } from "@/lib/modules/server";
import {
  buildPlanSnapshot,
  evaluatePlanGate,
  type SlotPlanState,
} from "@/lib/integrations/engagement-plans";
import { composePlanDoc, loadAdjustTab } from "@/lib/integrations/adjust-tab";
import { isPrePlanStage, projectStage } from "@/lib/integrations/project-stage";
import {
  deriveSessionStage,
  type SessionStage,
} from "@/lib/integrations/session-stage";
import {
  loadSlotWorkStages,
  logSlotStageEvent,
} from "@/lib/integrations/session-stage-server";
import { decidePlanFlow, type PlanFlow } from "@/lib/integrations/engagement-post-report";
import { collectClientRepliesForSlots } from "@/lib/integrations/client-plan-review";
import { gradeFromUser } from "@/lib/auth/tenant";

import { submitEngagementPlan } from "./position-assign-actions";
import { submitEngagementPlanChange } from "./plan-actions";

/**
 * 세션 단계 전환 액션 (기획 승인 2026-12-26 — docs/decisions/engagement-tabs-consolidation.md §2·§3).
 *
 * 담당자가 세션 카드의 단계를 **클릭**해 섭외진행을 켜고, 후보를 고쳐야 하면 보완으로 되돌린다.
 * 결재·회신 같은 사실은 기존 표에서 읽고(evaluatePlanGate), 여기서는 사람의 선택
 * (engagement_slots.work_stage)만 바꾼다. 모든 전환은 engagement_slot_stage_events 에 남는다.
 */

const idList = z.array(z.string().uuid()).min(1).max(200);

export type StageActionResult =
  | { ok: true; done: number; skipped: { label: string; reason: string }[] }
  | { ok: false; error: string };

type SlotLite = {
  id: string;
  slot_date: string;
  session_name: string | null;
  role_type: string;
  required_count: number;
  completed_at: string | null;
};

function labelOf(s: SlotLite): string {
  return `${s.slot_date} ${s.session_name ?? s.role_type}`;
}

async function loadProjectSlots(projectId: string, slotIds: string[]) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("engagement_slots")
    .select("id, slot_date, session_name, role_type, required_count, completed_at")
    .eq("project_id", projectId)
    .in("id", slotIds);
  if (error) {
    if (!isMissingColumnError(error)) return [] as SlotLite[];
    const { data: legacy } = await supabase
      .from("engagement_slots")
      .select("id, slot_date, session_name, role_type, required_count")
      .eq("project_id", projectId)
      .in("id", slotIds);
    return (legacy ?? []).map((s) => ({ ...s, completed_at: null })) as SlotLite[];
  }
  return (data ?? []) as SlotLite[];
}

async function filledCounts(slotIds: string[]): Promise<Map<string, number>> {
  const supabase = createClient();
  const { data } = await supabase
    .from("engagement_slot_positions")
    .select("slot_id, status")
    .in("slot_id", slotIds)
    .eq("status", "filled");
  const m = new Map<string, number>();
  for (const p of data ?? []) m.set(p.slot_id, (m.get(p.slot_id) ?? 0) + 1);
  return m;
}

function revalidate() {
  revalidatePath("/[tenantSlug]/projects/[projectId]", "page");
}

/**
 * 섭외진행 시작 — 세션(들)의 work_stage를 engaging으로.
 * 결재 모듈이 켜진 회사: approved 세션, 또는 승인 뒤 바뀐(changed) 세션(=변경 품의 생략, §8-1).
 * 한 번도 결재받지 않은(none)·결재 중·반려 세션은 거부하고 이유를 돌려준다.
 */
export async function startEngaging(
  projectId: string,
  slotIds: string[]
): Promise<StageActionResult> {
  if (!idList.safeParse(slotIds).success) {
    return { ok: false, error: "세션 지정이 올바르지 않습니다 (시스템 결함). 새로고침 후 다시 시도해 주세요." };
  }
  const gate = await requireProjectTeam(projectId, "exec:sessionStage");
  if (!gate.ok) return gate;
  // 섭외진행을 켜는 것은 발송을 여는 행위다 — 발송 권한(레벨 4)과 같은 선
  const exec = await requireExecGrade("engagementRequest");
  if (!exec.ok) return exec;

  const supabase = createClient();
  const modules = await getTenantModules();
  const [slots, planGate, work, filled] = await Promise.all([
    loadProjectSlots(projectId, slotIds),
    evaluatePlanGate(projectId, modules.approvals),
    loadSlotWorkStages(projectId, supabase),
    filledCounts(slotIds),
  ]);
  if (!work.known) {
    return {
      ok: false,
      error:
        "세션 단계 기능이 아직 이 데이터베이스에 적용되지 않았습니다 (시스템 결함). 관리자에게 마이그레이션 0019 적용을 요청해 주세요.",
    };
  }
  const skipped: { label: string; reason: string }[] = [];
  const targets: { slot: SlotLite; prev: SessionStage; skippedChange: boolean }[] = [];
  for (const slot of slots) {
    const planState: SlotPlanState | "module_off" = planGate.required
      ? (planGate.slotStates[slot.id] ?? "none")
      : "module_off";
    const cur = work.bySlot.get(slot.id);
    const view = deriveSessionStage({
      completedAt: slot.completed_at,
      filledCount: filled.get(slot.id) ?? 0,
      requiredCount: slot.required_count,
      planState,
      workStage: cur?.workStage ?? null,
    });
    if (view.stage === "engaging") {
      skipped.push({ label: labelOf(slot), reason: "이미 섭외진행 중입니다." });
      continue;
    }
    if (view.stage === "closed" || view.stage === "confirmed") {
      skipped.push({ label: labelOf(slot), reason: `이미 ${view.stage === "closed" ? "종료" : "확정"}된 세션입니다.` });
      continue;
    }
    if (planState === "in_progress") {
      skipped.push({ label: labelOf(slot), reason: "내부결재가 진행 중입니다. 승인된 뒤 시작할 수 있습니다 (상태 미충족)." });
      continue;
    }
    if (planState === "rejected") {
      skipped.push({ label: labelOf(slot), reason: "반려된 세션입니다. 보완 후 내부결재를 다시 올려 승인받아야 합니다 (규칙)." });
      continue;
    }
    if (planState === "none") {
      skipped.push({ label: labelOf(slot), reason: "아직 내부결재를 거치지 않은 세션입니다. ‘내부결재 상신’ 후 승인받아야 합니다 (규칙)." });
      continue;
    }
    targets.push({ slot, prev: view.stage, skippedChange: planState === "changed" });
  }
  if (targets.length === 0) {
    return {
      ok: false,
      error:
        skipped[0]
          ? `시작할 수 있는 세션이 없습니다. ${skipped[0].label}: ${skipped[0].reason}`
          : "시작할 세션이 없습니다.",
    };
  }

  const now = new Date().toISOString();
  for (const t of targets) {
    const note = t.skippedChange ? "변경 품의 생략 — 보완 내용으로 바로 섭외진행" : null;
    const { error } = await supabase
      .from("engagement_slots")
      .update({
        work_stage: "engaging",
        work_stage_note: note,
        work_stage_at: now,
        work_stage_by: gate.actor.userId,
      })
      .eq("id", t.slot.id);
    if (error) {
      skipped.push({ label: labelOf(t.slot), reason: "저장에 실패했습니다 (시스템 결함). 다시 시도해 주세요." });
      continue;
    }
    await logSlotStageEvent(supabase, {
      tenantId: gate.actor.tenantId,
      projectId,
      slotId: t.slot.id,
      stage: "engaging",
      prevStage: t.prev,
      source: "user",
      note: note ?? "섭외진행 시작",
      actorUserId: gate.actor.userId,
    });
  }

  // 결재 모듈이 없는 회사는 품의 단계가 없다 — 프로젝트 단계를 '결재 완료'로 열어 둔다
  const { data: project } = await supabase
    .from("projects")
    .select("engagement_stage")
    .eq("id", projectId)
    .maybeSingle();
  if (project && isPrePlanStage(projectStage(project.engagement_stage))) {
    if (!modules.approvals || targets.some((t) => t.skippedChange)) {
      await supabase.from("projects").update({ engagement_stage: "plan_approved" }).eq("id", projectId);
    }
  }

  await supabase.from("audit_logs").insert({
    tenant_id: gate.actor.tenantId,
    actor_auth_user_id: gate.actor.userId,
    actor_role: gate.actor.role,
    action: "engagement_slot.start_engaging",
    resource_type: "project",
    resource_id: projectId,
    after_data: {
      slot_ids: targets.map((t) => t.slot.id),
      skipped_change_approval: targets.filter((t) => t.skippedChange).map((t) => t.slot.id),
    },
  });
  revalidate();
  return { ok: true, done: targets.length - skipped.filter((s) => s.reason.includes("저장에 실패")).length, skipped };
}

const revertSchema = z.object({
  slotId: z.string().uuid(),
  note: z.string().trim().max(500, "사유는 500자 이내로 적어 주세요.").optional(),
});

/**
 * 보완으로 되돌리기 — 섭외진행·결재 완료·발주처 검토 세션의 편집 잠금을 푼다.
 * 이미 나간 요청은 그대로 둔다(회수는 행별 버튼). 바뀐 내용은 다음 '내부결재 상신'(변경 품의) 또는
 * '섭외진행 시작'(변경 품의 생략)에서 처리한다.
 */
export async function revertToRevising(
  projectId: string,
  input: z.infer<typeof revertSchema>
): Promise<StageActionResult> {
  const parsed = revertSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "입력값을 확인하세요." };
  const gate = await requireProjectTeam(projectId, "exec:sessionStage");
  if (!gate.ok) return gate;

  const supabase = createClient();
  const [slots, work] = await Promise.all([
    loadProjectSlots(projectId, [parsed.data.slotId]),
    loadSlotWorkStages(projectId, supabase),
  ]);
  const slot = slots[0];
  if (!slot) return { ok: false, error: "세션을 찾을 수 없습니다 (열람 범위 밖이거나 삭제됨)." };
  if (!work.known) {
    return { ok: false, error: "세션 단계 기능이 아직 적용되지 않았습니다 (시스템 결함). 관리자에게 문의해 주세요." };
  }
  const modules = await getTenantModules();
  const planGate = await evaluatePlanGate(projectId, modules.approvals);
  const planState = planGate.required ? (planGate.slotStates[slot.id] ?? "none") : "module_off";
  if (planState === "in_progress") {
    return {
      ok: false,
      error: "내부결재가 진행 중인 세션은 되돌릴 수 없습니다 (규칙). 결재 화면에서 상신 취소를 하거나 결재가 끝난 뒤 보완하세요.",
    };
  }
  const prev = deriveSessionStage({
    completedAt: slot.completed_at,
    filledCount: 0,
    requiredCount: slot.required_count,
    planState,
    workStage: work.bySlot.get(slot.id)?.workStage ?? null,
  }).stage;
  const note = parsed.data.note?.trim() || null;
  const { error } = await supabase
    .from("engagement_slots")
    .update({
      work_stage: "revising",
      work_stage_note: note,
      work_stage_at: new Date().toISOString(),
      work_stage_by: gate.actor.userId,
    })
    .eq("id", slot.id);
  if (error) return { ok: false, error: "저장에 실패했습니다 (시스템 결함). 다시 시도해 주세요." };
  await logSlotStageEvent(supabase, {
    tenantId: gate.actor.tenantId,
    projectId,
    slotId: slot.id,
    stage: "revising",
    prevStage: prev,
    source: "user",
    note: note ? `보완으로 되돌림 — ${note}` : "보완으로 되돌림",
    actorUserId: gate.actor.userId,
  });
  await supabase.from("audit_logs").insert({
    tenant_id: gate.actor.tenantId,
    actor_auth_user_id: gate.actor.userId,
    actor_role: gate.actor.role,
    action: "engagement_slot.revert_revising",
    resource_type: "engagement_slot",
    resource_id: slot.id,
    after_data: { project_id: projectId, note, prev_stage: prev },
  });
  revalidate();
  return { ok: true, done: 1, skipped: [] };
}

/** 보완 끝(변경 없음) — 클릭 단계를 비워 결재 완료/초안으로 돌아간다 */
export async function finishRevising(projectId: string, slotId: string): Promise<StageActionResult> {
  if (!z.string().uuid().safeParse(slotId).success) {
    return { ok: false, error: "세션 지정이 올바르지 않습니다 (시스템 결함)." };
  }
  const gate = await requireProjectTeam(projectId, "exec:sessionStage");
  if (!gate.ok) return gate;
  const supabase = createClient();
  const { error } = await supabase
    .from("engagement_slots")
    .update({ work_stage: null, work_stage_note: null, work_stage_at: new Date().toISOString(), work_stage_by: gate.actor.userId })
    .eq("id", slotId)
    .eq("project_id", projectId);
  if (error) return { ok: false, error: "저장에 실패했습니다 (시스템 결함). 다시 시도해 주세요." };
  await logSlotStageEvent(supabase, {
    tenantId: gate.actor.tenantId,
    projectId,
    slotId,
    stage: "approved",
    prevStage: "revising",
    source: "user",
    note: "보완 종료 (변경 없음)",
    actorUserId: gate.actor.userId,
  });
  revalidate();
  return { ok: true, done: 1, skipped: [] };
}

// ─── 내부결재 상신 (세션 단건·다중) ──────────────────────────────────────────────

export type SubmissionGroup = {
  kind: "new" | "change";
  /** 변경 품의면 바꾸는 승인 계획 id */
  planId: string | null;
  planRevision: number | null;
  slotIds: string[];
  labels: string[];
  /** 사전 품의 / 사후보고 판정 (38번) */
  flow: PlanFlow;
};

export type SubmissionPreview = {
  groups: SubmissionGroup[];
  skipped: { slotId: string; label: string; reason: string }[];
  /** 품의서 본문 미리보기 (신규 묶음 기준, 없으면 변경 묶음) */
  note: string;
  approvalsEnabled: boolean;
};

/**
 * 선택 세션을 신규 품의 / 변경 품의 묶음으로 나눠 미리 보여 준다 (§3 다중 선택 상신).
 * 상신 액션도 같은 함수로 묶음을 만들어 "본 것과 올라가는 것"이 같다.
 */
export async function previewSessionSubmission(
  projectId: string,
  slotIds: string[]
): Promise<{ ok: true; preview: SubmissionPreview } | { ok: false; error: string }> {
  if (!idList.safeParse(slotIds).success) {
    return { ok: false, error: "세션을 하나 이상 선택해 주세요." };
  }
  const gate = await requireProjectTeam(projectId, "exec:sessionStage");
  if (!gate.ok) return gate;
  const grouped = await groupForSubmission(projectId, slotIds, gradeFromUser(gate.actor.user));
  if (!grouped.ok) return grouped;
  const data = await loadAdjustTab(projectId);
  const first = grouped.preview.groups[0];
  const note = first ? composePlanDoc(data, first.slotIds).note : "";
  return { ok: true, preview: { ...grouped.preview, note } };
}

async function groupForSubmission(
  projectId: string,
  slotIds: string[],
  requesterGrade: string | null
): Promise<{ ok: true; preview: Omit<SubmissionPreview, "note"> } | { ok: false; error: string }> {
  const supabase = createClient();
  const modules = await getTenantModules();
  const [slots, planGate, work, filled] = await Promise.all([
    loadProjectSlots(projectId, slotIds),
    evaluatePlanGate(projectId, modules.approvals),
    loadSlotWorkStages(projectId, supabase),
    filledCounts(slotIds),
  ]);
  const skipped: SubmissionPreview["skipped"] = [];
  const fresh: SlotLite[] = [];
  const changedByPlan = new Map<string, { revision: number; slots: SlotLite[] }>();

  for (const slot of slots) {
    const label = labelOf(slot);
    const planState: SlotPlanState | "module_off" = planGate.required
      ? (planGate.slotStates[slot.id] ?? "none")
      : "module_off";
    const view = deriveSessionStage({
      completedAt: slot.completed_at,
      filledCount: filled.get(slot.id) ?? 0,
      requiredCount: slot.required_count,
      planState,
      workStage: work.bySlot.get(slot.id)?.workStage ?? null,
    });
    if (view.stage === "closed" || view.stage === "confirmed") {
      skipped.push({ slotId: slot.id, label, reason: "이미 확정·종료된 세션입니다." });
      continue;
    }
    if (view.stage === "in_approval") {
      skipped.push({ slotId: slot.id, label, reason: "이미 내부결재가 진행 중입니다." });
      continue;
    }
    if (view.stage === "engaging") {
      skipped.push({ slotId: slot.id, label, reason: "섭외진행 중입니다. 다시 결재를 받으려면 먼저 ‘보완으로 되돌리기’를 누르세요." });
      continue;
    }
    if (planState === "module_off") {
      skipped.push({ slotId: slot.id, label, reason: "전자결재 모듈이 꺼져 있어 내부결재가 없습니다. ‘섭외진행 시작’으로 바로 진행하세요." });
      continue;
    }
    if (planState === "approved") {
      skipped.push({ slotId: slot.id, label, reason: "승인된 계획과 달라진 내용이 없습니다. 후보를 바꾸지 않았다면 ‘섭외진행 시작’을 누르세요." });
      continue;
    }
    if (planState === "changed") {
      const view2 = planGate.required
        ? planGate.plans.find(
            (v) => v.state === "changed" && (v.coveredSlotIds === null || v.coveredSlotIds.includes(slot.id))
          )
        : undefined;
      if (!view2) {
        skipped.push({ slotId: slot.id, label, reason: "변경된 계획을 찾지 못했습니다 (시스템 결함). 새로고침해 주세요." });
        continue;
      }
      const entry = changedByPlan.get(view2.plan.id) ?? { revision: view2.plan.revision, slots: [] };
      entry.slots.push(slot);
      changedByPlan.set(view2.plan.id, entry);
      continue;
    }
    // none · rejected → 신규(재)상신
    fresh.push(slot);
  }

  const groups: SubmissionGroup[] = [];
  if (fresh.length > 0) {
    const snapshot = await buildPlanSnapshot(projectId, fresh.map((s) => s.id));
    groups.push({
      kind: "new",
      planId: null,
      planRevision: null,
      slotIds: fresh.map((s) => s.id),
      labels: fresh.map(labelOf),
      flow: await decidePlanFlow({ amount: snapshot.plannedAmount, requesterGrade }),
    });
  }
  for (const [planId, entry] of Array.from(changedByPlan.entries())) {
    // 변경 품의는 그 계획이 덮는 세션 전체로 올라간다 — 선택한 세션은 그 안의 바뀐 부분
    const covered = planGate.required
      ? (planGate.plans.find((v) => v.plan.id === planId)?.coveredSlotIds ?? entry.slots.map((s) => s.id))
      : entry.slots.map((s) => s.id);
    const snapshot = await buildPlanSnapshot(projectId, covered);
    groups.push({
      kind: "change",
      planId,
      planRevision: entry.revision,
      slotIds: covered,
      labels: entry.slots.map(labelOf),
      flow: await decidePlanFlow({ amount: snapshot.plannedAmount, requesterGrade }),
    });
  }
  return { ok: true, preview: { groups, skipped, approvalsEnabled: modules.approvals } };
}

const submitSchema = z.object({
  slotIds: idList,
  approverIds: z.array(z.string().uuid()).max(20),
  note: z.string().trim().max(2000, "상신 메모는 2,000자 이내로 적어 주세요.").optional(),
  /** 변경 품의 긴급 진행(전결) — 팀장 이상 */
  urgent: z.boolean().optional(),
});

export type SessionSubmitResult =
  | {
      ok: true;
      submitted: {
        kind: "new" | "change";
        approvalId: string | null;
        autoApproved: boolean;
        labels: string[];
      }[];
      skipped: { label: string; reason: string }[];
      failed: { kind: "new" | "change"; labels: string[]; error: string }[];
    }
  | { ok: false; error: string };

/**
 * 내부결재 상신 — 세션 단건·다중. 신규 묶음은 섭외계획 품의(본문 자동 작성), 변경 묶음은 그 계획의
 * 변경 품의로 각각 올린다. 올라간 세션의 클릭 단계(work_stage)는 비운다.
 */
export async function submitSessionsForApproval(
  projectId: string,
  input: z.infer<typeof submitSchema>
): Promise<SessionSubmitResult> {
  const parsed = submitSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "입력값을 확인하세요." };
  const gate = await requireProjectTeam(projectId, "exec:sessionStage");
  if (!gate.ok) return gate;
  const exec = await requireExecGrade("planSubmit");
  if (!exec.ok) return exec;

  const grouped = await groupForSubmission(projectId, parsed.data.slotIds, gradeFromUser(gate.actor.user));
  if (!grouped.ok) return grouped;
  const { groups, skipped } = grouped.preview;
  if (groups.length === 0) {
    return {
      ok: false,
      error: skipped[0]
        ? `상신할 수 있는 세션이 없습니다. ${skipped[0].label}: ${skipped[0].reason}`
        : "상신할 세션이 없습니다.",
    };
  }

  const supabase = createClient();
  const data = await loadAdjustTab(projectId);
  const memo = parsed.data.note?.trim() ?? "";
  const submitted: Extract<SessionSubmitResult, { ok: true }>["submitted"] = [];
  const failed: Extract<SessionSubmitResult, { ok: true }>["failed"] = [];

  for (const g of groups) {
    if (g.kind === "new") {
      const doc = composePlanDoc(data, g.slotIds);
      const note = memo ? `${memo}\n\n${doc.note}` : doc.note;
      const result = await submitEngagementPlan(projectId, parsed.data.approverIds, g.slotIds, note);
      if (!result.ok) {
        failed.push({ kind: "new", labels: g.labels, error: result.error });
        continue;
      }
      if (result.approvalId) {
        // 발주처 회신 원문도 품의서 첨부로 (기존 10번 — kind=client_review_response)
        const clientReplies = await collectClientRepliesForSlots(projectId, g.slotIds);
        const rows = [
          ...doc.attachments.map((a) => ({
            kind: a.kind,
            ref_id: a.refId,
            title: a.title,
            body_text: a.bodyText,
          })),
          ...clientReplies.map((r) => ({
            kind: "client_review_response",
            ref_id: r.refId,
            title: r.title,
            body_text: r.bodyText,
          })),
        ];
        if (rows.length > 0) {
          await supabase.from("approval_attachments").insert(
            rows.map((a) => ({
              tenant_id: gate.actor.tenantId,
              approval_id: result.approvalId as string,
              kind: a.kind,
              ref_id: a.ref_id,
              title: a.title.slice(0, 200),
              body_text: a.body_text,
              created_by: gate.actor.userId,
            }))
          );
        }
      }
      submitted.push({ kind: "new", approvalId: result.approvalId, autoApproved: result.autoApproved, labels: g.labels });
      await afterSubmit(projectId, g.slotIds, gate.actor.tenantId, gate.actor.userId, result.autoApproved, "신규 품의 상신");
    } else {
      const reason =
        memo ||
        `보완 상신 — ${g.labels.join(", ")} 세션의 후보·조건 변경`;
      const result = await submitEngagementPlanChange(
        projectId,
        reason,
        parsed.data.approverIds,
        g.slotIds,
        g.planId,
        { urgent: parsed.data.urgent === true }
      );
      if (!result.ok) {
        failed.push({ kind: "change", labels: g.labels, error: result.error });
        continue;
      }
      const auto = result.flow === "post_report";
      submitted.push({ kind: "change", approvalId: result.approvalId ?? null, autoApproved: auto, labels: g.labels });
      await afterSubmit(
        projectId,
        g.slotIds,
        gate.actor.tenantId,
        gate.actor.userId,
        auto,
        parsed.data.urgent ? "변경 품의 긴급 진행(전결)" : `변경 품의 상신 (R${g.planRevision ?? "?"} 기준)`
      );
    }
  }

  if (submitted.length === 0) {
    return { ok: false, error: failed[0]?.error ?? "상신에 실패했습니다 (시스템 결함). 다시 시도해 주세요." };
  }
  revalidate();
  revalidatePath("/[tenantSlug]/approvals", "page");
  return { ok: true, submitted, skipped: skipped.map((s) => ({ label: s.label, reason: s.reason })), failed };
}

async function afterSubmit(
  projectId: string,
  slotIds: string[],
  tenantId: string,
  userId: string,
  autoApproved: boolean,
  note: string
) {
  const supabase = createClient();
  const { error } = await supabase
    .from("engagement_slots")
    .update({ work_stage: null, work_stage_note: null, work_stage_at: new Date().toISOString(), work_stage_by: userId })
    .in("id", slotIds)
    .eq("project_id", projectId);
  if (error && !isMissingColumnError(error)) {
    console.warn("[session-stage] work_stage clear after submit failed:", error.message);
  }
  for (const slotId of slotIds) {
    await logSlotStageEvent(supabase, {
      tenantId,
      projectId,
      slotId,
      stage: autoApproved ? "approved" : "in_approval",
      source: "user",
      note: autoApproved ? `${note} — 사후보고로 즉시 확정` : note,
      actorUserId: userId,
    });
  }
}
