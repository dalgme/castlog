-- 접근 정책: 로그인 전에는 테넌트를 알 수 없어 tenant_id 가 없다. RLS 활성 + 정책 없음 = service_role 전용.
-- 추가 전용·멱등.
-- 로그인 시도 기록 (modu login_attempts 0086 과 같은 구조)
--  원문 이메일·휴대폰·IP 는 저장하지 않는다. identifier_hash / ip_hash = sha256 앞 32자 / 16자.
create table if not exists public.login_attempts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  identifier_hash text,
  user_id uuid,
  ip_hash text,
  method text,
  success boolean not null default false,
  reason text,
  user_agent text
);
comment on table public.login_attempts is
  '로그인 시도 기록. 서버 전용(RLS 활성, 정책 없음). identifier_hash·ip_hash 는 sha256, 원문 미저장';
create index if not exists login_attempts_created_at_idx on public.login_attempts (created_at desc);
create index if not exists login_attempts_identifier_idx on public.login_attempts (identifier_hash, created_at desc);
alter table public.login_attempts enable row level security;
revoke all on table public.login_attempts from public, anon, authenticated;
grant select, insert, update, delete on table public.login_attempts to service_role;
