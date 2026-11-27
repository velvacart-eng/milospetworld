-- 0021: SPEC-05A hardening — budget reservation ownership, safe
-- reconciliation, publication path binding, orphan tracking.
-- Forward-only; 0020 is already applied remotely and is never edited.

-- ============ 1. Reservation ownership on ai_usage_events ============
alter table public.ai_usage_events
  add column if not exists media_asset_id uuid
    references public.media_generation_assets (id) on delete set null,
  add column if not exists requested_by uuid
    references public.profiles (id) on delete set null,
  add column if not exists reconciled_at timestamptz,
  add column if not exists reconciled_by uuid
    references public.profiles (id) on delete set null,
  add column if not exists error_class text;

create index ai_usage_events_asset_idx
  on public.ai_usage_events (media_asset_id) where media_asset_id is not null;
create index ai_usage_events_pending_idx
  on public.ai_usage_events (created_at) where request_status = 'pending';

-- ============ 2. Bound budget reservation ============
-- Replaces the unbound 0020 signature. Every reservation is tied to a
-- specific media_generation_assets row and the authenticated requester.
drop function if exists public.media_generation_budget_reserve(bigint, char);

create or replace function public.media_generation_budget_reserve(
  p_estimated_cost_minor bigint,
  p_currency char(3) default 'USD',
  p_media_asset_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit record;
  v_spent bigint;
  v_asset record;
  v_id uuid;
begin
  if not (public.is_service_role() or public.has_permission('media.manage')
          or public.has_permission('media.generate')) then
    raise exception 'forbidden: media.manage or media.generate required';
  end if;
  if p_media_asset_id is null then
    raise exception 'reservation must be bound to a media asset';
  end if;
  if p_estimated_cost_minor is null or p_estimated_cost_minor < 0 then
    raise exception 'estimated cost must be a nonnegative integer (minor units)';
  end if;
  if p_currency is null or p_currency !~ '^[A-Z]{3}$' then
    raise exception 'currency must be a 3-letter ISO code';
  end if;

  -- The asset must exist, be awaiting generation, and be AI-sourced.
  select id, status, source into v_asset
  from public.media_generation_assets where id = p_media_asset_id;
  if not found then
    raise exception 'media asset not found';
  end if;
  if v_asset.status <> 'requested' then
    raise exception 'media asset is not in requested state';
  end if;
  if v_asset.source <> 'ai_generated' then
    raise exception 'manual uploads do not consume generation budget';
  end if;

  -- Currency must match every active limit's currency for this scope.
  for v_limit in
    select * from public.ai_budget_limits
    where scope = 'operation:image_generation' and is_active
  loop
    if v_limit.currency is distinct from p_currency then
      raise exception 'currency % does not match configured budget currency %',
        p_currency, v_limit.currency;
    end if;
  end loop;
  if not exists (select 1 from public.ai_budget_limits
                 where scope = 'operation:image_generation' and is_active) then
    raise exception 'image generation budget is not configured';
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
      raise exception 'image generation budget exceeded for period %', v_limit.period;
    end if;
  end loop;

  insert into public.ai_usage_events
    (operation, request_status, estimated_cost_minor, currency,
     media_asset_id, requested_by)
  values ('image_generation', 'pending', p_estimated_cost_minor, p_currency,
          p_media_asset_id, auth.uid())
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.media_generation_budget_reserve(bigint, char, uuid)
  from public, anon;
grant execute on function public.media_generation_budget_reserve(bigint, char, uuid)
  to authenticated, service_role;

-- ============ 3. Safe reconciliation ============
-- pending → succeeded | failed | blocked_budget only. Terminal rows are
-- immutable except an identical idempotent repeat. Owner (requested_by)
-- or elevated ai.manage / service_role may reconcile.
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
declare
  v_event record;
begin
  select * into v_event
  from public.ai_usage_events
  where id = p_usage_event_id and operation = 'image_generation'
  for update;
  if not found then
    raise exception 'usage event not found';
  end if;

  -- Authorization: service role, ai.manage, or the original requester.
  if not (public.is_service_role()
          or public.has_permission('ai.manage')
          or (v_event.requested_by is not null
              and v_event.requested_by = auth.uid())) then
    raise exception 'forbidden: only the requester or ai.manage may reconcile';
  end if;

  if p_status is null or p_status not in ('succeeded','failed','blocked_budget') then
    raise exception 'reconciliation target must be a terminal status';
  end if;
  if p_actual_cost_minor is not null and p_actual_cost_minor < 0 then
    raise exception 'actual cost must be nonnegative';
  end if;

  if v_event.request_status = 'pending' then
    update public.ai_usage_events
    set request_status = p_status,
        actual_cost_minor = p_actual_cost_minor,
        reconciled_at = now(),
        reconciled_by = auth.uid()
    where id = p_usage_event_id;
    return;
  end if;

  -- Terminal row: only an identical repeat is accepted (idempotent).
  if v_event.request_status = p_status
     and (p_actual_cost_minor is null
          or p_actual_cost_minor is not distinct from v_event.actual_cost_minor) then
    return;  -- idempotent no-op
  end if;
  raise exception 'usage event already settled as % — cannot rewrite',
    v_event.request_status;
end;
$$;

revoke all on function public.media_generation_budget_reconcile(uuid, public.ai_request_status, bigint)
  from public, anon;
grant execute on function public.media_generation_budget_reconcile(uuid, public.ai_request_status, bigint)
  to authenticated, service_role;

-- ============ 4. Abandoned reservation recovery ============
-- Marks pending reservations older than the cutoff as failed so they stop
-- counting against the budget. Elevated only (service_role / ai.manage).
create or replace function public.media_generation_reconcile_abandoned(
  p_older_than interval default interval '1 hour'
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
begin
  if not (public.is_service_role() or public.has_permission('ai.manage')) then
    raise exception 'forbidden: ai.manage required';
  end if;
  update public.ai_usage_events
  set request_status = 'failed',
      actual_cost_minor = 0,
      error_class = 'abandoned',
      reconciled_at = now(),
      reconciled_by = auth.uid()
  where operation = 'image_generation'
    and request_status = 'pending'
    and created_at < now() - p_older_than;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.media_generation_reconcile_abandoned(interval)
  from public, anon;
grant execute on function public.media_generation_reconcile_abandoned(interval)
  to authenticated, service_role;

-- ============ 5. Publication hardening ============
-- Orphan tracking: if the public storage copy succeeds but the DB marker
-- fails AND rollback deletion also fails, the location is recorded here so
-- ops can remove it safely. Never records against a published asset.
alter table public.media_generation_assets
  add column if not exists orphan_public_bucket text,
  add column if not exists orphan_public_path text,
  add column if not exists orphan_recorded_at timestamptz;

-- One public object may back at most one asset.
create unique index if not exists media_assets_public_location_uq
  on public.media_generation_assets (public_bucket, public_path)
  where public_bucket is not null and public_path is not null;

create or replace function public.media_asset_record_orphan(
  p_asset_id uuid,
  p_public_bucket text,
  p_public_path text,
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
  if not (public.is_service_role()
          or public.has_permission('media.manage')
          or public.has_permission('media.approve')) then
    raise exception 'forbidden: media.manage or media.approve required';
  end if;
  update public.media_generation_assets
  set orphan_public_bucket = p_public_bucket,
      orphan_public_path = p_public_path,
      orphan_recorded_at = now(),
      error_class = coalesce(left(p_reason, 120), error_class)
  where id = p_asset_id and status <> 'published'
  returning * into v_row;
  if not found then
    raise exception 'cannot record orphan for missing or published asset';
  end if;
  return v_row;
end;
$$;

revoke all on function public.media_asset_record_orphan(uuid, text, text, text)
  from public, anon;
grant execute on function public.media_asset_record_orphan(uuid, text, text, text)
  to authenticated, service_role;

-- Lists assets holding orphaned public objects (ops cleanup queue).
create or replace function public.media_asset_orphans()
returns setof public.media_generation_assets
language sql
stable
security definer
set search_path = public
as $$
  select * from public.media_generation_assets
  where orphan_public_bucket is not null
    and (public.is_service_role()
         or public.has_permission('media.manage')
         or public.has_permission('media.approve'));
$$;

revoke all on function public.media_asset_orphans() from public, anon;
grant execute on function public.media_asset_orphans() to authenticated, service_role;

-- Clears orphan bookkeeping ONLY for non-published assets and returns the
-- recorded location so ops can delete the object. A published asset can
-- never be orphaned — its public object is live.
create or replace function public.media_asset_clear_orphan(p_asset_id uuid)
returns table(orphan_bucket text, orphan_path text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.media_generation_assets;
  v_bucket text;
  v_path text;
begin
  if not (public.is_service_role()
          or public.has_permission('media.manage')
          or public.has_permission('media.approve')) then
    raise exception 'forbidden: media.manage or media.approve required';
  end if;
  select * into v_row from public.media_generation_assets
  where id = p_asset_id and status <> 'published'
    and orphan_public_bucket is not null;
  if not found then
    raise exception 'no orphan record on a non-published asset';
  end if;
  v_bucket := v_row.orphan_public_bucket;
  v_path := v_row.orphan_public_path;
  update public.media_generation_assets
  set orphan_public_bucket = null,
      orphan_public_path = null,
      orphan_recorded_at = null
  where id = p_asset_id;
  return query select v_bucket, v_path;
end;
$$;

revoke all on function public.media_asset_clear_orphan(uuid) from public, anon;
grant execute on function public.media_asset_clear_orphan(uuid)
  to authenticated, service_role;

-- publish_media_asset: same signature, hardened rules —
--   * asset must be approved with staged content AND recorded provenance
--     (license_provenance, reviewed_by, content_hash all required)
--   * public path must live under <category>/<asset_id>/ with a safe name —
--     callers cannot assign arbitrary public locations
--   * unique (bucket,path) index + status predicate make duplicate or
--     concurrent publication impossible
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
  if p_public_bucket not in ('product-media', 'editorial-media') then
    raise exception 'publication target must be a public media bucket';
  end if;

  select * into v_row from public.media_generation_assets where id = p_asset_id;
  if not found then raise exception 'media asset not found'; end if;

  -- Provenance + approval must be recorded before anything goes public.
  if v_row.license_provenance is null or btrim(v_row.license_provenance) = '' then
    raise exception 'asset lacks recorded license/provenance';
  end if;
  if v_row.reviewed_by is null then
    raise exception 'asset has not been reviewed';
  end if;
  if v_row.content_hash is null then
    raise exception 'asset lacks a content hash';
  end if;

  -- Path must be namespaced to this asset — no arbitrary assignment.
  if p_public_path is null
     or p_public_path !~ ('^' || v_row.category || '/' || p_asset_id::text || '/[A-Za-z0-9][A-Za-z0-9._-]*$')
     or position('..' in p_public_path) > 0 then
    raise exception 'public path must be <category>/<asset_id>/<filename>';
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
    jsonb_build_object('public_bucket', p_public_bucket, 'public_path', p_public_path));
  return v_row;
end;
$$;

revoke all on function public.publish_media_asset(uuid, text, text) from public, anon;
grant execute on function public.publish_media_asset(uuid, text, text)
  to authenticated, service_role;
