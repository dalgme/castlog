-- AI 이력 요약 — 이력서 파일이 없으면 프로필 이력(experts.bio)으로 요약한다 (2026-12-29).
--
-- 배경: 보유자료 일괄등록으로 들어온 전문가(렛츠 577명 등)는 이력이 파일이 아니라
-- 프로필 텍스트(bio)로 있다. 종전 표는 이력서 문서 1건당 1요약(document_id not null)이라
-- 이들은 "등록된 이력서가 없어 요약할 수 없습니다"만 보였다.
--
-- 변경(expand, §14-10 — 코드는 컬럼 부재를 폴백한다):
--  1) document_id null 허용 — null이면 '프로필 이력 요약'
--  2) source_hash — 요약 당시 원문(프로필 이력)의 SHA-256. 이력이 바뀌면 다시 만든다
--  3) 프로필 요약은 전문가당 1건 (부분 유니크 인덱스)
-- 멱등.

alter table public.expert_resume_summaries
  alter column document_id drop not null;

alter table public.expert_resume_summaries
  add column if not exists source_hash text;

create unique index if not exists expert_resume_summaries_profile_uidx
  on public.expert_resume_summaries (expert_id)
  where document_id is null;

comment on column public.expert_resume_summaries.document_id is
  '요약한 이력서 문서. null이면 프로필 이력(experts.bio) 텍스트를 요약한 것 (2026-12-29)';
comment on column public.expert_resume_summaries.source_hash is
  '요약 당시 원문의 SHA-256 — 프로필 이력 요약의 재생성 판정에 쓴다';
comment on table public.expert_resume_summaries is
  'AI 이력 요약 — 이력서 문서 1건당 1요약 + 프로필 이력(텍스트) 전문가당 1요약, 서버 전용 생성. 설명용이며 섭외 결정·비용 판정에 쓰지 않는다 (§14-1, 기획 2026-11-07 · 개정 2026-12-29)';
