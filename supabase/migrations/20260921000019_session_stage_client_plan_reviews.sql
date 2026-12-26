-- 섭외 탭 통합 (기획 승인 2026-12-26 — docs/decisions/engagement-tabs-consolidation.md §5)
--
-- 1) engagement_slots.work_stage — 담당자가 세션 카드에서 "클릭한 단계"(섭외진행·보완·발주처 검토).
--    결재·회신 같은 사실은 기존 표에서 읽고, 사람의 선택만 여기 둔다. 결재 승인 훅이 null로 되돌린다.
-- 2) engagement_slot_stage_events — 세션별 단계 이력 (INSERT 전용).
-- 3) project_client_contacts — 프로젝트 발주처 담당자(검토 메일 수신자, BO-2에서 화면 제공).
-- 4) client_plan_reviews · _sessions · _candidates · _replies — 발주처 검토 메일·회신 (BO-2).
--    토큰 링크는 비밀번호·유효기간이 없고(§8-4) 회신은 여러 번 누적된다.
-- 멱등·추가 전용. 코드는 컬럼·표 부재를 폴백한다 (§14-10).

-- ---- 1) 세션 작업 단계 -------------------------------------------------------------
alter table public.engagement_slots
  add column if not exists work_stage text,
  add column if not exists work_stage_note text,
  add column if not exists work_stage_at timestamptz,
  add column if not exists work_stage_by uuid references public.users (id) on delete set null;

alter table public.engagement_slots
  drop constraint if exists engagement_slots_work_stage_check;
alter table public.engagement_slots
  add constraint engagement_slots_work_stage_check
  check (work_stage is null or work_stage in ('engaging', 'revising', 'client_review'));

comment on column public.engagement_slots.work_stage is
  '담당자가 고른 세션 단계 — engaging(섭외진행) / revising(보완) / client_review(발주처 검토). null = 선택 없음 (기획 2026-12-26)';

-- ---- 2) 세션 단계 이력 -------------------------------------------------------------
create table if not exists public.engagement_slot_stage_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  slot_id uuid not null references public.engagement_slots (id) on delete cascade,
  -- draft / in_approval / revising / approved / client_review / engaging / confirmed / closed
  stage text not null check (length(stage) between 1 and 40),
  prev_stage text,
  source text not null check (source in ('user', 'approval', 'client', 'system')),
  note text,
  actor_user_id uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists engagement_slot_stage_events_slot_idx
  on public.engagement_slot_stage_events (slot_id, created_at);
create index if not exists engagement_slot_stage_events_project_idx
  on public.engagement_slot_stage_events (project_id, created_at);

alter table public.engagement_slot_stage_events enable row level security;

drop policy if exists engagement_slot_stage_events_select on public.engagement_slot_stage_events;
create policy engagement_slot_stage_events_select on public.engagement_slot_stage_events
  for select using (tenant_id = app.tenant_id() and app.user_role() <> 'expert');
drop policy if exists engagement_slot_stage_events_insert on public.engagement_slot_stage_events;
create policy engagement_slot_stage_events_insert on public.engagement_slot_stage_events
  for insert with check (tenant_id = app.tenant_id() and app.user_role() <> 'expert');

comment on table public.engagement_slot_stage_events is
  '세션별 섭외 단계 이력 — 상신·승인·반려·보완·섭외진행·발주처 검토·회신 (기획 2026-12-26)';

-- ---- 3) 발주처 담당자 -------------------------------------------------------------
create table if not exists public.project_client_contacts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null check (length(name) between 1 and 100),
  email text not null check (length(email) between 3 and 254),
  phone text,
  org text,
  is_active boolean not null default true,
  created_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists project_client_contacts_project_idx
  on public.project_client_contacts (project_id, created_at);

alter table public.project_client_contacts enable row level security;

drop policy if exists project_client_contacts_select on public.project_client_contacts;
create policy project_client_contacts_select on public.project_client_contacts
  for select using (tenant_id = app.tenant_id() and app.user_role() <> 'expert');
drop policy if exists project_client_contacts_write on public.project_client_contacts;
create policy project_client_contacts_write on public.project_client_contacts
  for all using (tenant_id = app.tenant_id() and app.user_role() <> 'expert')
  with check (tenant_id = app.tenant_id() and app.user_role() <> 'expert');

comment on table public.project_client_contacts is
  '프로젝트 발주처 담당자 — 섭외계획 검토 메일 수신자 (기획 2026-12-26)';

-- ---- 4) 발주처 검토 메일 · 회신 ----------------------------------------------------------
create table if not exists public.client_plan_reviews (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  -- 프로젝트 단위 회차 — 2회차부터 "n차 보완 검토" (§8-2)
  round integer not null default 1 check (round >= 1),
  token_hash text not null unique,
  subject text not null,
  recipient_name text,
  recipient_email text not null,
  -- link(버튼) / pdf(첨부) / both
  send_method text not null default 'link' check (send_method in ('link', 'pdf', 'both')),
  greeting text,
  sent_by uuid references public.users (id) on delete set null,
  sent_at timestamptz not null default now(),
  opened_at timestamptz,
  last_replied_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists client_plan_reviews_project_idx
  on public.client_plan_reviews (project_id, round, sent_at);

create table if not exists public.client_plan_review_sessions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  review_id uuid not null references public.client_plan_reviews (id) on delete cascade,
  slot_id uuid references public.engagement_slots (id) on delete set null,
  slot_label text not null,
  schedule_text text,
  location_name text,
  role_text text,
  required_count integer not null default 1,
  staff_memo text,
  sort_order integer not null default 0
);

create index if not exists client_plan_review_sessions_review_idx
  on public.client_plan_review_sessions (review_id, sort_order);

create table if not exists public.client_plan_review_candidates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  review_id uuid not null references public.client_plan_reviews (id) on delete cascade,
  review_session_id uuid not null references public.client_plan_review_sessions (id) on delete cascade,
  position_id uuid,
  expert_id uuid,
  rank integer not null default 1,
  is_target boolean not null default true,
  name text not null,
  affiliation text
);

create index if not exists client_plan_review_candidates_session_idx
  on public.client_plan_review_candidates (review_session_id, rank);

create table if not exists public.client_plan_review_replies (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  review_id uuid not null references public.client_plan_reviews (id) on delete cascade,
  -- null = 전체 요청사항
  slot_id uuid references public.engagement_slots (id) on delete set null,
  review_session_id uuid references public.client_plan_review_sessions (id) on delete set null,
  body text not null check (length(body) between 1 and 4000),
  respondent_name text,
  -- client(회신 페이지) / manual(담당자 수기 입력 — PDF만 보낸 경우)
  source text not null default 'client' check (source in ('client', 'manual')),
  created_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists client_plan_review_replies_review_idx
  on public.client_plan_review_replies (review_id, created_at);

alter table public.client_plan_reviews enable row level security;
alter table public.client_plan_review_sessions enable row level security;
alter table public.client_plan_review_candidates enable row level security;
alter table public.client_plan_review_replies enable row level security;

-- 자사 임직원 열람·기록. 공개 회신 페이지(/l)는 service_role로 토큰 해시를 대조해 읽고 쓴다.
drop policy if exists client_plan_reviews_select on public.client_plan_reviews;
create policy client_plan_reviews_select on public.client_plan_reviews
  for select using (tenant_id = app.tenant_id() and app.user_role() <> 'expert');
drop policy if exists client_plan_reviews_write on public.client_plan_reviews;
create policy client_plan_reviews_write on public.client_plan_reviews
  for all using (tenant_id = app.tenant_id() and app.user_role() <> 'expert')
  with check (tenant_id = app.tenant_id() and app.user_role() <> 'expert');

drop policy if exists client_plan_review_sessions_select on public.client_plan_review_sessions;
create policy client_plan_review_sessions_select on public.client_plan_review_sessions
  for select using (tenant_id = app.tenant_id() and app.user_role() <> 'expert');
drop policy if exists client_plan_review_sessions_write on public.client_plan_review_sessions;
create policy client_plan_review_sessions_write on public.client_plan_review_sessions
  for all using (tenant_id = app.tenant_id() and app.user_role() <> 'expert')
  with check (tenant_id = app.tenant_id() and app.user_role() <> 'expert');

drop policy if exists client_plan_review_candidates_select on public.client_plan_review_candidates;
create policy client_plan_review_candidates_select on public.client_plan_review_candidates
  for select using (tenant_id = app.tenant_id() and app.user_role() <> 'expert');
drop policy if exists client_plan_review_candidates_write on public.client_plan_review_candidates;
create policy client_plan_review_candidates_write on public.client_plan_review_candidates
  for all using (tenant_id = app.tenant_id() and app.user_role() <> 'expert')
  with check (tenant_id = app.tenant_id() and app.user_role() <> 'expert');

drop policy if exists client_plan_review_replies_select on public.client_plan_review_replies;
create policy client_plan_review_replies_select on public.client_plan_review_replies
  for select using (tenant_id = app.tenant_id() and app.user_role() <> 'expert');
drop policy if exists client_plan_review_replies_write on public.client_plan_review_replies;
create policy client_plan_review_replies_write on public.client_plan_review_replies
  for all using (tenant_id = app.tenant_id() and app.user_role() <> 'expert')
  with check (tenant_id = app.tenant_id() and app.user_role() <> 'expert');

comment on table public.client_plan_reviews is
  '발주처 섭외계획 검토 메일 1건 — 토큰 링크(비밀번호·유효기간 없음) + 회차 (기획 2026-12-26)';
comment on table public.client_plan_review_replies is
  '발주처 회신(세션별·전체) 누적 — 회신 페이지 또는 담당자 수기 입력';
