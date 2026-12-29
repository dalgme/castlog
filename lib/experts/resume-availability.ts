import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";

/**
 * 이력서·프로필 버튼 노출 판정 (기획 지시 2026-12-29 · 개정 2026-12-30).
 *
 *  - doc        = 활성 이력서 **파일**(expert_documents.resume)이 있다 → '이력서' 버튼이 파일을 연다
 *  - text       = 프로필 이력(experts.bio)이 있다 → 파일이 없으면 '이력서' 버튼이 이 텍스트를 보여 주고,
 *                 파일도 있으면 별도 '프로필' 버튼으로 보인다
 *  - profileDoc = 활성 **프로필 파일**(expert_documents.profile)이 있다 → '프로필' 버튼이 그 파일을 연다
 *                 (이력서와 프로필을 별도 파일로 보관해 온 기업 — 2026-12-30)
 *  - 셋 다 없으면 '이력서'·'프로필' 버튼을 노출하지 않는다 (§14-7 — 눌러도 "없습니다"만 뜨는 버튼 금지)
 *
 * 보유자료 일괄등록 전문가(렛츠 577명)는 이력이 파일이 아니라 bio 텍스트로 들어왔다 —
 * 그 이력을 캐스트로그 안에서 바로 읽을 수 있어야 한다 (docs/decisions/lets-expert-pool-import.md).
 *
 * 서버·클라이언트 공용 타입 + 서버에서 쓰는 조회 함수. 조회는 호출자가 준 클라이언트로 한다
 * (목록 화면은 admin — 전 테넌트 공개 풀이라 RLS 밖, 존재 여부만 읽고 내용은 읽지 않는다).
 */
export type ResumeAvailability = {
  /** 활성 이력서 파일 있음 */
  doc: boolean;
  /** 프로필 이력(텍스트) 있음 */
  text: boolean;
  /** 활성 프로필 파일 있음 (없는 호출자는 생략 — false로 본다) */
  profileDoc?: boolean;
};

export const NO_RESUME: ResumeAvailability = { doc: false, text: false, profileDoc: false };

/** .in() 한 번에 싣는 id 수 — URL 한도 안에서 (uuid 36자 × 150 ≈ 5.5KB) */
const CHUNK = 150;

export async function loadResumeAvailability(
  db: SupabaseClient<Database>,
  expertIds: string[]
): Promise<Map<string, ResumeAvailability>> {
  const map = new Map<string, ResumeAvailability>();
  const ids = Array.from(new Set(expertIds.filter((id): id is string => Boolean(id))));
  if (ids.length === 0) return map;
  for (const id of ids) map.set(id, { doc: false, text: false, profileDoc: false });

  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += CHUNK) chunks.push(ids.slice(i, i + CHUNK));

  await Promise.all(
    chunks.map(async (chunk) => {
      const [docs, bios] = await Promise.all([
        db
          .from("expert_documents")
          .select("expert_id, document_type")
          .in("document_type", ["resume", "profile"])
          .eq("status", "active")
          .in("expert_id", chunk),
        // 내용은 읽지 않는다 — 비어 있지 않은 bio가 있는 id만
        db.from("experts").select("id").in("id", chunk).not("bio", "is", null).neq("bio", ""),
      ]);
      for (const d of docs.data ?? []) {
        const a = map.get(d.expert_id);
        if (!a) continue;
        if (d.document_type === "resume") a.doc = true;
        else if (d.document_type === "profile") a.profileDoc = true;
      }
      for (const e of bios.data ?? []) {
        const a = map.get(e.id);
        if (a) a.text = true;
      }
    })
  );
  return map;
}
