-- 0006: typed attribute system + product media (SPEC-03 §8, §18, §24)
-- attribute_definitions describe WHAT can be measured; product_attribute_values
-- hold the actual typed values with explicit unknown/n-a/verified status.

-- ============ Attribute definitions ============
create type public.attribute_data_type as enum ('text', 'number', 'boolean', 'enum', 'measurement');

create table public.attribute_definitions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,                   -- stable machine key
  name text not null,
  description text,
  data_type public.attribute_data_type not null,
  unit text,                                  -- for measurement/number
  enum_options jsonb,                         -- allowed values for 'enum'
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (data_type <> 'enum' or enum_options is not null)
);

-- Which attributes apply to which categories (many-to-many, optional
-- required flag for future validation).
create table public.category_attributes (
  category_id uuid not null references public.categories (id) on delete cascade,
  attribute_id uuid not null references public.attribute_definitions (id) on delete cascade,
  is_required boolean not null default false,
  sort_order int not null default 0,
  primary key (category_id, attribute_id)
);

-- ============ Product attribute values ============
-- Mirrors product_specifications' status discipline: unknown and
-- not_applicable never masquerade as false/zero.
create table public.product_attribute_values (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete cascade,
  attribute_id uuid not null references public.attribute_definitions (id) on delete restrict,
  value_status public.attribute_value_status not null default 'unknown',
  value_text text,
  value_number numeric,
  value_boolean boolean,
  value_enum text,
  source_note text,
  verified_by uuid references public.profiles (id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (product_id, variant_id, attribute_id),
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

create index product_attribute_values_product_idx on public.product_attribute_values (product_id);
create trigger product_attribute_values_updated_at before update on public.product_attribute_values
  for each row execute function public.set_updated_at();

create trigger attribute_definitions_updated_at before update on public.attribute_definitions
  for each row execute function public.set_updated_at();

-- ============ Product media ============
-- Metadata about images/assets. Files themselves live in Supabase Storage
-- (buckets configured in 0013). License/ownership fields are mandatory —
-- we never ship media we can't prove we may use.
create type public.media_kind as enum ('image', 'video', 'document', 'other');
create type public.media_approval as enum ('pending', 'approved', 'rejected', 'archived');

create table public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete cascade,
  storage_bucket text not null default 'product-media',
  storage_path text not null,
  kind public.media_kind not null default 'image',
  alt_text text,
  source text,                                -- e.g. 'manufacturer', 'licensed-stock'
  owner text,                                 -- rights holder
  license text,                               -- license identifier/URL
  permitted_usage text,                       -- what the license allows
  attribution text,
  approval_status public.media_approval not null default 'pending',
  sort_order int not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (storage_bucket, storage_path)
);

create index product_media_product_idx on public.product_media (product_id, approval_status);
create trigger product_media_updated_at before update on public.product_media
  for each row execute function public.set_updated_at();
