-- 수락서 공개 링크(/c) — 전문가 포털을 거치지 않고 수락서를 확인·서명한다 (기획 지시 2026-12-26).
-- 추가 전용·멱등 (CLAUDE.md §14-10 "SQL 먼저").
--  * letter_token_hash: 송부할 때마다 새로 발급(원문은 링크로만 전달, 해시만 저장). 서명이 끝나면 비워 링크를 닫는다.
--  * letter_opened_at: 전문가가 처음 연 시각.
--  * signer_name: 공개 링크에서 서명한 사람이 적은 이름(선택).

alter table public.engagement_acceptances
  add column if not exists letter_token_hash text,
  add column if not exists letter_token_issued_at timestamptz,
  add column if not exists letter_opened_at timestamptz,
  add column if not exists signer_name text;

create unique index if not exists engagement_acceptances_letter_token_idx
  on public.engagement_acceptances (letter_token_hash)
  where letter_token_hash is not null;

comment on column public.engagement_acceptances.letter_token_hash is
  '수락서 공개 링크(/c) 토큰 해시 — 송부 시 발급, 서명 완료 시 폐기 (기획 2026-12-26: 전문가 포털 미사용)';
