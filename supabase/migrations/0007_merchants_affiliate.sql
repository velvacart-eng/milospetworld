-- 0007: merchants and affiliate architecture (SPEC-03 §9, §24)
-- Network → merchant → program → market/terms → offer → price history → link.
-- NOTHING here is seeded as an approved partnership; all partner records
-- start 'discovered'/'inactive'. Prices/availability are never fabricated —
-- offers carry verification timestamps and eligibility flags.

create type public.partner_status as enum (
  'discovered', 'under_review', 'application_pending',
  'approved', 'rejected', 'suspended', 'inactive'
);
create type public.network_type as enum (
  'amazon_associates', 'clickbank', 'impact', 'awin', 'cj_affiliate',
  'direct', 'other'
);
create type public.program_status as enum ('draft', 'active', 'paused', 'terminated');
create type public.commission_model as enum ('percent', 'flat', 'tiered', 'cpa', 'other');
-- offer_availability enum already exists from 0001_init.sql
-- ('in_stock','out_of_stock','unknown','discontinued') — reused as-is.
create type public.offer_status as enum ('draft', 'active', 'paused', 'expired', 'rejected');
create type public.price_display_eligibility as enum ('allowed', 'prohibited', 'conditional', 'unknown');

-- ============ Networks & merchants ============
create table public.affiliate_networks (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,                   -- 'amazon_associates', ...
  name text not null,
  network_type public.network_type not null,
  website_url text,
  status public.partner_status not null default 'discovered',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.merchants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  website_url text,
  support_email citext,
  status public.partner_status not null default 'discovered',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.merchant_markets (
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  market_id uuid not null references public.markets (id) on delete cascade,
  ships_to_market boolean not null default false,
  primary key (merchant_id, market_id)
);

-- ============ Affiliate programs ============
create table public.affiliate_programs (
  id uuid primary key default gen_random_uuid(),
  network_id uuid references public.affiliate_networks (id) on delete set null,
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  key text not null,                          -- e.g. 'amazon-associates-us'
  name text not null,
  status public.program_status not null default 'draft',
  partner_status public.partner_status not null default 'discovered',
  commission_model public.commission_model,
  commission_amount numeric,                  -- percent (0-100) or flat minor units
  commission_currency char(3),
  cookie_duration_days int check (cookie_duration_days is null or cookie_duration_days >= 0),
  payout_terms text,
  refund_reversal_terms text,
  geo_restrictions jsonb,                     -- {allowed_markets:[], blocked:[]}
  paid_ads_allowed boolean,
  trademark_bidding_allowed boolean,
  deep_linking_allowed boolean,
  terms_source text,                          -- URL/doc reference for ToS
  terms_last_verified_at timestamptz,
  application_date date,
  approval_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (merchant_id, key)
);

create table public.affiliate_program_markets (
  program_id uuid not null references public.affiliate_programs (id) on delete cascade,
  market_id uuid not null references public.markets (id) on delete cascade,
  is_active boolean not null default true,
  primary key (program_id, market_id)
);

create table public.affiliate_program_terms (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.affiliate_programs (id) on delete cascade,
  version_label text not null,                -- e.g. '2026-01', 'v3'
  terms_url text,
  commission_summary text,
  restrictions jsonb,
  effective_from date,
  effective_to date,
  captured_at timestamptz not null default now(),
  captured_by uuid references public.profiles (id) on delete set null,
  unique (program_id, version_label)
);

-- ============ Offers ============
-- One merchant offer for a product or specific variant, in a market.
create table public.product_offers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete cascade,
  merchant_id uuid not null references public.merchants (id) on delete restrict,
  program_id uuid references public.affiliate_programs (id) on delete set null,
  market_id uuid not null references public.markets (id) on delete restrict,
  offer_status public.offer_status not null default 'draft',
  price_amount_minor bigint,                 -- integer minor units, never float
  price_currency char(3) not null,
  price_display_eligibility public.price_display_eligibility not null default 'unknown',
  availability public.offer_availability not null default 'unknown',
  affiliate_url text,                         -- destination; may carry sub-id params
  deep_link_url text,
  last_verified_at timestamptz,
  expires_at timestamptz,
  is_affiliate_eligible boolean not null default false,
  verification_source text,                   -- how price/availability was confirmed
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (price_amount_minor is null or price_amount_minor >= 0),
  check (price_currency ~ '^[A-Z]{3}$')
);

create index product_offers_product_idx on public.product_offers (product_id, offer_status);
create index product_offers_market_idx on public.product_offers (market_id, offer_status);
create index product_offers_expiry_idx on public.product_offers (expires_at)
  where expires_at is not null;

create trigger product_offers_updated_at before update on public.product_offers
  for each row execute function public.set_updated_at();

create table public.offer_price_history (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.product_offers (id) on delete cascade,
  price_amount_minor bigint check (price_amount_minor is null or price_amount_minor >= 0),
  currency char(3) not null,
  availability public.offer_availability,
  recorded_at timestamptz not null default now(),
  source text
);

create index offer_price_history_offer_idx on public.offer_price_history (offer_id, recorded_at desc);

-- ============ Affiliate links ============
-- Generated/approved outbound links with attribution params. Clicks are
-- recorded in affiliate_click_events (0013), never here.
create table public.affiliate_links (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.product_offers (id) on delete cascade,
  program_id uuid references public.affiliate_programs (id) on delete set null,
  destination_url text not null,
  tracking_params jsonb,                      -- sub-id/campaign params actually used
  label text,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (destination_url ~ '^https?://')
);

create index affiliate_links_offer_idx on public.affiliate_links (offer_id, is_active);
create trigger affiliate_links_updated_at before update on public.affiliate_links
  for each row execute function public.set_updated_at();

create trigger affiliate_networks_updated_at before update on public.affiliate_networks
  for each row execute function public.set_updated_at();
create trigger merchants_updated_at before update on public.merchants
  for each row execute function public.set_updated_at();
create trigger affiliate_programs_updated_at before update on public.affiliate_programs
  for each row execute function public.set_updated_at();
