-- 전문가 서류 PDF 자동 변환 (기획 지시 2026-12-30 — docs/decisions/expert-document-replace-and-pdf.md)
--
-- hwp/hwpx/doc/docx/ppt/pptx로 올라온 이력서·프로필 등을 PDF로 바꿔 미리보기가 열리게 한다.
-- 변환은 별도 변환 서비스(services/doc-converter)가 하고, 앱은 상태만 기록한다.
--  * 원본 행: conversion_status 로 진행 상태를 남기고, 변환이 끝나면 status='replaced' 로 내려간다
--    (파기하지 않는다 — §14-4. 원본은 '원본' 링크로 계속 열 수 있다).
--  * 변환된 PDF 행: converted_from_document_id 가 원본을 가리키고 status='active' 로 올라온다.
--  * 변환 서비스가 설정되지 않은 환경에서는 'pending' 으로 남아 있다가 설정되면 크론이 처리한다 (§15 보류 방식).
-- 추가 전용·멱등 (§14-10 "SQL 먼저").

alter table public.expert_documents
  add column if not exists converted_from_document_id uuid
    references public.expert_documents(id) on delete set null;
alter table public.expert_documents
  add column if not exists conversion_status text not null default 'none';
alter table public.expert_documents
  add column if not exists conversion_error text;
alter table public.expert_documents
  add column if not exists conversion_attempts integer not null default 0;
alter table public.expert_documents
  add column if not exists conversion_requested_at timestamptz;

alter table public.expert_documents
  drop constraint if exists expert_documents_conversion_status_check;
alter table public.expert_documents
  add constraint expert_documents_conversion_status_check check (conversion_status in (
    'none',        -- 변환 대상 아님 (PDF·이미지 등)
    'pending',     -- 변환 대기 (서비스 미설정이면 설정될 때까지 대기)
    'processing',  -- 변환 서비스 호출 중
    'done',        -- 변환 완료 — 이 행은 replaced, PDF 행이 active
    'failed'       -- 실패 (conversion_error 참조, 3회까지 재시도 후 수동 PDF 교체 안내)
  ));

-- 크론이 대기 건을 집는 인덱스 (대기·실패만)
create index if not exists expert_documents_conversion_pending_idx
  on public.expert_documents (conversion_requested_at)
  where conversion_status in ('pending', 'failed');

comment on column public.expert_documents.converted_from_document_id is
  '이 PDF가 자동 변환으로 만들어졌을 때의 원본 서류 id (2026-12-30)';
comment on column public.expert_documents.conversion_status is
  'PDF 자동 변환 상태: none/pending/processing/done/failed (2026-12-30)';

-- 이력 action 에 'converted' 추가 (PDF 행 생성 시 기록)
alter table public.expert_document_history
  drop constraint if exists expert_document_history_action_check;
alter table public.expert_document_history
  add constraint expert_document_history_action_check check (action in (
    'created', 'updated', 'replaced', 'destroyed', 'converted'
  ));
