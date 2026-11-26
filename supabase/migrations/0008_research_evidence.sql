-- 0008: research sources and evidence foundation (SPEC-03 §10, §24)
-- Provenance-first: every claim traces to evidence items which trace to
-- source documents/snapshots. No scraping, no AI research, no storing
-- unauthorized full copies of third-party content.

create type public.source_type as enum (
  'manufacturer', 'official_merchant', 'government', 'professional_association',
  'scientific_research', 'editorial_publication', 'customer_feedback',
  'affiliate_feed', 'internal_hands_on', 'other'
);
create type public.reliability_class as enum ('primary', 'secondary', 'tertiary', 'unverified');
create type public.verification_status as enum ('unverified', 'verified', 'failed', 'expired');
create type public.claim_category as enum (
  'safety', 'durability', 'performance', 'dimensions', 'materials',
  'compatibility', 'price_value', 'availability', 'other'
);
create type public.claim_status as enum (
  'unverified', 'supported', 'disputed', 'contradicted', 'outdated', 'rejected'
);
create type public.research_task_status as enum ('queued', 'assigned', 'in_progress', 'blocked', 'complete', 'cancelled');
create type public.run_status as enum ('queued', 'running', 'completed', 'failed', 'cancelled');

-- ============ Sources ============
create table public.research_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text,
  publisher text,
  source_type public.source_type not null,
  reliability_class public.reliability_class not null default 'unverified',
  usage_permission text,                      -- what we're allowed to do with it
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.source_documents (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.research_sources (id) on delete cascade,
  title text,
  canonical_url text,
  publication_date date,
  retrieved_at timestamptz,
  content_hash text,                          -- sha256 of retrieved content
  storage_path text,                          -- private bucket only, if stored
  excerpt text,                               -- short permitted excerpt only
  permission_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.source_snapshots (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.source_documents (id) on delete cascade,
  snapshot_at timestamptz not null default now(),
  content_hash text not null,
  changed_fields jsonb,                       -- diff summary vs prior snapshot
  retrieved_by uuid references public.profiles (id) on delete set null,
  note text
);

create index source_snapshots_document_idx on public.source_snapshots (document_id, snapshot_at desc);

-- ============ Research runs & tasks ============
create table public.research_runs (
  id uuid primary key default gen_random_uuid(),
  subject_type text not null,                 -- 'product', 'brand', 'category'
  subject_id uuid not null,
  status public.run_status not null default 'queued',
  initiated_by uuid references public.profiles (id) on delete set null,
  started_at timestamptz,
  completed_at timestamptz,
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.research_tasks (
  id uuid primary key default gen_random_uuid(),
  run_id uuid references public.research_runs (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  task_type text not null,                    -- 'spec_verification', 'safety_check', ...
  status public.research_task_status not null default 'queued',
  assigned_to uuid references public.profiles (id) on delete set null,
  priority int not null default 0,
  due_at timestamptz,
  outcome text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index research_tasks_assignee_idx on public.research_tasks (assigned_to, status);
create trigger research_tasks_updated_at before update on public.research_tasks
  for each row execute function public.set_updated_at();

-- ============ Evidence ============
create table public.evidence_items (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.source_documents (id) on delete set null,
  source_id uuid references public.research_sources (id) on delete set null,
  product_id uuid references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete cascade,
  evidence_type text not null,                -- 'spec_sheet', 'study', 'review', 'photo', ...
  locator text,                               -- page/section/timestamp reference
  excerpt text,                               -- short permitted excerpt only
  content_hash text,
  reliability_class public.reliability_class not null default 'unverified',
  collected_by uuid references public.profiles (id) on delete set null,
  collected_at timestamptz not null default now(),
  notes text,
  check (document_id is not null or source_id is not null or collected_by is not null)
);

create index evidence_items_product_idx on public.evidence_items (product_id);
create index evidence_items_source_idx on public.evidence_items (source_id);

-- ============ Product claims ============
create table public.product_claims (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete cascade,
  claim_text text not null,
  claim_category public.claim_category not null,
  claim_status public.claim_status not null default 'unverified',
  confidence numeric(3,2) check (confidence is null or (confidence >= 0 and confidence <= 1)),
  review_due_at date,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  conflicting_evidence_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.claim_evidence (
  claim_id uuid not null references public.product_claims (id) on delete cascade,
  evidence_id uuid not null references public.evidence_items (id) on delete cascade,
  stance public.claim_status not null default 'supported',  -- does this evidence support/dispute?
  note text,
  primary key (claim_id, evidence_id)
);

create index product_claims_product_idx on public.product_claims (product_id, claim_status);
create trigger product_claims_updated_at before update on public.product_claims
  for each row execute function public.set_updated_at();
create trigger research_sources_updated_at before update on public.research_sources
  for each row execute function public.set_updated_at();
create trigger source_documents_updated_at before update on public.source_documents
  for each row execute function public.set_updated_at();
create trigger research_runs_updated_at before update on public.research_runs
  for each row execute function public.set_updated_at();
