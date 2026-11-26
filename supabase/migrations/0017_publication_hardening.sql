-- 0017: publication-transition hardening (SPEC-03 review)
-- Migrations 0002–0016 are already applied to the remote project — all
-- changes here are forward-only.
--
-- Problem: table-level INSERT/UPDATE grants let permission holders write
-- publication-sensitive columns directly (e.g. products.editorial_status,
-- content_items.workflow_status, product_offers.offer_status,
-- merchants.status), bypassing the SECURITY DEFINER gates.
--
-- Fix: replace table-level DML grants with COLUMN-level grants on the
-- sensitive tables. Status/lifecycle/audit columns become writable only
-- through the controlled functions added below (SECURITY DEFINER,
-- permission-checked, audit-logged). RLS row policies are unchanged.

-- ============ Latent bug fix: content_versions.updated_at ============
-- 0010 attached a set_updated_at trigger to content_versions but never
-- added the column, so EVERY update on the table failed. Add the column.
alter table public.content_versions
  add column if not exists updated_at timestamptz not null default now();

-- ============ New permission: partner approval segregation ============
insert into public.permissions (key, name, group_name) values
  ('affiliates.approve', 'Approve affiliate partners and programs', 'affiliate')
on conflict (key) do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r, public.permissions p
where r.key = 'super_admin' and p.key = 'affiliates.approve'
on conflict do nothing;

-- ============ Column-level write restrictions ============
-- For each table: revoke table-level INSERT/UPDATE, then grant column
-- lists that EXCLUDE publication/status/audit columns. Columns not
-- granted fall back to defaults (or are rejected on INSERT).

-- products: status columns controlled by gate/transition functions.
revoke insert, update on public.products from authenticated;
grant insert (
  slug, name, summary, description, pet_type_id, brand_id, product_type,
  manufacturer_ref, official_url, short_description, is_digital_download,
  research_status, created_by
) on public.products to authenticated;
grant update (
  slug, name, summary, description, pet_type_id, brand_id, product_type,
  manufacturer_ref, official_url, short_description, is_digital_download,
  research_status, created_by
) on public.products to authenticated;
-- now restricted: id, lifecycle_status, editorial_status,
-- safety_review_status, last_reviewed_at, created_at, updated_at

-- content_items: workflow/publication pointers are function-controlled.
revoke insert, update on public.content_items from authenticated;
grant insert (
  kind, slug, title, excerpt, pet_type_id, primary_category_id,
  author_id, editor_id, ai_assisted, ai_notes
) on public.content_items to authenticated;
grant update (
  kind, slug, title, excerpt, pet_type_id, primary_category_id,
  author_id, editor_id, ai_assisted, ai_notes
) on public.content_items to authenticated;
-- restricted: workflow_status, published_version_id, first_published_at,
-- last_substantive_update_at

-- content_versions: review/approval fields are function-controlled.
revoke insert, update on public.content_versions from authenticated;
grant insert (content_item_id, version_number, title, body_markdown, excerpt)
  on public.content_versions to authenticated;
grant update (title, body_markdown, excerpt)
  on public.content_versions to authenticated;
-- restricted: status, submitted_for_review_at, submitted_by, approved_by,
-- approved_at, content_item_id, version_number (on update)

-- product_offers: offer_status is function-controlled.
revoke insert, update on public.product_offers from authenticated;
grant insert (
  product_id, variant_id, merchant_id, program_id, market_id,
  price_amount_minor, price_currency, price_display_eligibility,
  availability, affiliate_url, deep_link_url, last_verified_at,
  expires_at, is_affiliate_eligible, verification_source
) on public.product_offers to authenticated;
grant update (
  product_id, variant_id, merchant_id, program_id, market_id,
  price_amount_minor, price_currency, price_display_eligibility,
  availability, affiliate_url, deep_link_url, last_verified_at,
  expires_at, is_affiliate_eligible, verification_source
) on public.product_offers to authenticated;
-- restricted: offer_status

-- affiliate_programs: partner_status + program status are segregated.
revoke insert, update on public.affiliate_programs from authenticated;
grant insert (
  network_id, merchant_id, key, name, commission_model, commission_amount,
  commission_currency, cookie_duration_days, payout_terms,
  refund_reversal_terms, geo_restrictions, paid_ads_allowed,
  trademark_bidding_allowed, deep_linking_allowed, terms_source,
  terms_last_verified_at, application_date, approval_date
) on public.affiliate_programs to authenticated;
grant update (
  network_id, merchant_id, key, name, commission_model, commission_amount,
  commission_currency, cookie_duration_days, payout_terms,
  refund_reversal_terms, geo_restrictions, paid_ads_allowed,
  trademark_bidding_allowed, deep_linking_allowed, terms_source,
  terms_last_verified_at, application_date, approval_date
) on public.affiliate_programs to authenticated;
-- restricted: status, partner_status

-- merchants / affiliate_networks: partner_status is approval-gated.
revoke insert, update on public.merchants from authenticated;
grant insert (slug, name, website_url, support_email, notes)
  on public.merchants to authenticated;
grant update (slug, name, website_url, support_email, notes)
  on public.merchants to authenticated;

revoke insert, update on public.affiliate_networks from authenticated;
grant insert (key, name, network_type, website_url, notes)
  on public.affiliate_networks to authenticated;
grant update (key, name, network_type, website_url, notes)
  on public.affiliate_networks to authenticated;

-- ============ Controlled transition functions ============

-- Product editorial status: everything EXCEPT 'published'/'archived',
-- which must go through publish_product()/archive_product().
create or replace function public.set_product_editorial_status(
  p_product_id uuid, p_status public.editorial_status
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (public.is_service_role() or public.has_permission('products.write')) then
    raise exception 'forbidden: products.write permission required';
  end if;
  if p_status in ('published', 'archived') then
    raise exception 'use publish_product()/archive_product() for %', p_status;
  end if;
  update public.products set editorial_status = p_status where id = p_product_id;
  if not found then raise exception 'product not found'; end if;
  perform public.write_audit_event('product.editorial_status', 'product', p_product_id,
    jsonb_build_object('editorial_status', p_status::text));
  return p_product_id;
end;
$$;

-- Product safety review status — safety reviewers only.
create or replace function public.set_product_safety_status(
  p_product_id uuid, p_status public.safety_review_status
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (public.is_service_role() or public.has_permission('safety.review')) then
    raise exception 'forbidden: safety.review permission required';
  end if;
  update public.products set safety_review_status = p_status where id = p_product_id;
  if not found then raise exception 'product not found'; end if;
  perform public.write_audit_event('product.safety_status', 'product', p_product_id,
    jsonb_build_object('safety_review_status', p_status::text));
  return p_product_id;
end;
$$;

-- Product lifecycle: 'archived' requires products.archive; others products.write.
create or replace function public.set_product_lifecycle_status(
  p_product_id uuid, p_status public.product_lifecycle
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_status = 'archived' then
    if not (public.is_service_role() or public.has_permission('products.archive')) then
      raise exception 'forbidden: products.archive permission required for archived';
    end if;
  elsif not (public.is_service_role() or public.has_permission('products.write')) then
    raise exception 'forbidden: products.write permission required';
  end if;
  update public.products set lifecycle_status = p_status where id = p_product_id;
  if not found then raise exception 'product not found'; end if;
  perform public.write_audit_event('product.lifecycle_status', 'product', p_product_id,
    jsonb_build_object('lifecycle_status', p_status::text));
  return p_product_id;
end;
$$;

-- Content item workflow: everything EXCEPT 'published' (gate function).
create or replace function public.set_content_workflow_status(
  p_item_id uuid, p_status public.content_workflow
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (public.is_service_role() or public.has_permission('editorial.write')) then
    raise exception 'forbidden: editorial.write permission required';
  end if;
  if p_status = 'published' then
    raise exception 'use publish_content_item() for published';
  end if;
  update public.content_items set workflow_status = p_status where id = p_item_id;
  if not found then raise exception 'content item not found'; end if;
  perform public.write_audit_event('content.workflow_status', 'content_item', p_item_id,
    jsonb_build_object('workflow_status', p_status::text));
  return p_item_id;
end;
$$;

-- Submit a draft version for review (sets immutability timestamp).
create or replace function public.submit_content_version(p_version_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v record;
begin
  if not (public.is_service_role() or public.has_permission('editorial.write')) then
    raise exception 'forbidden: editorial.write permission required';
  end if;
  select * into v from public.content_versions where id = p_version_id for update;
  if not found then raise exception 'version not found'; end if;
  if v.submitted_for_review_at is not null then
    raise exception 'version already submitted';
  end if;
  update public.content_versions
  set submitted_for_review_at = now(),
      submitted_by = auth.uid(),
      status = 'ready_for_review'
  where id = p_version_id;
  perform public.write_audit_event('content.submit_version', 'content_version', p_version_id,
    jsonb_build_object('content_item_id', v.content_item_id));
  return p_version_id;
end;
$$;

-- Record a review decision on a specific version (editorial.review).
create or replace function public.review_content_version(
  p_version_id uuid,
  p_decision public.review_decision,
  p_notes text default null,
  p_checklist jsonb default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v record;
begin
  if not (public.is_service_role() or public.has_permission('editorial.review')) then
    raise exception 'forbidden: editorial.review permission required';
  end if;
  select * into v from public.content_versions where id = p_version_id for update;
  if not found then raise exception 'version not found'; end if;
  if v.submitted_for_review_at is null then
    raise exception 'version has not been submitted for review';
  end if;

  insert into public.content_reviews
    (content_version_id, reviewer_id, decision, notes, checklist)
  values (p_version_id, auth.uid(), p_decision, p_notes, p_checklist);

  update public.content_versions
  set status = case p_decision
        when 'approved' then 'approved'::public.content_workflow
        when 'changes_requested' then 'changes_requested'::public.content_workflow
        else 'draft'::public.content_workflow end,
      approved_by = case when p_decision = 'approved' then auth.uid() end,
      approved_at = case when p_decision = 'approved' then now() end
  where id = p_version_id;

  perform public.write_audit_event('content.review', 'content_version', p_version_id,
    jsonb_build_object('decision', p_decision::text));
  return p_version_id;
end;
$$;

-- Offer status transitions — offers.manage only, audit-logged.
create or replace function public.set_offer_status(
  p_offer_id uuid, p_status public.offer_status
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (public.is_service_role() or public.has_permission('offers.manage')) then
    raise exception 'forbidden: offers.manage permission required';
  end if;
  update public.product_offers set offer_status = p_status where id = p_offer_id;
  if not found then raise exception 'offer not found'; end if;
  perform public.write_audit_event('offer.status', 'product_offer', p_offer_id,
    jsonb_build_object('offer_status', p_status::text));
  return p_offer_id;
end;
$$;

-- Partner approval: network/merchant/program partner_status —
-- affiliates.approve only (segregated from affiliates.manage).
create or replace function public.set_partner_status(
  p_kind text, p_id uuid, p_status public.partner_status
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_table text;
  v_rows int;
begin
  if not (public.is_service_role() or public.has_permission('affiliates.approve')) then
    raise exception 'forbidden: affiliates.approve permission required';
  end if;
  v_table := case p_kind
    when 'network' then 'affiliate_networks'
    when 'merchant' then 'merchants'
    when 'program' then 'affiliate_programs'
    else null end;
  if v_table is null then raise exception 'unknown partner kind: %', p_kind; end if;

  -- networks/merchants store partner status in `status` (partner_status type);
  -- programs keep it in `partner_status` (their `status` is program_status).
  if p_kind = 'program' then
    update public.affiliate_programs set partner_status = p_status where id = p_id;
  else
    execute format('update public.%I set status = $1 where id = $2', v_table)
      using p_status, p_id;
  end if;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then raise exception '% not found', p_kind; end if;

  perform public.write_audit_event('partner.status', p_kind, p_id,
    jsonb_build_object('partner_status', p_status::text));
  return p_id;
end;
$$;

-- Program operational status (draft/active/paused/terminated) — affiliates.manage.
create or replace function public.set_program_status(
  p_program_id uuid, p_status public.program_status
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (public.is_service_role() or public.has_permission('affiliates.manage')) then
    raise exception 'forbidden: affiliates.manage permission required';
  end if;
  update public.affiliate_programs set status = p_status where id = p_program_id;
  if not found then raise exception 'program not found'; end if;
  perform public.write_audit_event('program.status', 'affiliate_program', p_program_id,
    jsonb_build_object('program_status', p_status::text));
  return p_program_id;
end;
$$;

-- ============ Policy tightening: bind reviewer/importer identity ============
drop policy if exists "content_reviews: reviewer insert" on public.content_reviews;
create policy "content_reviews: reviewer insert" on public.content_reviews
  for insert to authenticated
  with check (public.has_permission('editorial.review') and reviewer_id = auth.uid());

drop policy if exists "affiliate_import_batches: staff insert" on public.affiliate_import_batches;
create policy "affiliate_import_batches: staff insert" on public.affiliate_import_batches
  for insert to authenticated
  with check (public.has_permission('analytics.read')
              and (imported_by is null or imported_by = auth.uid()));

-- ============ Offer freshness: stale verification is not public ============
-- An offer verified more than 180 days ago is treated as stale and hidden
-- until re-verified. (Documented policy choice — adjust constant if needed.)
create or replace function public.offer_publication_blockers(p_offer_id uuid)
returns text[]
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  o record;
  blockers text[] := '{}';
  m_status public.partner_status;
  pr record;
begin
  select * into o from public.product_offers where id = p_offer_id;
  if not found then
    return array['offer_not_found'];
  end if;

  if o.offer_status <> 'active' then blockers := array_append(blockers, 'offer_not_active'); end if;
  if o.expires_at is not null and o.expires_at <= now() then
    blockers := array_append(blockers, 'offer_expired');
  end if;
  if o.last_verified_at is null then
    blockers := array_append(blockers, 'offer_unverified');
  elsif o.last_verified_at < now() - interval '180 days' then
    blockers := array_append(blockers, 'offer_verification_stale');
  end if;
  if not o.is_affiliate_eligible then blockers := array_append(blockers, 'not_affiliate_eligible'); end if;
  if o.availability = 'discontinued' then blockers := array_append(blockers, 'availability_discontinued'); end if;
  if o.price_display_eligibility = 'prohibited' then
    blockers := array_append(blockers, 'price_display_prohibited');
  end if;

  select status into m_status from public.merchants where id = o.merchant_id;
  if m_status is distinct from 'approved' then blockers := array_append(blockers, 'merchant_not_approved'); end if;

  if not exists (select 1 from public.markets mk where mk.id = o.market_id and mk.is_active) then
    blockers := array_append(blockers, 'market_inactive');
  end if;

  if o.program_id is not null then
    select status, partner_status into pr
    from public.affiliate_programs where id = o.program_id;
    if pr.status is distinct from 'active' or pr.partner_status is distinct from 'approved' then
      blockers := array_append(blockers, 'program_not_eligible');
    end if;
  end if;

  blockers := blockers || public.product_publication_blockers(o.product_id);
  return blockers;
end;
$$;

-- Mirror the same freshness rule in the public view.
create or replace view public.public_product_offers as
select
  o.id, o.product_id, o.variant_id, o.merchant_id, o.market_id,
  o.availability, o.affiliate_url, o.last_verified_at, o.expires_at,
  case when o.price_display_eligibility = 'allowed'
       then o.price_amount_minor end as price_amount_minor,
  case when o.price_display_eligibility = 'allowed'
       then o.price_currency end as price_currency,
  m.name as merchant_name,
  mk.code as market_code, mk.currency as market_currency
from public.product_offers o
join public.products p on p.id = o.product_id
join public.merchants m on m.id = o.merchant_id
join public.markets mk on mk.id = o.market_id
left join public.affiliate_programs pr on pr.id = o.program_id
where o.offer_status = 'active'
  and (o.expires_at is null or o.expires_at > now())
  and o.last_verified_at is not null
  and o.last_verified_at > now() - interval '180 days'
  and o.is_affiliate_eligible
  and o.availability <> 'discontinued'
  and o.price_display_eligibility <> 'prohibited'
  and m.status = 'approved'
  and mk.is_active
  and (o.program_id is null or (pr.status = 'active' and pr.partner_status = 'approved'))
  and p.editorial_status = 'published'
  and p.lifecycle_status = 'active'
  and p.safety_review_status = 'cleared'
  and not exists (
    select 1 from public.product_safety_flags f
    where f.product_id = p.id
      and f.severity = 'critical'
      and f.resolution_status = 'open'
      and f.verification_status in ('unverified', 'under_review', 'confirmed')
  );

-- ============ Grants on new functions ============
revoke all on function public.set_product_editorial_status(uuid, public.editorial_status) from public, anon;
revoke all on function public.set_product_safety_status(uuid, public.safety_review_status) from public, anon;
revoke all on function public.set_product_lifecycle_status(uuid, public.product_lifecycle) from public, anon;
revoke all on function public.set_content_workflow_status(uuid, public.content_workflow) from public, anon;
revoke all on function public.submit_content_version(uuid) from public, anon;
revoke all on function public.review_content_version(uuid, public.review_decision, text, jsonb) from public, anon;
revoke all on function public.set_offer_status(uuid, public.offer_status) from public, anon;
revoke all on function public.set_partner_status(text, uuid, public.partner_status) from public, anon;
revoke all on function public.set_program_status(uuid, public.program_status) from public, anon;

grant execute on function public.set_product_editorial_status(uuid, public.editorial_status) to authenticated, service_role;
grant execute on function public.set_product_safety_status(uuid, public.safety_review_status) to authenticated, service_role;
grant execute on function public.set_product_lifecycle_status(uuid, public.product_lifecycle) to authenticated, service_role;
grant execute on function public.set_content_workflow_status(uuid, public.content_workflow) to authenticated, service_role;
grant execute on function public.submit_content_version(uuid) to authenticated, service_role;
grant execute on function public.review_content_version(uuid, public.review_decision, text, jsonb) to authenticated, service_role;
grant execute on function public.set_offer_status(uuid, public.offer_status) to authenticated, service_role;
grant execute on function public.set_partner_status(text, uuid, public.partner_status) to authenticated, service_role;
grant execute on function public.set_program_status(uuid, public.program_status) to authenticated, service_role;
