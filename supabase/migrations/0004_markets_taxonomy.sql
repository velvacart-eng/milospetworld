-- 0004: markets and taxonomy (SPEC-03 §6, §24)
-- pet_types → categories (hierarchical, cycle-safe) → customer_needs
-- → brands. Slugs are stable and unique within pet-type scope.

-- ============ Markets ============
create table public.markets (
  id uuid primary key default gen_random_uuid(),
  code char(2) not null unique,               -- ISO 3166-1 alpha-2
  name text not null,
  currency char(3) not null,                  -- ISO 4217
  locale text not null default 'en-US',
  is_active boolean not null default false,   -- only US at launch
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============ Pet types ============
create table public.pet_types (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,                   -- 'dog', future 'cat', ...
  name text not null,
  is_active boolean not null default false,   -- published/purchasable flag
  is_public boolean not null default false,   -- visible on public site
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============ Categories (evolve 0001.categories) ============
alter table public.categories
  add column pet_type_id uuid references public.pet_types (id) on delete restrict,
  add column is_active boolean not null default true,
  add column image_url text;

-- Retire the legacy species enum — pet_types is the canonical taxonomy.
alter table public.categories drop column if exists species;
drop type if exists public.species;

-- Scope slug uniqueness to pet type (was globally unique in 0001).
alter table public.categories drop constraint categories_slug_key;
alter table public.categories
  add constraint categories_pet_type_slug_key unique (pet_type_id, slug);

-- Backfill: existing rows belong to dogs (seeded with species='dog').
-- pet_type_id is set by reference data migration (0014) once pet_types
-- exists with the 'dog' row; the FK is nullable until then.

create index categories_pet_type_idx on public.categories (pet_type_id, is_active);
create index categories_parent_idx on public.categories (parent_id);

create trigger categories_no_cycle_trg
  before insert or update of parent_id on public.categories
  for each row execute function public.categories_no_cycle();

create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

-- ============ Customer needs ============
create table public.customer_needs (
  id uuid primary key default gen_random_uuid(),
  pet_type_id uuid not null references public.pet_types (id) on delete restrict,
  slug text not null,
  name text not null,
  description text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (pet_type_id, slug)
);

create table public.category_customer_needs (
  category_id uuid not null references public.categories (id) on delete cascade,
  customer_need_id uuid not null references public.customer_needs (id) on delete cascade,
  primary key (category_id, customer_need_id)
);

-- ============ Brands ============
create table public.brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  logo_url text,
  official_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.brand_markets (
  brand_id uuid not null references public.brands (id) on delete cascade,
  market_id uuid not null references public.markets (id) on delete cascade,
  is_active boolean not null default true,
  primary key (brand_id, market_id)
);

create trigger brands_updated_at before update on public.brands
  for each row execute function public.set_updated_at();
create trigger markets_updated_at before update on public.markets
  for each row execute function public.set_updated_at();
create trigger pet_types_updated_at before update on public.pet_types
  for each row execute function public.set_updated_at();
