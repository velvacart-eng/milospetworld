-- SPEC-05B: accounting & media-integrity corrections (forward-only).
-- 0020/0021 are already applied remotely and are never edited.
--
--   1. Abandoned reservations distinguish confirmed-unbilled from
--      unknown-billing outcomes; uncertain spend retains the estimate.
--   2. Financial settlement moves to trusted callers only (service role
--      or ai.manage) — requesters can no longer self-settle arbitrary
--      costs. Reservation estimates are derived inside the DB from
--      configured provider/model pricing, never from caller input.
--   3. Orphan recording validates bucket + asset-namespaced path;
--      cleanup rechecks live publication references.
--   4. Public media buckets become service-role write only — direct
--      authenticated storage writes can no longer bypass review.

-- ============ 1. Server-side pricing ============
alter table public.ai_models
  add column if not exists image_cost_minor bigint
  check (image_cost_minor is null or image_cost_minor >= 0);
comment on column public.ai_models.image_cost_minor is
  'Estimated cost in minor units per generated image. NULL = pricing unknown → generation fails closed.';

-- ============ 2. Reserve: price derived in DB, provider/model recorded ===
drop function if exists public.media_generation_budget_reserve(bigint, char, uuid);

create or replace function public.media_generation_budget_reserve(
  p_media_asset_id uuid,
  p_provider_key text,
  p_model_key text,
  p_currency char(3) default 'USD'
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
  v_provider_id uuid;
  v_model_id uuid;
  v_estimate bigint;
  v_id uuid;
begin
  if not (public.is_service_role() or public.has_permission('media.manage')
          or public.has_permission('media.generate')) then
    raise exception 'forbidden: media.manage or media.generate required';
  end if;
  if p_media_asset_id is null then
    raise exception 'reservation must be bound to a media asset';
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

  -- Estimate is derived from configured provider/model pricing — the
  -- caller cannot supply or influence the cost. Fail closed when the
  -- provider/model is disabled or pricing is unknown.
  select p.id into v_provider_id
  from public.ai_providers p
  where p.key = p_provider_key and p.is_enabled;
  if v_provider_id is null then
    raise exception 'image generation provider is not enabled';
  end if;
  select m.id, m.image_cost_minor into v_model_id, v_estimate
  from public.ai_models m
  where m.provider_id = v_provider_id and m.model_key = p_model_key
    and m.is_enabled;
  if v_model_id is null then
    raise exception 'image generation model is not enabled';
  end if;
  if v_estimate is null then
    raise exception 'pricing unknown for model % — refusing to reserve', p_model_key;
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
    -- Failed rows that recorded a positive actual cost were billed
    -- (provider succeeded, or billing outcome was uncertain at crash
    -- time) and MUST keep counting against the budget.
    select coalesce(sum(coalesce(e.actual_cost_minor, e.estimated_cost_minor)), 0)
      into v_spent
    from public.ai_usage_events e
    where e.operation = 'image_generation'
      and (e.request_status in ('pending', 'succeeded')
           or (e.request_status = 'failed'
               and coalesce(e.actual_cost_minor, 0) > 0))
      and e.created_at >= case v_limit.period
        when 'daily' then date_trunc('day', now())
        else date_trunc('month', now()) end;
    if v_spent + v_estimate > v_limit.max_cost_minor then
      raise exception 'image generation budget exceeded for period %', v_limit.period;
    end if;
  end loop;

  insert into public.ai_usage_events
    (operation, request_status, estimated_cost_minor, currency,
     provider_id, model_id, media_asset_id, requested_by)
  values ('image_generation', 'pending', v_estimate, p_currency,
          v_provider_id, v_model_id, p_media_asset_id, auth.uid())
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.media_generation_budget_reserve(uuid, text, text, char)
  from public, anon;
grant execute on function public.media_generation_budget_reserve(uuid, text, text, char)
  to authenticated, service_role;

-- ============ 3. Reconcile: trusted callers only ============
-- Settlement is financial: only service_role or ai.manage (admin) may
-- close a reservation. Requesters can no longer supply arbitrary
-- actual costs or terminal statuses via direct RPC.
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

  if not (public.is_service_role() or public.has_permission('ai.manage')) then
    raise exception 'forbidden: only ai.manage or service role may settle usage';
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

-- ============ 4. Abandoned recovery: billing-aware ============
-- A stale pending reservation is only confirmed-unbilled when its asset
-- never left 'requested' (the provider was never invoked). Anything
-- further along — or with no linked asset — has an UNKNOWN billing
-- outcome: the estimate is retained so potentially-billed spend still
-- counts against the budget.
create or replace function public.media_generation_reconcile_abandoned(
  p_older_than interval default interval '1 hour'
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int := 0;
  v_row record;
begin
  if not (public.is_service_role() or public.has_permission('ai.manage')) then
    raise exception 'forbidden: ai.manage required';
  end if;
  if p_older_than is null
     or p_older_than <= interval '0'
     or p_older_than > interval '7 days' then
    raise exception 'recovery interval must be greater than 0 and at most 7 days';
  end if;

  for v_row in
    select e.id, e.estimated_cost_minor, a.status as asset_status
    from public.ai_usage_events e
    left join public.media_generation_assets a on a.id = e.media_asset_id
    where e.operation = 'image_generation'
      and e.request_status = 'pending'
      and e.created_at < now() - p_older_than
    for update of e
  loop
    if v_row.asset_status = 'requested' then
      -- Provider was never invoked — confirmed unbilled.
      update public.ai_usage_events
      set request_status = 'failed',
          actual_cost_minor = 0,
          error_class = 'abandoned_unbilled',
          reconciled_at = now(),
          reconciled_by = auth.uid()
      where id = v_row.id;
    else
      -- generating/staged/... or no linked asset: billing unknown.
      -- Retain the reserved estimate — the provider may have charged.
      update public.ai_usage_events
      set request_status = 'failed',
          actual_cost_minor = coalesce(v_row.estimated_cost_minor, 0),
          error_class = 'abandoned_billing_unknown',
          reconciled_at = now(),
          reconciled_by = auth.uid()
      where id = v_row.id;
    end if;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

revoke all on function public.media_generation_reconcile_abandoned(interval)
  from public, anon;
grant execute on function public.media_generation_reconcile_abandoned(interval)
  to authenticated, service_role;

-- ============ 5. Orphan integrity ============
-- record_orphan: bucket must be a real public target and the path must be
-- namespaced to THIS asset — an orphan can never point at another
-- asset's public object.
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
  if p_public_bucket not in ('product-media', 'editorial-media') then
    raise exception 'orphan bucket must be a public media bucket';
  end if;

  select * into v_row from public.media_generation_assets
  where id = p_asset_id;
  if not found then
    raise exception 'media asset not found';
  end if;
  if v_row.status = 'published' then
    raise exception 'cannot record orphan for a published asset';
  end if;
  -- Path must live under <category>/<asset_id>/ — no cross-asset refs.
  if p_public_path is null
     or p_public_path !~ ('^' || v_row.category || '/' || p_asset_id::text || '/[A-Za-z0-9][A-Za-z0-9._-]*$')
     or position('..' in p_public_path) > 0 then
    raise exception 'orphan path must be <category>/<asset_id>/<filename> for this asset';
  end if;
  -- No other asset may already claim this orphan location.
  if exists (select 1 from public.media_generation_assets x
             where x.id <> p_asset_id
               and x.orphan_public_bucket = p_public_bucket
               and x.orphan_public_path = p_public_path) then
    raise exception 'orphan location already recorded for another asset';
  end if;

  update public.media_generation_assets
  set orphan_public_bucket = p_public_bucket,
      orphan_public_path = p_public_path,
      orphan_recorded_at = now(),
      error_class = coalesce(left(p_reason, 120), error_class)
  where id = p_asset_id
  returning * into v_row;
  return v_row;
end;
$$;

-- clear_orphan: before handing the location to ops, re-verify that no
-- asset actively publishes that object — a stale orphan record must
-- never cause deletion of live content.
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

  -- Recheck: is this location actively published by any asset?
  if exists (select 1 from public.media_generation_assets x
             where x.public_bucket = v_bucket and x.public_path = v_path) then
    raise exception 'orphan location is actively published — refusing cleanup';
  end if;

  update public.media_generation_assets
  set orphan_public_bucket = null,
      orphan_public_path = null,
      orphan_recorded_at = null
  where id = p_asset_id;
  return query select v_bucket, v_path;
end;
$$;

-- ============ 6. Public buckets: service-role writes only ============
-- Direct authenticated writes to product-media / editorial-media are
-- removed — publication copies are written exclusively through the
-- trusted server path (service role) after approval + hash verification.
drop policy if exists "product-media: staff write" on storage.objects;
drop policy if exists "product-media: staff update" on storage.objects;
drop policy if exists "product-media: staff delete" on storage.objects;
drop policy if exists "editorial-media: staff write" on storage.objects;
drop policy if exists "editorial-media: staff update" on storage.objects;
drop policy if exists "editorial-media: staff delete" on storage.objects;
