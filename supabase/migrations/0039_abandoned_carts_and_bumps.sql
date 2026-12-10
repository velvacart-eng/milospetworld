-- ============ Abandoned cart recovery ============
-- Snapshots of checkout-intent carts keyed by customer email. The checkout
-- form upserts a row when a valid email is entered; the cart-recovery cron
-- emails the recovery link until the cart converts (recovered_at set when
-- payment is captured) or the two-email sequence completes.
create table public.store_abandoned_carts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  items jsonb not null default '[]'::jsonb,   -- CartLine[] snapshot for restore
  subtotal_cents int not null default 0,
  recovery_token text not null default md5(random()::text || clock_timestamp()::text || random()::text) || md5(random()::text || clock_timestamp()::text || random()::text),
  email1_sent_at timestamptz,
  email2_sent_at timestamptz,
  recovered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index store_abandoned_carts_pending_idx
  on public.store_abandoned_carts (updated_at)
  where recovered_at is null;

alter table public.store_abandoned_carts enable row level security;
-- No public policies: service role only.

-- ============ Order bump pricing ============
-- When set, the variant can be offered at checkout as a one-click order bump
-- at this special price. Server-side repricing enforces it.
alter table public.store_variants
  add column if not exists bump_price_cents int;

alter table public.store_order_items
  add column if not exists is_bump boolean not null default false;

-- Bump offer: self-cleaning hair remover brush — universal appeal, $9.99
-- impulse price vs the $24.99 list price.
update public.store_variants v
set bump_price_cents = 999
where v.id = (
  select sv.id
  from public.store_variants sv
  join public.store_products p on p.id = sv.product_id
  where p.status = 'active'
    and p.slug ilike '%hair-remover%'
  order by sv.price_cents asc
  limit 1
);
