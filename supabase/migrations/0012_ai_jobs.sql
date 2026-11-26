-- 0012: AI infrastructure + background jobs (SPEC-03 §16, §24)
-- Schema only — AI processing stays disabled (AI_ENABLED=false). No
-- provider credentials are ever stored here; only metadata and pointers
-- to env-managed secrets.

create type public.ai_operation as enum (
  'research_summary', 'claim_extraction', 'content_draft', 'content_review',
  'comparison_analysis', 'translation', 'other'
);
create type public.ai_request_status as enum ('pending', 'succeeded', 'failed', 'blocked_budget');
create type public.job_status as enum ('queued', 'leased', 'running', 'succeeded', 'failed', 'dead');
create type public.job_priority as enum ('low', 'normal', 'high', 'critical');

create table public.ai_providers (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,                   -- 'gemini', 'openai', ...
  name text not null,
  is_enabled boolean not null default false,  -- stays false until approved
  credential_env_var text,                    -- NAME of env var, never the secret
  base_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ai_models (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.ai_providers (id) on delete cascade,
  model_key text not null,                    -- provider-side model id
  display_name text,
  context_window int,
  is_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  unique (provider_id, model_key)
);

create table public.ai_budget_limits (
  id uuid primary key default gen_random_uuid(),
  scope text not null,                        -- 'global', 'provider:<key>', 'operation:<op>'
  period text not null,                       -- 'daily', 'monthly'
  max_cost_minor bigint not null check (max_cost_minor >= 0),
  currency char(3) not null default 'USD',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (scope, period)
);

create table public.ai_usage_events (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid references public.ai_providers (id) on delete set null,
  model_id uuid references public.ai_models (id) on delete set null,
  operation public.ai_operation not null,
  job_id uuid,                                -- FK added after background_jobs
  request_status public.ai_request_status not null,
  input_tokens int check (input_tokens is null or input_tokens >= 0),
  output_tokens int check (output_tokens is null or output_tokens >= 0),
  estimated_cost_minor bigint check (estimated_cost_minor is null or estimated_cost_minor >= 0),
  actual_cost_minor bigint check (actual_cost_minor is null or actual_cost_minor >= 0),
  currency char(3),
  error_class text,
  created_at timestamptz not null default now()
);

create index ai_usage_events_created_idx on public.ai_usage_events (created_at desc);
create index ai_usage_events_provider_idx on public.ai_usage_events (provider_id, created_at desc);

create table public.ai_prompt_versions (
  id uuid primary key default gen_random_uuid(),
  prompt_key text not null,                   -- e.g. 'claim-extraction-v1'
  version int not null,
  template text not null,
  variables jsonb,
  status text not null default 'draft' check (status in ('draft', 'active', 'retired')),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (prompt_key, version)
);

-- ============ Background jobs ============
create table public.background_jobs (
  id uuid primary key default gen_random_uuid(),
  queue text not null default 'default',
  job_type text not null,                     -- 'research.run', 'offer.refresh', ...
  payload jsonb not null default '{}'::jsonb,
  status public.job_status not null default 'queued',
  priority public.job_priority not null default 'normal',
  run_at timestamptz not null default now(),
  leased_by text,                             -- worker identifier
  lease_expires_at timestamptz,
  attempts int not null default 0,
  max_attempts int not null default 3,
  idempotency_key text,                       -- dedupe key for safe retries
  last_error_class text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (queue, idempotency_key)
);

create index background_jobs_claim_idx on public.background_jobs (queue, status, priority, run_at)
  where status in ('queued', 'leased');

alter table public.ai_usage_events
  add constraint ai_usage_events_job_fk foreign key (job_id)
  references public.background_jobs (id) on delete set null;

create table public.job_attempts (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.background_jobs (id) on delete cascade,
  attempt_number int not null,
  worker_id text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  outcome text,
  error_class text,
  error_detail text
);

create index job_attempts_job_idx on public.job_attempts (job_id, attempt_number);

-- ============ Concurrency-safe job claiming ============
-- Claims the next runnable job using FOR UPDATE SKIP LOCKED inside a
-- single statement; safe under concurrent workers.
create or replace function public.claim_next_job(
  p_queue text,
  p_worker_id text,
  p_lease_seconds int default 300
)
returns public.background_jobs
language plpgsql
security definer
set search_path = public
as $$
declare
  job_row public.background_jobs;
begin
  update public.background_jobs j
  set status = 'leased',
      leased_by = p_worker_id,
      lease_expires_at = now() + make_interval(secs => p_lease_seconds),
      attempts = j.attempts + 1,
      updated_at = now()
  where j.id = (
    select id from public.background_jobs
    where queue = p_queue
      and run_at <= now()
      and (
        status = 'queued'
        or (status = 'leased' and lease_expires_at < now())
      )
    order by case priority when 'critical' then 0 when 'high' then 1
                          when 'normal' then 2 else 3 end,
             run_at
    limit 1
    for update skip locked
  )
  returning j.* into job_row;
  return job_row;
end;
$$;

-- ============ Budget check (concurrency-safe via advisory lock) ============
create or replace function public.ai_budget_allows(
  p_scope text,
  p_period text,
  p_estimated_cost_minor bigint
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  limit_row public.ai_budget_limits;
  spent bigint;
begin
  select * into limit_row from public.ai_budget_limits
  where scope = p_scope and period = p_period and is_active;
  if limit_row.id is null then
    return true;  -- no configured limit → allow (AI still disabled globally)
  end if;
  perform pg_advisory_xact_lock(hashtext(p_scope || ':' || p_period));
  select coalesce(sum(coalesce(actual_cost_minor, estimated_cost_minor)), 0)
    into spent
  from public.ai_usage_events e
  join public.ai_providers pr on pr.id = e.provider_id
  where e.created_at >= case p_period
          when 'daily' then date_trunc('day', now())
          else date_trunc('month', now()) end
    and (p_scope = 'global' or pr.key = replace(p_scope, 'provider:', ''));
  return spent + p_estimated_cost_minor <= limit_row.max_cost_minor;
end;
$$;

revoke all on function public.claim_next_job(text, text, int) from public, anon, authenticated;
revoke all on function public.ai_budget_allows(text, text, bigint) from public, anon, authenticated;
grant execute on function public.claim_next_job(text, text, int) to service_role;
grant execute on function public.ai_budget_allows(text, text, bigint) to service_role;

create trigger ai_providers_updated_at before update on public.ai_providers
  for each row execute function public.set_updated_at();
create trigger ai_budget_limits_updated_at before update on public.ai_budget_limits
  for each row execute function public.set_updated_at();
create trigger background_jobs_updated_at before update on public.background_jobs
  for each row execute function public.set_updated_at();
