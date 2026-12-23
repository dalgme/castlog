-- 접근 정책: 테넌트와 무관한 서버 운영 기록이라 tenant_id 가 없다. RLS 활성 + 정책 없음 = service_role 전용.
-- 추가 전용·멱등.
-- 서버 로그 자체 보관 (2026-12-23) — Vercel 로그 보관(Observability Plus)을 끄기 위해 앱이 자기 DB에 로그를 남긴다.
--  origin: vercel_history = 끄기 전에 옮긴 지난 Vercel 로그 / app = 앱 서버의 console.error·warn 자동 기록 / vercel_daily = 매일 옮기는 Vercel 로그
--  서버(service_role) 전용: RLS 활성 + 정책 없음 + anon/authenticated 권한 회수. modu error_reports(0085)와 같은 원칙.
create table if not exists public.runtime_logs (
  id text primary key,
  logged_at timestamptz not null default now(),
  level text not null default 'info',
  source text,
  method text,
  path text,
  message text not null,
  request_id text,
  deployment_id text,
  domain text,
  region text,
  branch text,
  environment text,
  status_code int,
  origin text not null default 'app' check (origin in ('vercel_history', 'app', 'vercel_daily')),
  created_at timestamptz not null default now()
);

comment on table public.runtime_logs is
  '서버 로그 자체 보관. 서버 전용(RLS 활성, 정책 없음). origin: vercel_history / app / vercel_daily';

create index if not exists runtime_logs_logged_at_idx on public.runtime_logs (logged_at desc);
create index if not exists runtime_logs_level_logged_at_idx on public.runtime_logs (level, logged_at desc);

alter table public.runtime_logs enable row level security;
revoke all on table public.runtime_logs from public, anon, authenticated;
grant select, insert, update, delete on table public.runtime_logs to service_role;
