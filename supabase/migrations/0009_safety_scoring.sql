-- 0009: product safety + editorial/commercial scoring (SPEC-03 §11, §12, §24)
-- Safety flags can block publication; editorial and commercial scores are
-- fully separate — commission data can never influence editorial scores.

-- The 0001 placeholder `product_scores` table is superseded by the rubric /
-- assessment model below — dropped here (no data existed).
drop table if exists public.product_scores;

create type public.safety_concern_type as enum (
  'choking_hazard', 'toxic_material', 'sharp_edges', 'electrical',
  'entrapment', 'recall', 'injury_report', 'other'
);
create type public.severity_level as enum ('low', 'medium', 'high', 'critical');
create type public.safety_verification as enum ('unverified', 'under_review', 'confirmed', 'dismissed');
create type public.safety_resolution as enum ('open', 'mitigated', 'resolved', 'accepted_risk', 'false_positive');
create type public.rubric_status as enum ('draft', 'active', 'retired');
create type public.assessment_kind as enum ('editorial', 'commercial');
create type public.assessment_status as enum ('draft', 'in_progress', 'complete', 'superseded');

-- ============ Safety ============
create table public.product_safety_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete cascade,
  reviewer_id uuid references public.profiles (id) on delete set null,
  humane_training_evaluated boolean,           -- required for training products
  humane_training_notes text,
  overall_status public.safety_review_status not null default 'in_review',
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_safety_flags (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete cascade,
  concern_type public.safety_concern_type not null,
  severity public.severity_level not null,
  title text not null,
  description text,
  affected_identifiers jsonb,                  -- [{type, value}]
  geographic_scope jsonb,                       -- {countries:[], note}
  evidence_id uuid references public.evidence_items (id) on delete set null,
  verification_status public.safety_verification not null default 'unverified',
  resolution_status public.safety_resolution not null default 'open',
  raised_by uuid references public.profiles (id) on delete set null,
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index product_safety_flags_product_idx on public.product_safety_flags (product_id, resolution_status);
-- Fast lookup for the publication gate.
create index product_safety_flags_blocker_idx on public.product_safety_flags (product_id)
  where severity = 'critical' and resolution_status = 'open'
    and verification_status in ('unverified', 'under_review', 'confirmed');

create table public.product_recall_records (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  recall_authority text not null,              -- e.g. 'CPSC', 'FDA', 'manufacturer'
  recall_reference text,                       -- official recall ID/URL
  recall_date date,
  scope_description text,
  affected_markets uuid[] ,
  source_url text,
  verification_status public.safety_verification not null default 'unverified',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger product_safety_reviews_updated_at before update on public.product_safety_reviews
  for each row execute function public.set_updated_at();
create trigger product_safety_flags_updated_at before update on public.product_safety_flags
  for each row execute function public.set_updated_at();
create trigger product_recall_records_updated_at before update on public.product_recall_records
  for each row execute function public.set_updated_at();

-- ============ Scoring rubrics ============
create table public.scoring_rubrics (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,                    -- 'physical-product-v1', ...
  name text not null,
  applies_to_product_type public.product_type,
  applies_to_channel text,                     -- 'affiliate', 'direct', 'any'
  status public.rubric_status not null default 'draft',
  version int not null default 1,
  effective_from date,
  effective_to date,
  notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (key, version)
);

create table public.scoring_criteria (
  id uuid primary key default gen_random_uuid(),
  rubric_id uuid not null references public.scoring_rubrics (id) on delete cascade,
  key text not null,                           -- 'safety', 'durability', ...
  name text not null,
  description text,
  weight_pct numeric(5,2) not null check (weight_pct >= 0 and weight_pct <= 100),
  max_score numeric(4,1) not null default 10 check (max_score > 0),
  sort_order int not null default 0,
  unique (rubric_id, key)
);

-- Weights per rubric must sum to 100 (validated by trigger below).
create or replace function public.scoring_rubric_weights_valid()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  total numeric;
begin
  select coalesce(sum(weight_pct), 0) into total
  from public.scoring_criteria where rubric_id = coalesce(new.rubric_id, old.rubric_id);
  if total <> 100 then
    raise exception 'scoring rubric % weights must sum to 100 (got %)',
      coalesce(new.rubric_id, old.rubric_id), total;
  end if;
  return coalesce(new, old);
end;
$$;

create constraint trigger scoring_criteria_weights_check
  after insert or update or delete on public.scoring_criteria
  deferrable initially deferred
  for each row execute function public.scoring_rubric_weights_valid();

revoke all on function public.scoring_rubric_weights_valid() from public, anon, authenticated;

-- ============ Assessments (editorial vs commercial — never mixed) ============
create table public.editorial_assessments (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  rubric_id uuid not null references public.scoring_rubrics (id) on delete restrict,
  rubric_version int not null,
  status public.assessment_status not null default 'draft',
  overall_score numeric(4,1) check (overall_score is null or (overall_score >= 0 and overall_score <= 10)),
  evidence_sufficient boolean not null default false,  -- insufficient → unrated
  assessed_by uuid references public.profiles (id) on delete set null,
  assessed_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.editorial_assessment_scores (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.editorial_assessments (id) on delete cascade,
  criterion_id uuid not null references public.scoring_criteria (id) on delete restrict,
  score numeric(4,1) not null check (score >= 0 and score <= 10),
  notes text,
  evidence_ids uuid[],                          -- evidence_items.id references
  unique (assessment_id, criterion_id)
);

create table public.commercial_assessments (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  rubric_id uuid not null references public.scoring_rubrics (id) on delete restrict,
  rubric_version int not null,
  status public.assessment_status not null default 'draft',
  overall_score numeric(4,1) check (overall_score is null or (overall_score >= 0 and overall_score <= 10)),
  evidence_sufficient boolean not null default false,
  assessed_by uuid references public.profiles (id) on delete set null,
  assessed_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.commercial_assessment_scores (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.commercial_assessments (id) on delete cascade,
  criterion_id uuid not null references public.scoring_criteria (id) on delete restrict,
  score numeric(4,1) not null check (score >= 0 and score <= 10),
  notes text,
  unique (assessment_id, criterion_id)
);

create index editorial_assessments_product_idx on public.editorial_assessments (product_id, status);
create index commercial_assessments_product_idx on public.commercial_assessments (product_id, status);

create trigger editorial_assessments_updated_at before update on public.editorial_assessments
  for each row execute function public.set_updated_at();
create trigger commercial_assessments_updated_at before update on public.commercial_assessments
  for each row execute function public.set_updated_at();
create trigger scoring_rubrics_updated_at before update on public.scoring_rubrics
  for each row execute function public.set_updated_at();
