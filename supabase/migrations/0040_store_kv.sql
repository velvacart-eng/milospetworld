-- Tiny key/value store for internal state (sweep timestamps etc).
-- Service-role only; RLS locked down like the other store tables.
create table if not exists public.store_kv (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.store_kv enable row level security;
