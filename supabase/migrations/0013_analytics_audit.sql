-- 0013: affiliate analytics + audit logging + system settings (SPEC-03 §17,
-- §19, §24). Also retires the 0001 placeholder `offers`/`affiliate_clicks`
-- tables (superseded by product_offers / affiliate_click_events).

drop table if exists public.affiliate_clicks;
drop table if exists public.offers;

-- ============ Affiliate analytics ============
create type public.conversion_status as enum ('pending', 'approved', 'rejected', 'reversed');

create table public.affiliate_click_events (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid references public.product_offers (id) on delete set null,
  product_id uuid references public.products (id) on delete set null,
  merchant_id uuid references public.merchants (id) on delete set null,
  market_id uuid references public.markets (id) on delete set null,
  affiliate_link_id uuid references public.affiliate_links (id) on delete set null,
  source_page text,                           -- internal path, e.g. '/dogs/training'
  campaign text,                              -- utm/campaign attribution
  session_ref text,                           -- pseudonymous session id, not raw IP
  country char(2),
  clicked_at timestamptz not null default now()
);

create index affiliate_click_events_clicked_idx on public.affiliate_click_events (clicked_at desc);
create index affiliate_click_events_offer_idx on public.affiliate_click_events (offer_id, clicked_at desc);

create table public.affiliate_conversion_events (
  id uuid primary key default gen_random_uuid(),
  click_event_id uuid references public.affiliate_click_events (id) on delete set null,
  offer_id uuid references public.product_offers (id) on delete set null,
  product_id uuid references public.products (id) on delete set null,
  merchant_id uuid references public.merchants (id) on delete set null,
  market_id uuid references public.markets (id) on delete set null,
  network_transaction_id text,                -- affiliate network's own ID
  commission_amount_minor bigint check (commission_amount_minor is null or commission_amount_minor >= 0),
  commission_currency char(3),
  conversion_status public.conversion_status not null default 'pending',
  occurred_at timestamptz not null,
  imported_at timestamptz not null default now(),
  import_batch_id uuid,                       -- FK added below
  created_at timestamptz not null default now()
);

-- Idempotent imports: one row per network transaction per offer.
create unique index affiliate_conversion_events_txn_uniq
  on public.affiliate_conversion_events (network_transaction_id, offer_id)
  where network_transaction_id is not null;

create table public.affiliate_import_batches (
  id uuid primary key default gen_random_uuid(),
  network_id uuid references public.affiliate_networks (id) on delete set null,
  filename text,
  row_count int not null default 0,
  imported_by uuid references public.profiles (id) on delete set null,
  imported_at timestamptz not null default now(),
  notes text
);

alter table public.affiliate_conversion_events
  add constraint affiliate_conversion_events_batch_fk foreign key (import_batch_id)
  references public.affiliate_import_batches (id) on delete set null;

create index affiliate_conversion_events_status_idx on public.affiliate_conversion_events (conversion_status, occurred_at desc);

-- ============ System settings & feature flags ============
create table public.system_settings (
  key text primary key,
  value jsonb not null,
  description text,
  is_secret boolean not null default false,   -- never expose secret values via API
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.feature_flags (
  key text primary key,                       -- 'commerce.dropshipping', 'ai.research', ...
  description text,
  enabled boolean not null default false,     -- everything starts OFF
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============ Audit log ============
-- Append-only: no update/delete policies for anyone; writes happen via
-- SECURITY DEFINER functions or the service role.
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_label text,                           -- fallback when actor is system/null
  operation text not null,                    -- e.g. 'role.grant', 'product.publish'
  target_type text,
  target_id uuid,
  changes jsonb,                              -- sanitized diff only — never secrets
  ip_hash text,                               -- hashed, never raw IP
  user_agent text,
  created_at timestamptz not null default now()
);

create index audit_events_created_idx on public.audit_events (created_at desc);
create index audit_events_target_idx on public.audit_events (target_type, target_id);
create index audit_events_actor_idx on public.audit_events (actor_id, created_at desc);

-- Generic audit writer — callable by SECURITY DEFINER functions and the
-- service role only.
create or replace function public.write_audit_event(
  p_operation text,
  p_target_type text default null,
  p_target_id uuid default null,
  p_changes jsonb default null,
  p_actor_label text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
begin
  insert into public.audit_events (actor_id, actor_label, operation, target_type, target_id, changes)
  values (auth.uid(), p_actor_label, p_operation, p_target_type, p_target_id, p_changes)
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.write_audit_event(text, text, uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.write_audit_event(text, text, uuid, jsonb, text) to service_role;

create trigger system_settings_updated_at before update on public.system_settings
  for each row execute function public.set_updated_at();
create trigger feature_flags_updated_at before update on public.feature_flags
  for each row execute function public.set_updated_at();
