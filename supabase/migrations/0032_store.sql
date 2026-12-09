-- Milo's Pet World — direct-store (dropshipping) schema
-- Separate from the editorial affiliate catalogue: store_* tables hold
-- sellable products synced from CJ Dropshipping plus customer orders.

create type public.store_order_status as enum (
  'pending_payment',
  'paid',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded'
);

-- ============ Store products ============
create table public.store_products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  images jsonb not null default '[]'::jsonb,       -- [url, ...]
  category_slug text not null default 'pets',
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','active','archived')),
  -- cost basis in cents (USD) — used for margin checks, never exposed raw
  cj_pid text not null,
  cj_sku text,
  cost_cents int,
  weight_g int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index store_products_status_idx on public.store_products (status);
create index store_products_category_idx on public.store_products (category_slug);
create index store_products_cj_pid_idx on public.store_products (cj_pid);

alter table public.store_products enable row level security;
create policy "store_products: public read active" on public.store_products
  for select using (status = 'active');
-- writes: service role only (bypasses RLS)

-- ============ Store variants (CJ vids) ============
create table public.store_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.store_products (id) on delete cascade,
  cj_vid text not null,
  cj_sku text,
  label text,                     -- e.g. "Black / M"
  options jsonb not null default '{}'::jsonb,
  price_cents int not null check (price_cents > 0),
  compare_at_cents int,
  cost_cents int,
  stock int,
  weight_g int,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, cj_vid)
);

create index store_variants_product_idx on public.store_variants (product_id);
create index store_variants_cj_vid_idx on public.store_variants (cj_vid);

alter table public.store_variants enable row level security;
create policy "store_variants: public read" on public.store_variants
  for select using (
    exists (
      select 1 from public.store_products p
      where p.id = product_id and p.status = 'active'
    )
  );

-- ============ Orders ============
create table public.store_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,            -- e.g. MPW-2026-000123
  status public.store_order_status not null default 'pending_payment',
  email text not null,
  customer_name text,
  shipping_address jsonb not null default '{}'::jsonb,
  subtotal_cents int not null default 0,
  shipping_cents int not null default 0,
  total_cents int not null default 0,
  currency text not null default 'USD',
  stripe_session_id text,
  stripe_payment_intent text,
  cj_order_id text,
  tracking jsonb not null default '[]'::jsonb,   -- [{carrier, number, url, status}]
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index store_orders_status_idx on public.store_orders (status);
create index store_orders_email_idx on public.store_orders (email);
create index store_orders_created_idx on public.store_orders (created_at desc);

alter table public.store_orders enable row level security;
-- No public policies: orders are only touched by the service role.

create table public.store_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.store_orders (id) on delete cascade,
  variant_id uuid references public.store_variants (id) on delete set null,
  product_id uuid references public.store_products (id) on delete set null,
  name text not null,                           -- snapshot at purchase time
  variant_label text,
  cj_vid text not null,                         -- snapshot for fulfillment
  quantity int not null check (quantity > 0),
  unit_price_cents int not null,
  created_at timestamptz not null default now()
);

create index store_order_items_order_idx on public.store_order_items (order_id);

alter table public.store_order_items enable row level security;
-- No public policies: order items are only touched by the service role.

-- ============ Order number sequence ============
create sequence if not exists public.store_order_seq start 1;

create or replace function public.next_store_order_number()
returns text language plpgsql as $$
begin
  return 'MPW-' || to_char(now(), 'YYYY') || '-' ||
         lpad(nextval('public.store_order_seq')::text, 6, '0');
end;
$$;
