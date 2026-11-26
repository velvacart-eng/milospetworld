-- 0016: publication gates, safety auto-block, profile bootstrap,
-- controlled role grants (SPEC-03 §5, §14, §21, §23, §24).
-- All gates are SECURITY DEFINER with fixed search_path, explicit
-- permission checks, and audit records. Ordinary roles cannot bypass
-- them by writing tables directly (publication_records has no write
-- policies; products.editorial_status changes for publish/archive go
-- through these functions).

-- ============ Profile auto-creation on signup ============
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'auth')
     and exists (select 1 from pg_tables where schemaname = 'auth' and tablename = 'users') then
    drop trigger if exists on_auth_user_created on auth.users;
    create trigger on_auth_user_created
      after insert on auth.users
      for each row execute function public.handle_new_user();
  end if;
end $$;

-- ============ Internal helpers ============
-- Caller is trusted: these run as definer inside gate functions that
-- already checked permissions. Not granted to API roles.
create or replace function public.is_service_role()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(auth.role(), '') = 'service_role';
$$;

revoke all on function public.is_service_role() from public, anon, authenticated;
grant execute on function public.is_service_role() to service_role;

-- ============ Product publication gate ============
-- Returns the list of unmet requirements. Empty array = eligible.
create or replace function public.product_publication_blockers(p_product_id uuid)
returns text[]
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  p record;
  blockers text[] := '{}';
  v_has_primary_category boolean;
  v_evidence_count int;
  v_completed_assessment int;
  v_approved_content int;
begin
  select * into p from public.products where id = p_product_id;
  if not found then
    return array['product_not_found'];
  end if;

  -- Required identity fields.
  if coalesce(btrim(p.name), '') = '' or coalesce(btrim(p.slug), '') = ''
     or p.short_description is null or btrim(p.short_description) = '' then
    blockers := array_append(blockers, 'missing_identity_fields');
  end if;

  select exists (
    select 1 from public.product_categories pc
    where pc.product_id = p_product_id and pc.is_primary
  ) into v_has_primary_category;
  if not v_has_primary_category then
    blockers := array_append(blockers, 'missing_primary_category');
  end if;

  if p.lifecycle_status <> 'active' then
    blockers := array_append(blockers, 'lifecycle_not_active');
  end if;

  -- Required evidence exists.
  select count(*) into v_evidence_count
  from public.evidence_items where product_id = p_product_id;
  if v_evidence_count = 0 then
    blockers := array_append(blockers, 'no_evidence');
  end if;

  -- Editorial review complete: at least one completed editorial assessment.
  select count(*) into v_completed_assessment
  from public.editorial_assessments
  where product_id = p_product_id and status = 'complete';
  if v_completed_assessment = 0 then
    blockers := array_append(blockers, 'editorial_review_incomplete');
  end if;

  -- Safety review complete + no unresolved critical flag.
  if p.safety_review_status <> 'cleared' then
    blockers := array_append(blockers, 'safety_review_not_cleared');
  end if;
  if exists (
    select 1 from public.product_safety_flags f
    where f.product_id = p_product_id
      and f.severity = 'critical'
      and f.resolution_status = 'open'
      and f.verification_status in ('unverified', 'under_review', 'confirmed')
  ) then
    blockers := array_append(blockers, 'critical_safety_flag_open');
  end if;

  -- An approved content version must be identified for the assessment.
  select count(*) into v_approved_content
  from public.content_versions cv
  join public.content_items ci on ci.id = cv.content_item_id
  join public.content_products cp on cp.content_version_id = cv.id
  where cp.product_id = p_product_id
    and cp.role = 'subject'
    and ci.kind = 'product_assessment'
    and cv.status = 'approved';
  if v_approved_content = 0 then
    blockers := array_append(blockers, 'no_approved_assessment_version');
  end if;

  return blockers;
end;
$$;

revoke all on function public.product_publication_blockers(uuid) from public, anon;
grant execute on function public.product_publication_blockers(uuid) to authenticated, service_role;

-- Publish a product recommendation/assessment. Requires products.publish
-- (or service role) and zero blockers. Transactional.
create or replace function public.publish_product(p_product_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  blockers text[];
  v_actor uuid := auth.uid();
begin
  if not (public.is_service_role() or public.has_permission('products.publish')) then
    raise exception 'forbidden: products.publish permission required';
  end if;

  blockers := public.product_publication_blockers(p_product_id);
  if array_length(blockers, 1) is not null then
    raise exception 'publication blocked: %', array_to_string(blockers, ', ');
  end if;

  update public.products
  set editorial_status = 'published', lifecycle_status = 'active'
  where id = p_product_id;

  perform public.write_audit_event(
    'product.publish', 'product', p_product_id,
    jsonb_build_object('editorial_status', 'published'),
    case when v_actor is null then 'service' else null end
  );
  return p_product_id;
end;
$$;

revoke all on function public.publish_product(uuid) from public, anon;
grant execute on function public.publish_product(uuid) to authenticated, service_role;

-- Archive a product (explicit archive state, not deletion).
create or replace function public.archive_product(p_product_id uuid, p_reason text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (public.is_service_role() or public.has_permission('products.archive')) then
    raise exception 'forbidden: products.archive permission required';
  end if;
  if not exists (select 1 from public.products where id = p_product_id) then
    raise exception 'product not found';
  end if;

  update public.products
  set lifecycle_status = 'archived', editorial_status = 'archived'
  where id = p_product_id;

  perform public.write_audit_event(
    'product.archive', 'product', p_product_id,
    jsonb_build_object('reason', p_reason, 'lifecycle_status', 'archived')
  );
  return p_product_id;
end;
$$;

revoke all on function public.archive_product(uuid, text) from public, anon;
grant execute on function public.archive_product(uuid, text) to authenticated, service_role;

-- ============ Offer publication gate ============
-- An offer may only become public-facing when the product passes the
-- product gate AND the merchant/program chain is eligible. Returns
-- blockers; empty = eligible.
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
  if o.last_verified_at is null then blockers := array_append(blockers, 'offer_unverified'); end if;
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

  -- The underlying product must itself be publishable.
  blockers := blockers || public.product_publication_blockers(o.product_id);

  return blockers;
end;
$$;

revoke all on function public.offer_publication_blockers(uuid) from public, anon;
grant execute on function public.offer_publication_blockers(uuid) to authenticated, service_role;

-- ============ Content publication ============
-- Publish a specific approved content version. Binds approval to the
-- exact version; subsequent edits create new versions and cannot alter
-- what is live.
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

  -- Approval must exist for THIS version (a review record approving it).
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

  insert into public.publication_records (content_item_id, content_version_id, published_by)
  values (p_item_id, p_version_id, auth.uid());

  perform public.write_audit_event(
    'content.publish', 'content_item', p_item_id,
    jsonb_build_object('version_id', p_version_id, 'kind', v_item.kind)
  );
  return p_version_id;
end;
$$;

revoke all on function public.publish_content_item(uuid, uuid) from public, anon;
grant execute on function public.publish_content_item(uuid, uuid) to authenticated, service_role;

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

revoke all on function public.unpublish_content_item(uuid, text) from public, anon;
grant execute on function public.unpublish_content_item(uuid, text) to authenticated, service_role;

-- ============ Safety auto-block ============
-- When an unresolved critical flag exists, immediately remove the product
-- from publishable state. Public views already filter, but this also stops
-- the editorial_status='published' record itself until a reviewer acts.
create or replace function public.safety_flag_blocks_product()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.severity = 'critical'
     and new.resolution_status = 'open'
     and new.verification_status in ('unverified', 'under_review', 'confirmed') then
    update public.products
    set safety_review_status = 'flagged'
    where id = new.product_id
      and safety_review_status = 'cleared';

    perform public.write_audit_event(
      'safety.flag_block', 'product', new.product_id,
      jsonb_build_object('flag_id', new.id, 'severity', new.severity::text,
                         'concern_type', new.concern_type::text)
    );
  end if;
  return new;
end;
$$;

revoke all on function public.safety_flag_blocks_product() from public, anon, authenticated;

create trigger product_safety_flags_block_trg
  after insert or update on public.product_safety_flags
  for each row execute function public.safety_flag_blocks_product();

-- ============ Role grants (privileged only) ============
-- Admins may grant roles but never to themselves; service role may grant
-- any role (used by bootstrap and server-side admin ops).
create or replace function public.admin_grant_role(p_user_id uuid, p_role_key text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role_id uuid;
  v_new_id uuid;
begin
  if public.is_service_role() then
    null; -- service role: full grant power
  elsif public.has_permission('admin.roles.manage') then
    if auth.uid() = p_user_id then
      raise exception 'cannot grant roles to yourself';
    end if;
  else
    raise exception 'forbidden: admin.roles.manage permission required';
  end if;

  select id into v_role_id from public.roles where key = p_role_key and is_active;
  if v_role_id is null then
    raise exception 'unknown or inactive role: %', p_role_key;
  end if;

  insert into public.user_roles (user_id, role_id, granted_by)
  values (p_user_id, v_role_id, auth.uid())
  on conflict (user_id, role_id) do nothing
  returning id into v_new_id;

  perform public.write_audit_event(
    'role.grant', 'user', p_user_id,
    jsonb_build_object('role', p_role_key)
  );
  return p_user_id;
end;
$$;

revoke all on function public.admin_grant_role(uuid, text) from public, anon;
grant execute on function public.admin_grant_role(uuid, text) to authenticated, service_role;

create or replace function public.admin_revoke_role(p_user_id uuid, p_role_key text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role_id uuid;
begin
  if public.is_service_role() then
    null;
  elsif public.has_permission('admin.roles.manage') then
    if auth.uid() = p_user_id then
      raise exception 'cannot revoke your own roles';
    end if;
  else
    raise exception 'forbidden: admin.roles.manage permission required';
  end if;

  select id into v_role_id from public.roles where key = p_role_key;
  delete from public.user_roles
  where user_id = p_user_id and role_id = v_role_id;

  perform public.write_audit_event(
    'role.revoke', 'user', p_user_id,
    jsonb_build_object('role', p_role_key)
  );
  return p_user_id;
end;
$$;

revoke all on function public.admin_revoke_role(uuid, text) from public, anon;
grant execute on function public.admin_revoke_role(uuid, text) to authenticated, service_role;

-- ============ First-admin bootstrap (SPEC-03 §23) ============
-- Operator-run via service role only. Idempotent. No default passwords,
-- no hardcoded emails — the operator supplies the auth user email or UUID.
create or replace function public.admin_bootstrap(p_email text default null, p_user_id uuid default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
begin
  if not public.is_service_role() then
    raise exception 'bootstrap requires the service role';
  end if;
  if (p_email is null) = (p_user_id is null) then
    raise exception 'provide exactly one of p_email or p_user_id';
  end if;

  if p_user_id is not null then
    v_user_id := p_user_id;
  else
    select id into v_user_id from auth.users where email = p_email;
  end if;
  if v_user_id is null then
    raise exception 'no auth user found for the supplied identifier — invite/create the user in Supabase Auth first';
  end if;

  -- Ensure a profile exists (trigger may have already created it).
  insert into public.profiles (id) values (v_user_id) on conflict (id) do nothing;

  perform public.admin_grant_role(v_user_id, 'super_admin');

  perform public.write_audit_event(
    'admin.bootstrap', 'user', v_user_id,
    jsonb_build_object('role', 'super_admin', 'method', 'operator_bootstrap'),
    'bootstrap'
  );
  return v_user_id;
end;
$$;

revoke all on function public.admin_bootstrap(text, uuid) from public, anon, authenticated;
grant execute on function public.admin_bootstrap(text, uuid) to service_role;
