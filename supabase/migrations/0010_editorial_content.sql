-- 0010: editorial content architecture (SPEC-03 §13, §14, §24)
-- Immutable submitted versions; approval binds to a specific version;
-- editing approved content spawns a new draft — published versions never
-- change silently.

-- The 0001 placeholder `articles` table is superseded by content_items —
-- dropped here (no data existed; 0001_init.sql itself is untouched).
drop table if exists public.articles;

create type public.content_kind as enum (
  'product_assessment', 'buying_guide', 'comparison', 'educational_guide',
  'journal_article', 'brand_profile', 'customer_need_guide'
);
create type public.content_workflow as enum (
  'draft', 'researching', 'awaiting_evidence', 'ready_for_review',
  'changes_requested', 'approved', 'published', 'archived'
);
create type public.review_decision as enum ('approved', 'changes_requested', 'rejected');

create table public.content_items (
  id uuid primary key default gen_random_uuid(),
  kind public.content_kind not null,
  slug text not null,
  title text not null,
  excerpt text,
  workflow_status public.content_workflow not null default 'draft',
  pet_type_id uuid references public.pet_types (id) on delete restrict,
  primary_category_id uuid references public.categories (id) on delete set null,
  author_id uuid references public.profiles (id) on delete set null,
  editor_id uuid references public.profiles (id) on delete set null,
  ai_assisted boolean not null default false,
  ai_notes text,
  published_version_id uuid,                 -- FK added after content_versions
  first_published_at timestamptz,
  last_substantive_update_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kind, slug)
);

create table public.content_versions (
  id uuid primary key default gen_random_uuid(),
  content_item_id uuid not null references public.content_items (id) on delete cascade,
  version_number int not null,
  title text not null,
  body_markdown text,
  excerpt text,
  status public.content_workflow not null default 'draft',
  submitted_for_review_at timestamptz,
  submitted_by uuid references public.profiles (id) on delete set null,
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (content_item_id, version_number)
);

alter table public.content_items
  add constraint content_items_published_version_fk
  foreign key (published_version_id) references public.content_versions (id) on delete set null;

create index content_versions_item_idx on public.content_versions (content_item_id, version_number desc);
create index content_items_status_idx on public.content_items (workflow_status, kind);

-- Submitted versions are immutable: once submitted_for_review_at is set,
-- body/title/excerpt cannot change. Corrections require a new version.
create or replace function public.content_versions_immutable()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.submitted_for_review_at is not null and (
    new.title is distinct from old.title or
    new.body_markdown is distinct from old.body_markdown or
    new.excerpt is distinct from old.excerpt
  ) then
    raise exception 'submitted content versions are immutable — create a new version';
  end if;
  return new;
end;
$$;

create trigger content_versions_immutable_trg
  before update on public.content_versions
  for each row execute function public.content_versions_immutable();
revoke all on function public.content_versions_immutable() from public, anon, authenticated;

-- ============ Version ↔ products / categories / citations ============
create table public.content_products (
  content_version_id uuid not null references public.content_versions (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  role text not null default 'subject',       -- 'subject','mentioned','compared'
  primary key (content_version_id, product_id, role)
);

create table public.content_categories (
  content_version_id uuid not null references public.content_versions (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  primary key (content_version_id, category_id)
);

create table public.content_citations (
  id uuid primary key default gen_random_uuid(),
  content_version_id uuid not null references public.content_versions (id) on delete cascade,
  evidence_id uuid references public.evidence_items (id) on delete set null,
  source_id uuid references public.research_sources (id) on delete set null,
  claim_id uuid references public.product_claims (id) on delete set null,
  citation_label text,
  created_at timestamptz not null default now(),
  check (evidence_id is not null or source_id is not null or claim_id is not null)
);

-- ============ Reviews (bind to a specific version) ============
create table public.content_reviews (
  id uuid primary key default gen_random_uuid(),
  content_version_id uuid not null references public.content_versions (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete restrict,
  decision public.review_decision not null,
  notes text,
  checklist jsonb,                            -- structured review checklist results
  created_at timestamptz not null default now(),
  unique (content_version_id, reviewer_id)
);

-- ============ Publication records (audit trail of what went live) ============
create table public.publication_records (
  id uuid primary key default gen_random_uuid(),
  content_item_id uuid not null references public.content_items (id) on delete cascade,
  content_version_id uuid not null references public.content_versions (id) on delete restrict,
  published_by uuid references public.profiles (id) on delete set null,
  published_at timestamptz not null default now(),
  unpublished_at timestamptz,
  unpublished_by uuid references public.profiles (id) on delete set null,
  reason text
);

create index publication_records_item_idx on public.publication_records (content_item_id, published_at desc);

-- ============ Redirects (slug changes without breaking links) ============
create table public.content_redirects (
  id uuid primary key default gen_random_uuid(),
  content_item_id uuid not null references public.content_items (id) on delete cascade,
  old_slug text not null,
  created_at timestamptz not null default now(),
  unique (content_item_id, old_slug)
);

create trigger content_items_updated_at before update on public.content_items
  for each row execute function public.set_updated_at();
create trigger content_versions_updated_at before update on public.content_versions
  for each row execute function public.set_updated_at();
