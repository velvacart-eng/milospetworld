-- Milo's Pet World store — newsletter subscribers (migration 0036)
create table if not exists public.store_newsletter (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text not null default 'store',
  created_at timestamptz not null default now()
);

alter table public.store_newsletter enable row level security;
-- No public policies: writes go through the service role API route only.

-- Coupon code captured on orders (e.g. newsletter welcome code).
alter table public.store_orders
  add column if not exists coupon_code text;
