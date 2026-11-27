-- 0020: SPEC-05 product assessments + SPEC-05A controlled media generation
-- Forward-only. Adds:
--   1. product_assessment_profiles — structured editorial fields bound to a
--      specific content_version (frozen once the version is approved+)
--   2. public_product_assessments / _citations / _score_breakdown views
--   3. media_generation_assets + lifecycle functions (generation disabled
--      by default; budget fails closed at $0)
--   4. 'media.generate' permission + 'image_generation' ai_operation value
--
-- All publication safety stays in SQL: public views re-check product gates,
-- approved review of the exact published version, and a live publication
-- record — identical rules to publish_content_item()/public_content.

-- ============ 1. Structured assessment profile ============
-- One row per content_version. Editable only while the version is still in
-- a pre-approval workflow state; frozen thereafter (trigger below).

create table public.product_assessment_profiles (
  id uuid primary key default gen_random_uuid(),
  content_version_id uuid not null unique
    references public.content_versions (id) on delete cascade,
  verdict text,
  assessment_summary text,
  -- Each entry: {"text": "...", "basis": "evidence"|"interpretation"}.
  -- 'evidence' requires supporting citations on the version; 'interpretation'
  -- is clearly labelled editorial judgement (SPEC-05 §3.6/§4.3).
  key_benefits jsonb not null default '[]'::jsonb,
  trade_offs jsonb not null default '[]'::jsonb,
  best_suited_for jsonb not null default '[]'::jsonb,
  important_considerations jsonb not null default '[]'::jsonb,
  safety_notes text,
  evidence_confidence text check (evidence_confidence in ('limited','moderate','strong')),
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(key_benefits) = 'array'),
  check (jsonb_typeof(trade_offs) = 'array'),
  check (jsonb_typeof(best_suited_for) = 'array'),
  check (jsonb_typeof(important_considerations) = 'array')
);

create index product_assessment_profiles_version_idx
  on public.product_assessment_profiles (content_version_id);
create trigger product_assessment_profiles_updated_at
  before update on public.product_assessment_profiles
  for each row execute function public.set_updated_at();

-- Freeze once the version reaches an approval-bound state. Mirrors the
-- content_versions immutability rule: corrections need a new version.
create or replace function public.assessment_profile_frozen()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status public.content_workflow;
begin
  select status into v_status
  from public.content_versions
  where id = coalesce(new.content_version_id, old.content_version_id);
  if v_status in ('approved', 'published', 'archived') then
    raise exception 'assessment profile is frozen once the content version is approved';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger product_assessment_profiles_frozen_trg
  before insert or update or delete on public.product_assessment_profiles
  for each row execute function public.assessment_profile_frozen();
revoke all on function public.assessment_profile_frozen() from public, anon, authenticated;

alter table public.product_assessment_profiles enable row level security;
revoke all on public.product_assessment_profiles from anon;
grant select, insert, update, delete on public.product_assessment_profiles to authenticated;

create policy "assessment profiles: staff read"
  on public.product_assessment_profiles for select to authenticated
  using (public.has_permission('editorial.write')
      or public.has_permission('editorial.assess')
      or public.has_permission('editorial.review'));
create policy "assessment profiles: staff write"
  on public.product_assessment_profiles for insert to authenticated
  with check (public.has_permission('editorial.write')
           or public.has_permission('editorial.assess'));
create policy "assessment profiles: staff update"
  on public.product_assessment_profiles for update to authenticated
  using (public.has_permission('editorial.write')
      or public.has_permission('editorial.assess'))
  with check (public.has_permission('editorial.write')
           or public.has_permission('editorial.assess'));
create policy "assessment profiles: staff delete"
  on public.product_assessment_profiles for delete to authenticated
  using (public.has_permission('editorial.write')
      or public.has_permission('editorial.assess'));

-- ============ 2. Public assessment projections ============
-- A product assessment is a published content_items(kind='product_assessment')
-- whose PUBLISHED version is linked to the product (role 'subject'). Every
-- gate is re-checked in the view so drafts can never leak.

create or replace view public.public_product_assessments
with (security_barrier = true) as
select
  p.id as product_id,
  ci.id as content_item_id,
  ci.slug as content_slug,
  ci.title,
  cv.id as version_id,
  cv.version_number,
  cv.body_markdown,
  cv.excerpt,
  ci.first_published_at,
  ci.last_substantive_update_at,
  pap.verdict,
  pap.assessment_summary,
  pap.key_benefits,
  pap.trade_offs,
  pap.best_suited_for,
  pap.important_considerations,
  pap.safety_notes,
  pap.evidence_confidence
from public.content_items ci
join public.content_versions cv
  on cv.id = ci.published_version_id and cv.status = 'published'
join public.content_products cp
  on cp.content_version_id = cv.id and cp.role = 'subject'
join public.products p on p.id = cp.product_id
left join public.product_assessment_profiles pap
  on pap.content_version_id = cv.id
where ci.kind = 'product_assessment'
  and ci.workflow_status = 'published'
  and p.editorial_status = 'published'
  and p.lifecycle_status = 'active'
  and p.safety_review_status = 'cleared'
  and not exists (
    select 1 from public.product_safety_flags f
    where f.product_id = p.id and f.severity = 'critical'
      and f.resolution_status = 'open'
      and f.verification_status in ('unverified','under_review','confirmed')
  )
  -- the exact published version must carry an approving review
  and exists (
    select 1 from public.content_reviews r
    where r.content_version_id = cv.id and r.decision = 'approved'
  )
  -- and a live (not unpublished) publication record for that version
  and exists (
    select 1 from public.publication_records pr
    where pr.content_item_id = ci.id
      and pr.content_version_id = cv.id
      and pr.unpublished_at is null
  );

comment on view public.public_product_assessments is
  'SPEC-05: published product_assessment content + structured profile for eligible products only.';

-- Safe citation references for the published assessment version.
-- Exposes labels, kinds and public-safe source/claim descriptors only —
-- never private documents, excerpts or reviewer notes.
create or replace view public.public_product_assessment_citations
with (security_barrier = true) as
select
  p.id as product_id,
  cv.id as version_id,
  cct.id as citation_id,
  cct.citation_label,
  case
    when cct.claim_id is not null then 'claim'
    when cct.evidence_id is not null then 'evidence'
    else 'source'
  end as citation_kind,
  cl.claim_text,
  cl.claim_category,
  cl.claim_status,
  rs.name as source_name,
  rs.source_type
from public.content_citations cct
join public.content_versions cv on cv.id = cct.content_version_id
join public.content_items ci on ci.id = cv.content_item_id
join public.content_products cp
  on cp.content_version_id = cv.id and cp.role = 'subject'
join public.products p on p.id = cp.product_id
left join public.product_claims cl on cl.id = cct.claim_id
left join public.evidence_items ev on ev.id = cct.evidence_id
left join public.source_documents sd on sd.id = ev.document_id
left join public.research_sources rs
  on rs.id = coalesce(cct.source_id, ev.source_id, sd.source_id)
where ci.kind = 'product_assessment'
  and ci.workflow_status = 'published'
  and ci.published_version_id = cv.id
  and cv.status = 'published'
  and p.editorial_status = 'published'
  and p.lifecycle_status = 'active'
  and p.safety_review_status = 'cleared'
  and not exists (
    select 1 from public.product_safety_flags f
    where f.product_id = p.id and f.severity = 'critical'
      and f.resolution_status = 'open'
      and f.verification_status in ('unverified','under_review','confirmed')
  )
  and exists (
    select 1 from public.content_reviews r
    where r.content_version_id = cv.id and r.decision = 'approved'
  )
  and exists (
    select 1 from public.publication_records pr
    where pr.content_item_id = ci.id
      and pr.content_version_id = cv.id
      and pr.unpublished_at is null
  );

comment on view public.public_product_assessment_citations is
  'SPEC-05 §4.3: minimal public citation references for published assessments.';

-- Per-criterion score breakdown for the SAME latest complete assessment the
-- catalogue card uses (evidence_sufficient gate preserved). Internal notes
-- and evidence id lists are never exposed.
create or replace view public.public_product_score_breakdown
with (security_barrier = true) as
select
  p.id as product_id,
  ea.id as assessment_id,
  sc.key as criterion_key,
  sc.name as criterion_name,
  sc.weight_pct,
  s.score,
  ea.assessed_at
from public.products p
join lateral (
  select a.id, a.assessed_at
  from public.editorial_assessments a
  where a.product_id = p.id and a.status = 'complete' and a.evidence_sufficient
  order by a.assessed_at desc nulls last, a.created_at desc
  limit 1
) ea on true
join public.editorial_assessment_scores s on s.assessment_id = ea.id
join public.scoring_criteria sc on sc.id = s.criterion_id
join public.scoring_rubrics r on r.id = sc.rubric_id and r.status = 'active'
where p.editorial_status = 'published'
  and p.lifecycle_status = 'active'
  and p.safety_review_status = 'cleared'
  and not exists (
    select 1 from public.product_safety_flags f
    where f.product_id = p.id and f.severity = 'critical'
      and f.resolution_status = 'open'
      and f.verification_status in ('unverified','under_review','confirmed')
  );

comment on view public.public_product_score_breakdown is
  'SPEC-05 §3.4: criterion-level scores for evidence-sufficient assessments only.';

grant select on public.public_product_assessments to anon, authenticated;
grant select on public.public_product_assessment_citations to anon, authenticated;
grant select on public.public_product_score_breakdown to anon, authenticated;

-- ============ 3. SPEC-05A media generation assets ============

alter type public.ai_operation add value if not exists 'image_generation';

create type public.media_asset_status as enum (
  'requested', 'generating', 'staged', 'awaiting_review',
  'approved', 'rejected', 'published', 'failed'
);
create type public.media_asset_category as enum (
  'lifestyle', 'category', 'mascot', 'editorial_illustration'
);
create type public.media_asset_source as enum ('ai_generated', 'manual_upload');

create table public.media_generation_assets (
  id uuid primary key default gen_random_uuid(),
  category public.media_asset_category not null,
  status public.media_asset_status not null default 'requested',
  source public.media_asset_source not null default 'ai_generated',
  -- staff-only prompt provenance (never exposed publicly)
  prompt_text text,
  prompt_version text,
  provider text,
  model text,
  request_settings jsonb,
  idempotency_key text unique,
  -- private staging location (set when generation/upload completes)
  staging_bucket text,
  staging_path text,
  -- public location (set only by publish_media_asset)
  public_bucket text,
  public_path text,
  content_hash text,
  mime_type text,
  byte_size bigint check (byte_size is null or byte_size > 0),
  width_px int check (width_px is null or width_px > 0),
  height_px int check (height_px is null or height_px > 0),
  estimated_cost_minor bigint check (estimated_cost_minor is null or estimated_cost_minor >= 0),
  actual_cost_minor bigint check (actual_cost_minor is null or actual_cost_minor >= 0),
  currency char(3) not null default 'USD',
  license_provenance text,
  intended_placement text,
  alt_text text,
  attribution text,
  error_class text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text,
  published_by uuid references public.profiles (id) on delete set null,
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index media_assets_status_idx on public.media_generation_assets (status, created_at desc);
create index media_assets_category_idx on public.media_generation_assets (category);
create trigger media_generation_assets_updated_at
  before update on public.media_generation_assets
  for each row execute function public.set_updated_at();

alter table public.media_generation_assets enable row level security;
revoke all on public.media_generation_assets from anon, authenticated;
grant select on public.media_generation_assets to authenticated;

create policy "media assets: staff read"
  on public.media_generation_assets for select to authenticated
  using (public.has_permission('media.manage')
      or public.has_permission('media.approve'));

-- Status/review/publication columns are writable ONLY through the
-- transition functions below (SPEC-03 column-grant convention).
revoke insert, update, delete on public.media_generation_assets from authenticated;
grant insert (
  category, source, prompt_text, prompt_version, provider, model,
  request_settings, idempotency_key, intended_placement, alt_text,
  attribution, license_provenance, created_by
) on public.media_generation_assets to authenticated;
grant update (
  category, prompt_text, prompt_version, provider, model, request_settings,
  idempotency_key, staging_bucket, staging_path, content_hash, mime_type,
  byte_size, width_px, height_px, estimated_cost_minor, actual_cost_minor,
  currency, license_provenance, intended_placement, alt_text, attribution,
  error_class, created_by
) on public.media_generation_assets to authenticated;
grant delete on public.media_generation_assets to authenticated;

create policy "media assets: staff insert"
  on public.media_generation_assets for insert to authenticated
  with check (public.has_permission('media.manage')
           or public.has_permission('media.generate'));
create policy "media assets: staff update"
  on public.media_generation_assets for update to authenticated
  using (public.has_permission('media.manage'))
  with check (public.has_permission('media.manage'));
create policy "media assets: staff delete"
  on public.media_generation_assets for delete to authenticated
  using (public.has_permission('media.manage')
     and status not in ('approved', 'published'));

-- ============ 4. Lifecycle transition functions ============
-- All SECURITY DEFINER, fixed search_path, permission re-checked,
-- audit-logged. Status columns are not directly writable (column grants).

-- requested → generating. No generic transition function exists: every
-- other edge is a dedicated function so review/publication cannot be
-- bypassed by arbitrary status writes (column grants already prevent
-- direct UPDATE of status).
create or replace function public.media_asset_begin_generation(p_asset_id uuid)
returns public.media_generation_assets
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.media_generation_assets;
begin
  if not (public.is_service_role()
          or public.has_permission('media.manage')
          or public.has_permission('media.generate')) then
    raise exception 'forbidden: media.manage or media.generate required';
  end if;
  update public.media_generation_assets
  set status = 'generating'
  where id = p_asset_id and status = 'requested'
  returning * into v_row;
  if not found then
    raise exception 'asset is not in requested state (idempotent re-entry rejected)';
  end if;
  perform public.write_audit_event(
    'media.asset.transition', 'media_generation_asset', p_asset_id,
    jsonb_build_object('to', 'generating'));
  return v_row;
end;
$$;

create or replace function public.media_asset_mark_staged(
  p_asset_id uuid,
  p_staging_bucket text,
  p_staging_path text,
  p_content_hash text,
  p_mime_type text,
  p_byte_size bigint,
  p_width_px int,
  p_height_px int,
  p_actual_cost_minor bigint default null
)
returns public.media_generation_assets
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.media_generation_assets;
begin
  if not (public.is_service_role() or public.has_permission('media.manage')) then
    raise exception 'forbidden: media.manage required';
  end if;
  update public.media_generation_assets
  set staging_bucket = p_staging_bucket,
      staging_path = p_staging_path,
      content_hash = p_content_hash,
      mime_type = p_mime_type,
      byte_size = p_byte_size,
      width_px = p_width_px,
      height_px = p_height_px,
      actual_cost_minor = p_actual_cost_minor,
      status = 'staged'
  where id = p_asset_id and status = 'generating'
  returning * into v_row;
  if not found then
    raise exception 'asset is not in generating state';
  end if;
  perform public.write_audit_event(
    'media.asset.staged', 'media_generation_asset', p_asset_id, '{}'::jsonb);
  return v_row;
end;
$$;

-- staged → awaiting_review (explicit human hand-off into the review queue)
create or replace function public.media_asset_submit_for_review(p_asset_id uuid)
returns public.media_generation_assets
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.media_generation_assets;
begin
  if not (public.is_service_role() or public.has_permission('media.manage')) then
    raise exception 'forbidden: media.manage required';
  end if;
  update public.media_generation_assets
  set status = 'awaiting_review'
  where id = p_asset_id and status = 'staged'
    and staging_bucket is not null and staging_path is not null
  returning * into v_row;
  if not found then
    raise exception 'asset is not staged with content';
  end if;
  perform public.write_audit_event(
    'media.asset.submit_review', 'media_generation_asset', p_asset_id, '{}'::jsonb);
  return v_row;
end;
$$;

create or replace function public.media_asset_mark_failed(p_asset_id uuid, p_error_class text)
returns public.media_generation_assets
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.media_generation_assets;
begin
  if not (public.is_service_role() or public.has_permission('media.manage')) then
    raise exception 'forbidden: media.manage required';
  end if;
  update public.media_generation_assets
  set status = 'failed', error_class = left(coalesce(p_error_class, 'unknown'), 120)
  where id = p_asset_id and status in ('requested','generating')
  returning * into v_row;
  if not found then raise exception 'asset cannot transition to failed'; end if;
  return v_row;
end;
$$;

-- Human review: awaiting_review → approved | rejected. Reviewer identity
-- is bound to auth.uid() (SPEC-03 convention).
create or replace function public.review_media_asset(
  p_asset_id uuid,
  p_decision public.review_decision,
  p_reason text default null
)
returns public.media_generation_assets
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.media_generation_assets;
begin
  if not (public.is_service_role() or public.has_permission('media.approve')) then
    raise exception 'forbidden: media.approve required';
  end if;
  if p_decision not in ('approved','rejected') then
    raise exception 'decision must be approved or rejected';
  end if;
  if p_decision = 'rejected' and coalesce(btrim(p_reason), '') = '' then
    raise exception 'rejection reason is required';
  end if;
  update public.media_generation_assets
  set status = case p_decision when 'approved' then 'approved'::public.media_asset_status
                               else 'rejected'::public.media_asset_status end,
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      rejection_reason = case when p_decision = 'rejected' then p_reason else null end
  where id = p_asset_id and status = 'awaiting_review'
  returning * into v_row;
  if not found then raise exception 'asset is not awaiting review'; end if;
  perform public.write_audit_event(
    'media.asset.review', 'media_generation_asset', p_asset_id,
    jsonb_build_object('decision', p_decision::text, 'reason', p_reason));
  return v_row;
end;
$$;

-- Publication marker: approved → published. The API route performs the
-- actual storage copy (staging → public bucket) BEFORE calling this and
-- deletes the copy if this fails — approval alone never exposes an asset.
create or replace function public.publish_media_asset(
  p_asset_id uuid,
  p_public_bucket text,
  p_public_path text
)
returns public.media_generation_assets
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.media_generation_assets;
begin
  if not (public.is_service_role() or public.has_permission('media.approve')) then
    raise exception 'forbidden: media.approve required';
  end if;
  if p_public_bucket not in ('product-media', 'editorial-media')
     or p_public_path is null or btrim(p_public_path) = '' then
    raise exception 'publication target must be a public media bucket with a path';
  end if;
  update public.media_generation_assets
  set status = 'published',
      published_by = auth.uid(),
      published_at = now(),
      public_bucket = p_public_bucket,
      public_path = p_public_path
  where id = p_asset_id and status = 'approved'
    and staging_bucket is not null and staging_path is not null
  returning * into v_row;
  if not found then
    raise exception 'asset is not approved with staged content';
  end if;
  perform public.write_audit_event(
    'media.asset.publish', 'media_generation_asset', p_asset_id,
    jsonb_build_object('public_bucket', p_public_bucket));
  return v_row;
end;
$$;

-- ============ 5. Atomic budget reservation ============
-- Reserves estimated cost by inserting a pending ai_usage_events row under
-- an advisory lock, so concurrent requests cannot exceed configured caps.
-- Scope 'operation:image_generation', periods daily+monthly, limits live in
-- ai_budget_limits. Fails closed: no limit row → deny (generation disabled).

create or replace function public.media_generation_budget_allows(
  p_estimated_cost_minor bigint
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit record;
  v_spent bigint;
begin
  if not (public.is_service_role() or public.has_permission('media.manage')
          or public.has_permission('media.generate')) then
    raise exception 'forbidden: media.manage or media.generate required';
  end if;
  if p_estimated_cost_minor is null or p_estimated_cost_minor < 0 then
    return false;
  end if;
  for v_limit in
    select * from public.ai_budget_limits
    where scope = 'operation:image_generation' and is_active
  loop
    perform pg_advisory_xact_lock(hashtext('image_generation:' || v_limit.period));
    select coalesce(sum(coalesce(e.actual_cost_minor, e.estimated_cost_minor)), 0)
      into v_spent
    from public.ai_usage_events e
    where e.operation = 'image_generation'
      and e.request_status in ('pending','succeeded')
      and e.created_at >= case v_limit.period
        when 'daily' then date_trunc('day', now())
        else date_trunc('month', now()) end;
    if v_spent + p_estimated_cost_minor > v_limit.max_cost_minor then
      return false;
    end if;
  end loop;
  -- No active limit rows → generation budget is not configured → deny.
  if not exists (select 1 from public.ai_budget_limits
                 where scope = 'operation:image_generation' and is_active) then
    return false;
  end if;
  return true;
end;
$$;

-- Insert the reservation row. Returns the usage event id.
create or replace function public.media_generation_budget_reserve(
  p_estimated_cost_minor bigint,
  p_currency char(3) default 'USD'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if not public.media_generation_budget_allows(p_estimated_cost_minor) then
    raise exception 'image generation budget exceeded or not configured';
  end if;
  insert into public.ai_usage_events
    (operation, request_status, estimated_cost_minor, currency)
  values ('image_generation', 'pending', p_estimated_cost_minor, p_currency)
  returning id into v_id;
  return v_id;
end;
$$;

-- Reconcile a reservation after the provider call.
create or replace function public.media_generation_budget_reconcile(
  p_usage_event_id uuid,
  p_status public.ai_request_status,
  p_actual_cost_minor bigint default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (public.is_service_role() or public.has_permission('media.manage')
          or public.has_permission('media.generate')) then
    raise exception 'forbidden: media.manage or media.generate required';
  end if;
  update public.ai_usage_events
  set request_status = p_status,
      actual_cost_minor = p_actual_cost_minor
  where id = p_usage_event_id and operation = 'image_generation';
end;
$$;

-- ============ 6. Permission + budget seed ============

insert into public.permissions (key, name, description, group_name) values
  ('media.generate', 'Trigger controlled image generation', 'Trigger controlled image generation', 'media')
on conflict (key) do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key = 'media.generate'
where r.key in ('super_admin', 'admin')
on conflict do nothing;

-- Generation budget: $0/month by default → every reservation fails closed
-- until an admin deliberately raises ai_budget_limits.
insert into public.ai_budget_limits (scope, period, max_cost_minor, currency, is_active)
values ('operation:image_generation', 'monthly', 0, 'USD', true)
on conflict (scope, period) do nothing;

-- ============ 7. Function grants ============

revoke all on function public.media_asset_begin_generation(uuid) from public, anon;
revoke all on function public.media_asset_mark_staged(uuid, text, text, text, text, bigint, int, int, bigint) from public, anon;
revoke all on function public.media_asset_mark_failed(uuid, text) from public, anon;
revoke all on function public.media_asset_submit_for_review(uuid) from public, anon;
revoke all on function public.review_media_asset(uuid, public.review_decision, text) from public, anon;
revoke all on function public.publish_media_asset(uuid, text, text) from public, anon;
revoke all on function public.media_generation_budget_allows(bigint) from public, anon;
revoke all on function public.media_generation_budget_reserve(bigint, char) from public, anon;
revoke all on function public.media_generation_budget_reconcile(uuid, public.ai_request_status, bigint) from public, anon;

grant execute on function public.media_asset_begin_generation(uuid) to authenticated, service_role;
grant execute on function public.media_asset_mark_staged(uuid, text, text, text, text, bigint, int, int, bigint) to authenticated, service_role;
grant execute on function public.media_asset_mark_failed(uuid, text) to authenticated, service_role;
grant execute on function public.media_asset_submit_for_review(uuid) to authenticated, service_role;
grant execute on function public.review_media_asset(uuid, public.review_decision, text) to authenticated, service_role;
grant execute on function public.publish_media_asset(uuid, text, text) to authenticated, service_role;
grant execute on function public.media_generation_budget_allows(bigint) to authenticated, service_role;
grant execute on function public.media_generation_budget_reserve(bigint, char) to authenticated, service_role;
grant execute on function public.media_generation_budget_reconcile(uuid, public.ai_request_status, bigint) to authenticated, service_role;

-- ============ 8. Latent bug fix: published version status ============
-- publish_content_item() never set content_versions.status='published', so
-- public_content (and the SPEC-05 assessment views) could never return rows.
-- Forward-only correction: publish now marks the version 'published' and
-- unpublish restores it to 'approved' so re-publish still works.

create or replace function public.publish_content_item(p_item_id uuid, p_version_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item record;
  v_version record;
begin
  if not (public.is_service_role() or public.has_permission('content.publish')) then
    raise exception 'forbidden: content.publish permission required';
  end if;

  select * into v_item from public.content_items where id = p_item_id for update;
  if not found then raise exception 'content item not found'; end if;
  if v_item.workflow_status = 'archived' then
    raise exception 'cannot publish an archived content item';
  end if;

  select * into v_version from public.content_versions
  where id = p_version_id and content_item_id = p_item_id;
  if not found then raise exception 'version does not belong to content item'; end if;
  if v_version.status <> 'approved' then
    raise exception 'only approved content versions can be published';
  end if;

  if not exists (
    select 1 from public.content_reviews r
    where r.content_version_id = p_version_id and r.decision = 'approved'
  ) then
    raise exception 'version lacks an approving review';
  end if;

  update public.content_items
  set workflow_status = 'published',
      published_version_id = p_version_id,
      first_published_at = coalesce(first_published_at, now()),
      last_substantive_update_at = now()
  where id = p_item_id;

  update public.content_versions
  set status = 'published'
  where id = p_version_id;

  insert into public.publication_records (content_item_id, content_version_id, published_by)
  values (p_item_id, p_version_id, auth.uid());

  perform public.write_audit_event(
    'content.publish', 'content_item', p_item_id,
    jsonb_build_object('version_id', p_version_id, 'kind', v_item.kind)
  );
  return p_version_id;
end;
$$;

create or replace function public.unpublish_content_item(p_item_id uuid, p_reason text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_version uuid;
begin
  if not (public.is_service_role() or public.has_permission('content.publish')) then
    raise exception 'forbidden: content.publish permission required';
  end if;

  select published_version_id into v_version
  from public.content_items where id = p_item_id for update;
  if not found then raise exception 'content item not found'; end if;
  if v_version is null then raise exception 'content item is not published'; end if;

  update public.content_items
  set workflow_status = 'approved'
  where id = p_item_id;

  update public.content_versions
  set status = 'approved'
  where id = v_version and status = 'published';

  update public.publication_records
  set unpublished_at = now(), unpublished_by = auth.uid(), reason = p_reason
  where content_item_id = p_item_id and unpublished_at is null;

  perform public.write_audit_event(
    'content.unpublish', 'content_item', p_item_id,
    jsonb_build_object('version_id', v_version, 'reason', p_reason)
  );
  return p_item_id;
end;
$$;

revoke all on function public.publish_content_item(uuid, uuid) from public, anon;
grant execute on function public.publish_content_item(uuid, uuid) to authenticated, service_role;
revoke all on function public.unpublish_content_item(uuid, text) from public, anon;
grant execute on function public.unpublish_content_item(uuid, text) to authenticated, service_role;

-- ============ 9. Latent bug fix: ai_budget_limits.updated_at ============
-- 0012 attached set_updated_at() but never added the column — every UPDATE
-- on ai_budget_limits failed. Required for budget administration.
alter table public.ai_budget_limits
  add column if not exists updated_at timestamptz not null default now();
