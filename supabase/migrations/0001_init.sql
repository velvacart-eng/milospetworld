-- Milo's Pet World — initial schema (foundation)
-- Species starts with 'dog'; designed for future expansion (cat, etc.)

create extension if not exists "pgcrypto";

-- ============ Enums ============
create type public.species as enum ('dog', 'cat', 'other');
create type public.content_status as enum ('draft', 'in_review', 'published', 'archived');
create type public.user_role as enum ('user', 'editor', 'admin');
create type public.offer_availability as enum ('in_stock', 'out_of_stock', 'unknown', 'discontinued');

-- ============ Profiles ============
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  role public.user_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles: insert own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles: update own non-privileged" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

-- ============ Categories ============
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  species public.species not null default 'dog',
  parent_id uuid references public.categories (id) on delete set null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;
create policy "categories: public read" on public.categories
  for select using (true);

-- ============ Products ============
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  brand text,
  summary text,
  description text,
  image_url text,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  review_due_at date,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products enable row level security;
create policy "products: public read published" on public.products
  for select using (status = 'published');

create table public.product_categories (
  product_id uuid not null references public.products (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  primary key (product_id, category_id)
);

alter table public.product_categories enable row level security;
create policy "product_categories: public read" on public.product_categories
  for select using (true);

-- ============ Assessment scoring ============
-- Scores live separately so criteria can evolve without schema churn.
create table public.product_scores (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  criterion text not null,           -- e.g. 'safety', 'durability', 'value'
  score numeric(3,1) not null check (score >= 0 and score <= 10),
  weight numeric(3,2) not null default 1.0,
  notes text,
  evidence jsonb not null default '[]'::jsonb, -- [{type, url, note}]
  created_at timestamptz not null default now(),
  unique (product_id, criterion)
);

alter table public.product_scores enable row level security;
create policy "product_scores: public read published products" on public.product_scores
  for select using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.status = 'published'
    )
  );

-- ============ Offers (affiliate) ============
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  merchant text not null,                    -- e.g. 'amazon', 'chewy'
  country text not null default 'US',        -- ISO country; future UK/CA/AU
  url text not null,
  price_cents integer check (price_cents is null or price_cents >= 0),
  currency char(3) not null default 'USD',
  availability public.offer_availability not null default 'unknown',
  affiliate_network text,                    -- e.g. 'amazon-associates'
  last_checked_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, merchant, country)
);

alter table public.offers enable row level security;
create policy "offers: public read published products" on public.offers
  for select using (
    is_active and exists (
      select 1 from public.products p
      where p.id = product_id and p.status = 'published'
    )
  );

-- ============ Comparisons ============
create table public.comparisons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  summary text,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.comparisons enable row level security;
create policy "comparisons: public read published" on public.comparisons
  for select using (status = 'published');

create table public.comparison_items (
  comparison_id uuid not null references public.comparisons (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  rank int,
  verdict text,
  primary key (comparison_id, product_id)
);

alter table public.comparison_items enable row level security;
create policy "comparison_items: public read" on public.comparison_items
  for select using (true);

-- ============ Content (guides + journal) ============
create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text,
  content text,                              -- markdown
  type text not null check (type in ('guide', 'journal')),
  status public.content_status not null default 'draft',
  published_at timestamptz,
  read_minutes int,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.articles enable row level security;
create policy "articles: public read published" on public.articles
  for select using (status = 'published');

-- ============ Affiliate click tracking ============
create table public.affiliate_clicks (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid references public.offers (id) on delete set null,
  product_id uuid references public.products (id) on delete set null,
  session_id text,
  referrer text,
  country text,
  clicked_at timestamptz not null default now()
);

alter table public.affiliate_clicks enable row level security;
-- No public read; writes go through server routes / service role.

-- ============ updated_at triggers ============
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();
create trigger offers_updated_at before update on public.offers
  for each row execute function public.set_updated_at();
create trigger comparisons_updated_at before update on public.comparisons
  for each row execute function public.set_updated_at();
create trigger articles_updated_at before update on public.articles
  for each row execute function public.set_updated_at();

-- ============ Indexes ============
create index products_status_published_idx on public.products (status, published_at desc);
create index articles_type_status_idx on public.articles (type, status, published_at desc);
create index offers_product_active_idx on public.offers (product_id) where is_active;
create index affiliate_clicks_clicked_idx on public.affiliate_clicks (clicked_at desc);
