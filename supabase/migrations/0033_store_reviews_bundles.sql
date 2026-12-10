-- Milo's Pet World store — reviews, ratings, bundles (migration 0033)

-- Aggregate rating columns on products (kept in sync by import script /
-- future review submissions; never client-writable).
alter table public.store_products
  add column if not exists rating_avg numeric(3,2),
  add column if not exists rating_count int not null default 0;

-- ============ Product reviews ============
-- source='cj'      -> imported from CJ Dropshipping productComments
-- source='customer'-> submitted via the storefront (future)
create table public.store_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.store_products (id) on delete cascade,
  source text not null default 'customer' check (source in ('cj', 'customer')),
  source_id text,                          -- CJ comment id for dedupe
  author_name text,
  rating smallint check (rating between 1 and 5),
  title text,
  body text,
  country text,
  images jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (source, source_id)
);

create index store_reviews_product_idx on public.store_reviews (product_id, created_at desc);

alter table public.store_reviews enable row level security;
create policy "store_reviews: public read" on public.store_reviews
  for select using (true);
-- writes: service role only (imports, moderation, future submissions)

-- ============ Bundles ("buy together & save") ============
-- A bundle pairs two products; when both appear in one order the
-- discount_pct applies once to the pair's combined unit prices.
create table public.store_bundles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  product_a_id uuid not null references public.store_products (id) on delete cascade,
  product_b_id uuid not null references public.store_products (id) on delete cascade,
  discount_pct int not null default 10 check (discount_pct between 1 and 50),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (product_a_id <> product_b_id),
  unique (product_a_id, product_b_id)
);

create index store_bundles_a_idx on public.store_bundles (product_a_id) where active;
create index store_bundles_b_idx on public.store_bundles (product_b_id) where active;

alter table public.store_bundles enable row level security;
create policy "store_bundles: public read active" on public.store_bundles
  for select using (active);
-- writes: service role only

-- Bundle discount captured on the order.
alter table public.store_orders
  add column if not exists discount_cents int not null default 0;
