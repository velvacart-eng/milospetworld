-- 0005: unified product catalogue (SPEC-03 §7, §24)
-- Physical + digital products; commercial channels live in offers, never
-- in product type. Internal/unpublished data stays off public paths.

-- ============ Lifecycle / status enums ============
create type public.product_type as enum ('physical', 'digital');
create type public.product_lifecycle as enum ('draft', 'active', 'discontinued', 'archived');
create type public.editorial_status as enum ('not_started', 'in_research', 'draft', 'in_review', 'approved', 'published', 'changes_requested', 'archived');
create type public.safety_review_status as enum ('not_started', 'in_review', 'cleared', 'flagged', 'blocked');
create type public.research_status as enum ('not_started', 'queued', 'in_progress', 'evidence_gathered', 'complete');
create type public.variant_status as enum ('active', 'archived');
create type public.identifier_type as enum ('gtin', 'upc', 'ean', 'asin', 'mpn', 'merchant_sku', 'other');
create type public.relationship_type as enum ('accessory_for', 'replacement_for', 'bundle_of', 'variant_of', 'compatible_with', 'alternative_to');
create type public.feature_value_type as enum ('boolean', 'enum', 'text', 'number');

-- ============ Products (evolve 0001.products) ============
alter table public.products
  add column pet_type_id uuid references public.pet_types (id) on delete restrict,
  add column brand_id uuid references public.brands (id) on delete set null,
  add column product_type public.product_type not null default 'physical',
  add column lifecycle_status public.product_lifecycle not null default 'draft',
  add column editorial_status public.editorial_status not null default 'not_started',
  add column safety_review_status public.safety_review_status not null default 'not_started',
  add column research_status public.research_status not null default 'not_started',
  add column last_reviewed_at timestamptz,
  add column manufacturer_ref text,
  add column official_url text,
  add column short_description text,
  add column is_digital_download boolean not null default false;

-- Legacy 0001 objects reference the status/published_at columns being
-- dropped: two policies on other tables subquery products.status, one
-- policy and one index are on products itself.
drop policy if exists "products: public read published" on public.products;
drop policy if exists "product_scores: public read published products" on public.product_scores;
drop policy if exists "offers: public read published products" on public.offers;
drop index if exists public.products_status_published_idx;

-- Map legacy status → new editorial_status, then drop legacy columns.
update public.products set editorial_status = case status
  when 'draft' then 'draft'::public.editorial_status
  when 'in_review' then 'in_review'::public.editorial_status
  when 'published' then 'published'::public.editorial_status
  when 'archived' then 'archived'::public.editorial_status
end;

alter table public.products drop column status;
alter table public.products drop column published_at;
alter table public.products drop column review_due_at;
alter table public.products drop column image_url;
alter table public.products drop column brand;          -- replaced by brand_id

create index products_editorial_idx on public.products (editorial_status, lifecycle_status);
create index products_brand_idx on public.products (brand_id);
create index products_pet_type_idx on public.products (pet_type_id);

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

-- ============ product_categories: mark the primary category ============
alter table public.product_categories
  add column is_primary boolean not null default false;

-- At most one primary category per product.
create unique index product_categories_one_primary
  on public.product_categories (product_id) where is_primary;

-- ============ Product ↔ customer needs ============
create table public.product_customer_needs (
  product_id uuid not null references public.products (id) on delete cascade,
  customer_need_id uuid not null references public.customer_needs (id) on delete cascade,
  primary key (product_id, customer_need_id)
);

-- ============ Variants ============
-- Category-specific attributes live in product_attribute_values (0006);
-- core merchandising axes live here.
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text,
  name text,
  size_label text,
  color_label text,
  material_label text,
  model_label text,
  pack_quantity int check (pack_quantity is null or pack_quantity > 0),
  status public.variant_status not null default 'active',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (product_id, sku)
);

create index product_variants_product_idx on public.product_variants (product_id, status);
create trigger product_variants_updated_at before update on public.product_variants
  for each row execute function public.set_updated_at();

-- ============ Identifiers ============
-- Merchant-specific identifiers are NOT globally unique — uniqueness is
-- scoped per (type, issuer, value).
create table public.product_identifiers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete cascade,
  identifier_type public.identifier_type not null,
  value text not null,
  issuer text,                                -- e.g. 'amazon', 'manufacturer'
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  unique nulls not distinct (identifier_type, issuer, value)
);

create index product_identifiers_product_idx on public.product_identifiers (product_id);
create index product_identifiers_value_idx on public.product_identifiers (value);

-- ============ Features (key/value merchandising flags) ============
create table public.product_features (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  feature_key text not null,                  -- e.g. 'washable', 'subscription_required'
  value_type public.feature_value_type not null,
  value_boolean boolean,
  value_text text,
  value_number numeric,
  value_enum text,
  created_at timestamptz not null default now(),
  unique (product_id, feature_key),
  -- exactly the column matching value_type may be set
  check (
    (value_type = 'boolean' and value_boolean is not null and value_text is null and value_number is null and value_enum is null) or
    (value_type = 'text' and value_text is not null and value_boolean is null and value_number is null and value_enum is null) or
    (value_type = 'number' and value_number is not null and value_boolean is null and value_text is null and value_enum is null) or
    (value_type = 'enum' and value_enum is not null and value_boolean is null and value_text is null and value_number is null)
  )
);

-- ============ Specifications (typed EAV values) ============
create type public.attribute_value_status as enum ('unknown', 'not_applicable', 'verified');

create table public.product_specifications (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete cascade,
  attribute_key text not null,                 -- e.g. 'weight_capacity_kg'
  value_status public.attribute_value_status not null default 'unknown',
  value_text text,
  value_number numeric,
  value_boolean boolean,
  value_enum text,
  unit text,                                  -- e.g. 'kg', 'cm', 'months'
  source_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (product_id, variant_id, attribute_key),
  -- unknown/not_applicable must not carry a value; verified may carry one
  check (
    (value_status = 'verified' and (
      (value_text is not null)::int + (value_number is not null)::int +
      (value_boolean is not null)::int + (value_enum is not null)::int = 1
    )) or
    (value_status in ('unknown', 'not_applicable') and
      value_text is null and value_number is null and
      value_boolean is null and value_enum is null)
  )
);

create index product_specifications_product_idx on public.product_specifications (product_id);
create trigger product_specifications_updated_at before update on public.product_specifications
  for each row execute function public.set_updated_at();

-- ============ Product relationships ============
create table public.product_relationships (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  related_product_id uuid not null references public.products (id) on delete cascade,
  relationship_type public.relationship_type not null,
  note text,
  created_at timestamptz not null default now(),
  check (product_id <> related_product_id),
  unique (product_id, related_product_id, relationship_type)
);

create index product_relationships_related_idx on public.product_relationships (related_product_id);

-- ============ Internal notes (never public) ============
create table public.product_internal_notes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger product_internal_notes_updated_at before update on public.product_internal_notes
  for each row execute function public.set_updated_at();
