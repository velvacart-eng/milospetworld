-- 0023: SPEC-06 admin workspace support.
-- Forward-only. Adds: permission-set helper for admin UI gating,
-- super_admin grant/revoke hardening (last-admin protection,
-- super_admin-only super_admin management), and indexes that support
-- admin list/filter/sort queries. No previously applied objects change
-- semantics for existing callers.

-- ============ my_permissions(): caller's active permission keys ============
-- Lets the admin shell render permission-aware navigation with ONE rpc
-- instead of N has_permission() round-trips. Returns only keys; no data.
create or replace function public.my_permissions()
returns setof text
language sql
stable
security definer
set search_path = public
as $$
  select p.key
  from public.user_roles ur
  join public.roles r on r.id = ur.role_id
  join public.role_permissions rp on rp.role_id = r.id
  join public.permissions p on p.id = rp.permission_id
  where ur.user_id = auth.uid()
    and r.is_active
    and p.is_active;
$$;

revoke all on function public.my_permissions() from public, anon;
grant execute on function public.my_permissions() to authenticated, service_role;

-- ============ super_admin grant/revoke hardening ============
-- SPEC-06 §19/§27: only an existing super_admin may grant or revoke the
-- super_admin role, and the last active super_admin can never be removed.
-- admin_grant_role / admin_revoke_role keep their existing permission
-- checks; these add role-target restrictions on top.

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
    -- Only a super_admin may create another super_admin.
    if p_role_key = 'super_admin' and not public.has_role('super_admin') then
      raise exception 'forbidden: only super_admin may grant super_admin';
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

create or replace function public.admin_revoke_role(p_user_id uuid, p_role_key text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role_id uuid;
  v_super_admins int;
begin
  if public.is_service_role() then
    null;
  elsif public.has_permission('admin.roles.manage') then
    if auth.uid() = p_user_id then
      raise exception 'cannot revoke your own roles';
    end if;
    if p_role_key = 'super_admin' and not public.has_role('super_admin') then
      raise exception 'forbidden: only super_admin may revoke super_admin';
    end if;
  else
    raise exception 'forbidden: admin.roles.manage permission required';
  end if;

  select id into v_role_id from public.roles where key = p_role_key;
  if v_role_id is null then
    raise exception 'unknown role: %', p_role_key;
  end if;

  -- Never remove the last active super_admin (SPEC-06 §19).
  if p_role_key = 'super_admin' then
    select count(distinct ur.user_id) into v_super_admins
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where r.key = 'super_admin' and r.is_active;
    if v_super_admins <= 1 then
      raise exception 'cannot revoke the last active super_admin';
    end if;
  end if;

  delete from public.user_roles
  where user_id = p_user_id and role_id = v_role_id;

  perform public.write_audit_event(
    'role.revoke', 'user', p_user_id,
    jsonb_build_object('role', p_role_key)
  );
  return p_user_id;
end;
$$;

revoke all on function public.admin_grant_role(uuid, text) from public, anon;
grant execute on function public.admin_grant_role(uuid, text) to authenticated, service_role;
revoke all on function public.admin_revoke_role(uuid, text) from public, anon;
grant execute on function public.admin_revoke_role(uuid, text) to authenticated, service_role;

-- ============ Admin query indexes ============
-- Products list: sort by updated_at, filter by status columns.
create index if not exists products_admin_sort_idx
  on public.products (updated_at desc);
create index if not exists products_lifecycle_idx
  on public.products (lifecycle_status, editorial_status);

-- Audit log viewer: range scans + filters.
create index if not exists audit_events_created_idx
  on public.audit_events (created_at desc);
create index if not exists audit_events_target_idx
  on public.audit_events (target_type, target_id);
create index if not exists audit_events_actor_idx
  on public.audit_events (actor_id);

-- Safety workspace: open flags per product.
create index if not exists product_safety_flags_open_idx
  on public.product_safety_flags (product_id)
  where resolution_status = 'open';

-- Research workspace queues.
create index if not exists research_tasks_status_idx
  on public.research_tasks (status, priority);
create index if not exists research_runs_status_idx
  on public.research_runs (status);

-- Editorial workspace queues.
create index if not exists content_items_workflow_idx
  on public.content_items (workflow_status, kind);

-- Media studio browsing.
create index if not exists media_generation_assets_status_idx
  on public.media_generation_assets (status, created_at desc);

-- Background jobs / system health.
create index if not exists background_jobs_status_idx
  on public.background_jobs (status, queue);

-- Affiliate workspace.
create index if not exists product_offers_product_idx
  on public.product_offers (product_id);
create index if not exists affiliate_programs_status_idx
  on public.affiliate_programs (status, partner_status);

-- Taxonomy: product counts per category for admin list badges.
create index if not exists product_categories_category_idx
  on public.product_categories (category_id);
create index if not exists product_customer_needs_need_idx
  on public.product_customer_needs (customer_need_id);
create index if not exists brand_markets_brand_idx
  on public.brand_markets (brand_id);
create index if not exists category_customer_needs_need_idx
  on public.category_customer_needs (customer_need_id);
