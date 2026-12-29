-- 기업별 전문가 코드넘버 + 프로필 서류 유형 (기획 지시 2026-12-30 — 파일 일괄 등록 코드넘버 매칭)
--
-- 1) expert_tenant_profiles.internal_code — 기업이 자체 관리하는 전문가 코드(예: L001).
--    테넌트 격리 표(전문가 본인 비노출)에 두어 회사마다 다른 번호 체계를 그대로 쓴다.
--    파일 일괄 등록이 파일명 속 코드로 전문가를 찾는 첫 번째 기준이 된다.
-- 2) expert_documents.document_type에 'profile'(프로필) 추가 — 이력서와 별도 파일로 보관해 온
--    기업(렛츠)의 프로필 파일을 넣을 자리. 열람 규칙은 이력서와 같다(섭외 목적, 자사 임직원 누구나).
-- 추가 전용·멱등 (§14-10 "SQL 먼저").

alter table public.expert_tenant_profiles
  add column if not exists internal_code text;

-- 회사 안에서 코드는 유일 (대소문자 무시). 비어 있는 행은 제외.
create unique index if not exists expert_tenant_profiles_code_uidx
  on public.expert_tenant_profiles (tenant_id, upper(internal_code))
  where internal_code is not null;

comment on column public.expert_tenant_profiles.internal_code is
  '기업 자체 전문가 코드넘버(예: L001) — 테넌트 격리, 파일 일괄 등록의 파일명 매칭 1순위 (2026-12-30)';

-- ---- 서류 유형 'profile' ----------------------------------------------------------------
alter table public.expert_documents
  drop constraint if exists expert_documents_document_type_check;
alter table public.expert_documents
  add constraint expert_documents_document_type_check check (document_type in (
    'resume', 'bank_account_copy', 'id_card_copy', 'business_card',
    'business_registration', 'signature', 'seal', 'attachment', 'certificate', 'combined',
    'profile'
  ));

alter table public.expert_document_grants
  drop constraint if exists expert_document_grants_document_type_check;
alter table public.expert_document_grants
  add constraint expert_document_grants_document_type_check check (document_type in (
    'resume', 'bank_account_copy', 'id_card_copy', 'business_card',
    'business_registration', 'signature', 'seal', 'attachment', 'certificate', 'combined',
    'profile'
  ));

-- 열람 정책: 프로필 파일은 이력서와 같은 기준(섭외 목적, 자사 임직원 누구나 — §4 개정 2026-11-07)
drop policy if exists expert_documents_select on public.expert_documents;
create policy expert_documents_select on public.expert_documents
  for select using (
    app.is_expert_self(expert_id)
    or app.tenant_can_view_document(expert_id, document_type)
    or (uploaded_by_tenant_id is not null
        and uploaded_by_tenant_id = app.tenant_id()
        and exists (
          select 1 from public.expert_tenant_links l
          where l.expert_id = expert_documents.expert_id
            and l.tenant_id = app.tenant_id()
            and l.status = 'active'
        ))
    or (document_type in ('resume', 'profile')
        and status = 'active'
        and app.tenant_id() is not null
        and app.user_role() <> 'expert')
  );

comment on policy expert_documents_select on public.expert_documents is
  '전문가 본인 / 허용(grants) 기업 / 자사 업로드 파일 / 이력서·프로필은 자사 임직원 누구나(섭외 목적, 2026-11-07 · 2026-12-30)';
