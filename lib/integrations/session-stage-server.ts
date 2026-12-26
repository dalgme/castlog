import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMissingColumnError, isMissingTableError } from "@/lib/supabase/errors";
import type { Database } from "@/lib/supabase/database.types";
import { isWorkStage, type SessionStage, type WorkStage } from "./session-stage";

/**
 * 세션 단계의 서버 조각 (기획 2026-12-26) — work_stage 읽기·단계 이력 기록.
 * 컬럼·표가 없는 DB(마이그레이션 전, §14-10)에서도 화면이 죽지 않게 폴백한다.
 */

export type SlotWorkStageRow = {
  workStage: WorkStage;
  note: string | null;
  at: string | null;
  byUserId: string | null;
};

export type SlotWorkStages = {
  /** work_stage 컬럼이 있는가 — 없으면 단계 클릭 요건을 적용하지 않는다 */
  known: boolean;
  bySlot: Map<string, SlotWorkStageRow>;
};

type AnyClient = SupabaseClient<Database>;

/** 프로젝트 세션들의 work_stage. RLS를 지나는 세션 클라이언트로 읽는다 */
export async function loadSlotWorkStages(
  projectId: string,
  client: AnyClient = createClient()
): Promise<SlotWorkStages> {
  const { data, error } = await client
    .from("engagement_slots")
    .select("id, work_stage, work_stage_note, work_stage_at, work_stage_by")
    .eq("project_id", projectId);
  if (error) {
    if (isMissingColumnError(error)) return { known: false, bySlot: new Map() };
    return { known: true, bySlot: new Map() };
  }
  const bySlot = new Map<string, SlotWorkStageRow>();
  for (const row of data ?? []) {
    bySlot.set(row.id, {
      workStage: isWorkStage(row.work_stage) ? row.work_stage : null,
      note: row.work_stage_note ?? null,
      at: row.work_stage_at ?? null,
      byUserId: row.work_stage_by ?? null,
    });
  }
  return { known: true, bySlot };
}

/** 세션 하나의 work_stage — 게이트용. 컬럼이 없으면 known=false */
export async function loadSlotWorkStage(
  slotId: string,
  client: AnyClient = createClient()
): Promise<{ known: boolean; workStage: WorkStage }> {
  const { data, error } = await client
    .from("engagement_slots")
    .select("work_stage")
    .eq("id", slotId)
    .maybeSingle();
  if (error) {
    if (isMissingColumnError(error)) return { known: false, workStage: null };
    return { known: true, workStage: null };
  }
  return { known: true, workStage: isWorkStage(data?.work_stage) ? data.work_stage : null };
}

export type StageEventInput = {
  tenantId: string;
  projectId: string;
  slotId: string;
  stage: SessionStage;
  prevStage?: SessionStage | null;
  source: "user" | "approval" | "client" | "system";
  note?: string | null;
  actorUserId?: string | null;
};

/** 단계 이력 한 건 — 표가 없으면 조용히 넘어간다(이력은 보조 기록) */
export async function logSlotStageEvent(
  client: AnyClient,
  input: StageEventInput
): Promise<void> {
  const { error } = await client.from("engagement_slot_stage_events").insert({
    tenant_id: input.tenantId,
    project_id: input.projectId,
    slot_id: input.slotId,
    stage: input.stage,
    prev_stage: input.prevStage ?? null,
    source: input.source,
    note: input.note ?? null,
    actor_user_id: input.actorUserId ?? null,
  });
  if (error && !isMissingTableError(error)) {
    console.warn("[session-stage] stage event insert failed:", error.message);
  }
}

export type SlotStageEventRow = {
  id: string;
  slotId: string;
  stage: SessionStage;
  prevStage: string | null;
  source: "user" | "approval" | "client" | "system";
  note: string | null;
  actorUserId: string | null;
  createdAt: string;
};

/** 프로젝트의 단계 이력 전체 (최신 먼저). 표가 없으면 빈 배열 */
export async function loadSlotStageEvents(
  projectId: string,
  client: AnyClient = createClient()
): Promise<SlotStageEventRow[]> {
  const { data, error } = await client
    .from("engagement_slot_stage_events")
    .select("id, slot_id, stage, prev_stage, source, note, actor_user_id, created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error || !data) return [];
  return data.map((r) => ({
    id: r.id,
    slotId: r.slot_id,
    stage: r.stage as SessionStage,
    prevStage: r.prev_stage,
    source: (["user", "approval", "client", "system"].includes(r.source)
      ? r.source
      : "system") as SlotStageEventRow["source"],
    note: r.note,
    actorUserId: r.actor_user_id,
    createdAt: r.created_at,
  }));
}

/**
 * 결재 종결 뒤 계획에 담긴 세션의 work_stage를 비운다 (§2-2 — '결재 완료'에서 담당자가 다시
 * 섭외진행·발주처 검토를 고른다). 이력에 approval 출처로 남긴다. service_role — 결재자는
 * 그 프로젝트 팀이 아닐 수 있다.
 */
export async function resetWorkStageAfterApproval(input: {
  planId: string;
  tenantId: string;
  projectId: string;
  outcome: "approved" | "rejected";
  note?: string | null;
}): Promise<void> {
  const admin = createAdminClient();
  const { data: lines } = await admin
    .from("engagement_plan_lines")
    .select("slot_id")
    .eq("plan_id", input.planId);
  const slotIds = Array.from(
    new Set((lines ?? []).map((l) => l.slot_id).filter((id): id is string => id !== null))
  );
  if (slotIds.length === 0) return;
  const { error } = await admin
    .from("engagement_slots")
    .update({
      work_stage: null,
      work_stage_note: null,
      work_stage_at: new Date().toISOString(),
      work_stage_by: null,
    })
    .in("id", slotIds);
  if (error) {
    if (!isMissingColumnError(error)) {
      console.warn("[session-stage] work_stage reset failed:", error.message);
    }
    return;
  }
  for (const slotId of slotIds) {
    await logSlotStageEvent(admin, {
      tenantId: input.tenantId,
      projectId: input.projectId,
      slotId,
      stage: input.outcome === "approved" ? "approved" : "revising",
      prevStage: "in_approval",
      source: "approval",
      note:
        input.outcome === "approved"
          ? "내부결재 승인"
          : `내부결재 반려${input.note ? ` — ${input.note}` : ""}`,
    });
  }
}
