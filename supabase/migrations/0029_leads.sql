-- Lead capture for lead magnets (free guides/checklists).
-- Public can NEVER read or write directly; inserts go through the
-- service-role API route only. Owner reads via Supabase dashboard.

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  magnet_slug text not null,
  source_page text,
  created_at timestamptz not null default now()
);

create unique index if not exists leads_email_magnet_key
  on public.leads (email, magnet_slug);
create index if not exists leads_magnet_idx on public.leads (magnet_slug);

alter table public.leads enable row level security;
-- No policies for anon/authenticated — service role bypasses RLS.
