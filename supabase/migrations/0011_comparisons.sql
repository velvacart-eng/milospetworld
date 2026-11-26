-- 0011: product comparison architecture (SPEC-03 §15, §24)
-- The 0001 placeholder `comparisons`/`comparison_items` tables contained no
-- data and are replaced by this richer model — dropped here (forward-only;
-- 0001_init.sql itself is untouched).
drop table if exists public.comparison_items;
drop table if exists public.comparisons;

create type public.comparison_status as enum ('draft', 'in_review', 'published', 'archived');
create type public.comparison_result_verdict as enum ('winner', 'runner_up', 'recommended', 'not_recommended', 'neutral');

create table public.comparisons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  summary text,
  pet_type_id uuid references public.pet_types (id) on delete restrict,
  primary_category_id uuid references public.categories (id) on delete set null,
  status public.comparison_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.comparison_products (
  comparison_id uuid not null references public.comparisons (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  sort_order int not null default 0,
  note text,
  primary key (comparison_id, product_id)
);

-- A comparison covers 2–4 real products (enforced by trigger below).
create or replace function public.comparison_product_count_valid()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  cnt int;
begin
  select count(*) into cnt
  from public.comparison_products
  where comparison_id = coalesce(new.comparison_id, old.comparison_id);
  if cnt < 2 or cnt > 4 then
    raise exception 'comparisons must contain between 2 and 4 products (got %)', cnt;
  end if;
  return coalesce(new, old);
end;
$$;

create constraint trigger comparison_products_count_check
  after insert or update or delete on public.comparison_products
  deferrable initially deferred
  for each row execute function public.comparison_product_count_valid();
revoke all on function public.comparison_product_count_valid() from public, anon, authenticated;

create table public.comparison_criteria (
  id uuid primary key default gen_random_uuid(),
  comparison_id uuid not null references public.comparisons (id) on delete cascade,
  criterion_key text not null,                -- category-specific, e.g. 'durability'
  name text not null,
  description text,
  weight_pct numeric(5,2) not null default 0 check (weight_pct >= 0 and weight_pct <= 100),
  sort_order int not null default 0,
  unique (comparison_id, criterion_key)
);

create table public.comparison_results (
  id uuid primary key default gen_random_uuid(),
  comparison_id uuid not null references public.comparisons (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  criterion_id uuid references public.comparison_criteria (id) on delete cascade,
  verdict public.comparison_result_verdict,
  score numeric(4,1) check (score is null or (score >= 0 and score <= 10)),
  rationale text,
  evidence_ids uuid[],                         -- evidence_items backing the verdict
  assessed_by uuid references public.profiles (id) on delete set null,
  assessed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (comparison_id, product_id, criterion_id)
);

create index comparison_results_comparison_idx on public.comparison_results (comparison_id);
create trigger comparisons_updated_at before update on public.comparisons
  for each row execute function public.set_updated_at();
create trigger comparison_results_updated_at before update on public.comparison_results
  for each row execute function public.set_updated_at();
