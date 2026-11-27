-- 0025: SPEC-06 review hardening (issue #6, second round).
-- Forward-only; 0023/0024 already applied and are not modified.
--
-- 1) _admin_assert_uuids_exist / _admin_require are internal helpers:
--    direct EXECUTE is revoked from every API role (they only run inside
--    SECURITY DEFINER callers, where privileges resolve as the owner), and
--    the existence helper now whitelists the only relations it may probe —
--    closing the cross-table existence oracle.
-- 2) Parent-row locks (SELECT ... FOR UPDATE) serialize concurrent saves on
--    the same product / brand / need so taxonomy+core replacement cannot
--    interleave.
-- 3) admin_revoke_role takes a transaction-scoped advisory lock around the
--    last-super_admin count check, closing the concurrent-revocation race.

-- ============ helpers: internal-only + relation whitelist ============
create or replace function public._admin_require(p_permission text)
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not (public.is_service_role() or public.has_permission(p_permission)) then
    raise exception 'forbidden: % permission required', p_permission;
  end if;
end;
$$;

-- Internal helper: callable only from other SECURITY DEFINER functions
-- (nested calls execute as the function owner). Direct API calls denied.
revoke all on function public._admin_require(text)
  from public, anon, authenticated, service_role;

create or replace function public._admin_assert_uuids_exist(
  p_ids uuid[],
  p_table regclass,
  p_label text
)
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_distinct int;
  v_found int;
begin
  -- Whitelist: only the association targets used by the admin RPCs.
  if p_table <> all (array[
    'public.categories'::regclass,
    'public.customer_needs'::regclass,
    'public.markets'::regclass
  ]) then
    raise exception 'unsupported relation for id validation';
  end if;

  if p_ids is null then return; end if;
  select count(distinct x), count(*) into v_distinct, v_found
  from unnest(p_ids) as x;
  if v_distinct <> v_found then
    raise exception 'duplicate % id in request', p_label;
  end if;
  execute format('select count(*) from %s where id = any($1)', p_table)
    into v_found
    using p_ids;
  if coalesce(array_length(p_ids, 1), 0) > 0 and v_found <> array_length(p_ids, 1) then
    raise exception 'unknown or inactive % id in request', p_label;
  end if;
end;
$$;

revoke all on function public._admin_assert_uuids_exist(uuid[], regclass, text)
  from public, anon, authenticated, service_role;

-- ============ products: parent-row lock ============
create or replace function public.admin_save_product(
  p_product_id uuid,
  p_fields jsonb,
  p_primary_category_id uuid default null,
  p_category_ids uuid[] default '{}',
  p_need_ids uuid[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := p_product_id;
  v_slug text;
  v_name text;
  v_type text;
  v_brand uuid;
  v_pet uuid;
  v_set text := '';
  v_col text;
begin
  perform public._admin_require('products.write');

  -- Serialize concurrent writers on the same product row so core-field and
  -- association replacement cannot interleave (issue #6 review).
  if p_product_id is not null then
    perform 1 from public.products where id = p_product_id for update;
  end if;

  if p_fields is null or jsonb_typeof(p_fields) <> 'object' then
    raise exception 'invalid product payload';
  end if;

  -- Slug uniqueness is checked whenever a slug is supplied (create or update).
  v_slug := nullif(btrim(coalesce(p_fields->>'slug', '')), '');
  if p_product_id is null or p_fields ? 'slug' then
    if v_slug is null
       or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
       or char_length(v_slug) < 2 or char_length(v_slug) > 120 then
      raise exception 'invalid product slug';
    end if;
    if exists (
      select 1 from public.products
      where slug = v_slug and id is distinct from v_id
    ) then
      raise exception 'slug "%" is already in use', v_slug;
    end if;
  end if;

  -- Referenced entities must exist when supplied (cross-entity writes rejected).
  if p_fields ? 'brand_id' then
    v_brand := nullif(p_fields->>'brand_id', '')::uuid;
    if v_brand is not null and not exists (select 1 from public.brands where id = v_brand) then
      raise exception 'unknown brand id';
    end if;
  end if;
  if p_fields ? 'pet_type_id' then
    v_pet := nullif(p_fields->>'pet_type_id', '')::uuid;
    if v_pet is not null and not exists (select 1 from public.pet_types where id = v_pet) then
      raise exception 'unknown pet_type id';
    end if;
  end if;
  perform public._admin_assert_uuids_exist(p_category_ids, 'public.categories'::regclass, 'category');
  perform public._admin_assert_uuids_exist(p_need_ids, 'public.customer_needs'::regclass, 'customer need');

  -- Primary must be part of the assigned category set when provided.
  if p_primary_category_id is not null
     and not (p_primary_category_id = any(coalesce(p_category_ids, '{}'))) then
    raise exception 'primary category must be one of the assigned categories';
  end if;

  if p_product_id is null then
    -- Create requires the mandatory core fields.
    v_name := btrim(coalesce(p_fields->>'name', ''));
    v_type := coalesce(nullif(p_fields->>'product_type', ''), 'physical');
    if v_name = '' or char_length(v_name) > 200 then
      raise exception 'product name is required (max 200 chars)';
    end if;
    if v_slug is null then
      raise exception 'product slug is required';
    end if;
    if v_type not in ('physical', 'digital') then
      raise exception 'invalid product_type';
    end if;

    insert into public.products (
      slug, name, product_type, brand_id, pet_type_id,
      short_description, summary, description, manufacturer_ref,
      official_url, is_digital_download, created_by
    ) values (
      v_slug, v_name, v_type::public.product_type,
      coalesce(v_brand, nullif(p_fields->>'brand_id', '')::uuid),
      coalesce(v_pet, nullif(p_fields->>'pet_type_id', '')::uuid),
      nullif(btrim(coalesce(p_fields->>'short_description', '')), ''),
      nullif(btrim(coalesce(p_fields->>'summary', '')), ''),
      nullif(btrim(coalesce(p_fields->>'description', '')), ''),
      nullif(btrim(coalesce(p_fields->>'manufacturer_ref', '')), ''),
      nullif(btrim(coalesce(p_fields->>'official_url', '')), ''),
      coalesce((p_fields->>'is_digital_download')::boolean, v_type = 'digital'),
      auth.uid()
    )
    returning id into v_id;
  else
    if not exists (select 1 from public.products where id = v_id) then
      raise exception 'product not found';
    end if;

    -- Update applies only the whitelisted keys actually present in p_fields.
    foreach v_col in array array[
      'slug', 'name', 'product_type', 'brand_id', 'pet_type_id',
      'short_description', 'summary', 'description',
      'manufacturer_ref', 'official_url', 'is_digital_download'
    ] loop
      if p_fields ? v_col then
        v_set := v_set || case when v_set = '' then '' else ', ' end
          || case v_col
               when 'is_digital_download' then format('%I = %L::boolean', v_col, p_fields->>v_col)
               when 'brand_id' then format('%I = nullif(%L, '''')::uuid', v_col, p_fields->>v_col)
               when 'pet_type_id' then format('%I = nullif(%L, '''')::uuid', v_col, p_fields->>v_col)
               when 'product_type' then format('%I = %L::public.product_type', v_col, p_fields->>v_col)
               when 'name' then format('%I = btrim(%L)', v_col, p_fields->>v_col)
               else format('%I = nullif(btrim(%L), '''')', v_col, p_fields->>v_col)
             end;
      end if;
    end loop;

    if v_set <> '' then
      -- Guard name/product_type sanity when supplied.
      if p_fields ? 'name' and btrim(coalesce(p_fields->>'name', '')) = '' then
        raise exception 'product name cannot be empty';
      end if;
      if p_fields ? 'product_type'
         and coalesce(p_fields->>'product_type', '') not in ('physical', 'digital') then
        raise exception 'invalid product_type';
      end if;
      execute format('update public.products set %s where id = $1', v_set)
        using v_id;
    end if;
  end if;

  -- Replace associations atomically (same transaction, parent row locked).
  delete from public.product_categories where product_id = v_id;
  if coalesce(array_length(p_category_ids, 1), 0) > 0 then
    insert into public.product_categories (product_id, category_id, is_primary)
    select v_id, c, (c = p_primary_category_id)
    from unnest(p_category_ids) as c;
  end if;

  delete from public.product_customer_needs where product_id = v_id;
  if coalesce(array_length(p_need_ids, 1), 0) > 0 then
    insert into public.product_customer_needs (product_id, customer_need_id)
    select v_id, n from unnest(p_need_ids) as n;
  end if;

  perform public.write_audit_event(
    case when p_product_id is null then 'product.create' else 'product.update' end,
    'product', v_id,
    jsonb_build_object(
      'slug', v_slug,
      'categories', coalesce(p_category_ids, '{}'),
      'primary_category_id', p_primary_category_id,
      'needs', coalesce(p_need_ids, '{}')
    )
  );

  return v_id;
end;
$$;

revoke all on function public.admin_save_product(uuid, jsonb, uuid, uuid[], uuid[]) from public, anon;
grant execute on function public.admin_save_product(uuid, jsonb, uuid, uuid[], uuid[]) to authenticated, service_role;

-- Associations-only variant for the taxonomy tab (no core field writes).
create or replace function public.admin_set_product_taxonomy(
  p_product_id uuid,
  p_primary_category_id uuid,
  p_category_ids uuid[],
  p_need_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._admin_require('products.write');

  -- Lock the parent row so concurrent taxonomy saves serialize.
  perform 1 from public.products where id = p_product_id for update;
  if not exists (select 1 from public.products where id = p_product_id) then
    raise exception 'product not found';
  end if;

  perform public._admin_assert_uuids_exist(p_category_ids, 'public.categories'::regclass, 'category');
  perform public._admin_assert_uuids_exist(p_need_ids, 'public.customer_needs'::regclass, 'customer need');
  if p_primary_category_id is not null
     and not (p_primary_category_id = any(coalesce(p_category_ids, '{}'))) then
    raise exception 'primary category must be one of the assigned categories';
  end if;

  delete from public.product_categories where product_id = p_product_id;
  if coalesce(array_length(p_category_ids, 1), 0) > 0 then
    insert into public.product_categories (product_id, category_id, is_primary)
    select p_product_id, c, (c = p_primary_category_id)
    from unnest(p_category_ids) as c;
  end if;

  delete from public.product_customer_needs where product_id = p_product_id;
  if coalesce(array_length(p_need_ids, 1), 0) > 0 then
    insert into public.product_customer_needs (product_id, customer_need_id)
    select p_product_id, n from unnest(p_need_ids) as n;
  end if;

  perform public.write_audit_event(
    'product.taxonomy', 'product', p_product_id,
    jsonb_build_object(
      'primary_category_id', p_primary_category_id,
      'categories', coalesce(p_category_ids, '{}'),
      'needs', coalesce(p_need_ids, '{}')
    )
  );
  return p_product_id;
end;
$$;

revoke all on function public.admin_set_product_taxonomy(uuid, uuid, uuid[], uuid[]) from public, anon;
grant execute on function public.admin_set_product_taxonomy(uuid, uuid, uuid[], uuid[]) to authenticated, service_role;

-- ============ brands: parent-row lock ============
create or replace function public.admin_save_brand(
  p_brand_id uuid,
  p_fields jsonb,
  p_market_ids uuid[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := p_brand_id;
  v_slug text;
  v_name text;
begin
  perform public._admin_require('taxonomy.manage');
  if p_fields is null or jsonb_typeof(p_fields) <> 'object' then
    raise exception 'invalid brand payload';
  end if;

  v_slug := btrim(coalesce(p_fields->>'slug', ''));
  v_name := btrim(coalesce(p_fields->>'name', ''));
  if v_name = '' or char_length(v_name) > 160 then
    raise exception 'brand name is required (max 160 chars)';
  end if;
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_slug) < 2 or char_length(v_slug) > 120 then
    raise exception 'invalid brand slug';
  end if;
  if exists (
    select 1 from public.brands where slug = v_slug and id is distinct from v_id
  ) then
    raise exception 'slug "%" is already in use', v_slug;
  end if;

  perform public._admin_assert_uuids_exist(p_market_ids, 'public.markets'::regclass, 'market');

  if v_id is null then
    insert into public.brands (slug, name, description, official_url, logo_url)
    values (
      v_slug, v_name,
      nullif(btrim(coalesce(p_fields->>'description', '')), ''),
      nullif(btrim(coalesce(p_fields->>'official_url', '')), ''),
      nullif(btrim(coalesce(p_fields->>'logo_url', '')), '')
    )
    returning id into v_id;
  else
    -- Lock the parent row so concurrent brand saves serialize.
    perform 1 from public.brands where id = v_id for update;
    if not exists (select 1 from public.brands where id = v_id) then
      raise exception 'brand not found';
    end if;
    update public.brands set
      slug = v_slug,
      name = v_name,
      description = nullif(btrim(coalesce(p_fields->>'description', '')), ''),
      official_url = nullif(btrim(coalesce(p_fields->>'official_url', '')), ''),
      logo_url = nullif(btrim(coalesce(p_fields->>'logo_url', '')), '')
    where id = v_id;
  end if;

  delete from public.brand_markets where brand_id = v_id;
  if coalesce(array_length(p_market_ids, 1), 0) > 0 then
    insert into public.brand_markets (brand_id, market_id, is_active)
    select v_id, mk, true from unnest(p_market_ids) as mk;
  end if;

  perform public.write_audit_event(
    case when p_brand_id is null then 'brand.create' else 'brand.update' end,
    'brand', v_id,
    jsonb_build_object('slug', v_slug, 'markets', coalesce(p_market_ids, '{}'))
  );
  return v_id;
end;
$$;

revoke all on function public.admin_save_brand(uuid, jsonb, uuid[]) from public, anon;
grant execute on function public.admin_save_brand(uuid, jsonb, uuid[]) to authenticated, service_role;

-- ============ customer needs: parent-row lock ============
create or replace function public.admin_save_need(
  p_need_id uuid,
  p_fields jsonb,
  p_category_ids uuid[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := p_need_id;
  v_slug text;
  v_name text;
  v_pet uuid;
  v_sort int;
  v_active boolean;
begin
  perform public._admin_require('taxonomy.manage');
  if p_fields is null or jsonb_typeof(p_fields) <> 'object' then
    raise exception 'invalid need payload';
  end if;

  v_slug := btrim(coalesce(p_fields->>'slug', ''));
  v_name := btrim(coalesce(p_fields->>'name', ''));
  v_pet := nullif(p_fields->>'pet_type_id', '')::uuid;
  v_sort := coalesce((p_fields->>'sort_order')::int, 0);
  v_active := coalesce((p_fields->>'is_active')::boolean, true);

  if v_name = '' or char_length(v_name) > 160 then
    raise exception 'need name is required (max 160 chars)';
  end if;
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_slug) < 2 or char_length(v_slug) > 120 then
    raise exception 'invalid need slug';
  end if;
  if v_pet is null or not exists (select 1 from public.pet_types where id = v_pet) then
    raise exception 'a valid pet_type_id is required';
  end if;
  if exists (
    select 1 from public.customer_needs where slug = v_slug and id is distinct from v_id
  ) then
    raise exception 'slug "%" is already in use', v_slug;
  end if;

  perform public._admin_assert_uuids_exist(p_category_ids, 'public.categories'::regclass, 'category');

  if v_id is null then
    insert into public.customer_needs (pet_type_id, slug, name, description, sort_order, is_active)
    values (
      v_pet, v_slug, v_name,
      nullif(btrim(coalesce(p_fields->>'description', '')), ''),
      v_sort, v_active
    )
    returning id into v_id;
  else
    -- Lock the parent row so concurrent need saves serialize.
    perform 1 from public.customer_needs where id = v_id for update;
    if not exists (select 1 from public.customer_needs where id = v_id) then
      raise exception 'customer need not found';
    end if;
    update public.customer_needs set
      pet_type_id = v_pet,
      slug = v_slug,
      name = v_name,
      description = nullif(btrim(coalesce(p_fields->>'description', '')), ''),
      sort_order = v_sort,
      is_active = v_active
    where id = v_id;
  end if;

  delete from public.category_customer_needs where customer_need_id = v_id;
  if coalesce(array_length(p_category_ids, 1), 0) > 0 then
    insert into public.category_customer_needs (category_id, customer_need_id)
    select c, v_id from unnest(p_category_ids) as c;
  end if;

  perform public.write_audit_event(
    case when p_need_id is null then 'need.create' else 'need.update' end,
    'customer_need', v_id,
    jsonb_build_object('slug', v_slug, 'pet_type_id', v_pet, 'categories', coalesce(p_category_ids, '{}'))
  );
  return v_id;
end;
$$;

revoke all on function public.admin_save_need(uuid, jsonb, uuid[]) from public, anon;
grant execute on function public.admin_save_need(uuid, jsonb, uuid[]) to authenticated, service_role;

-- ============ last-super_admin race: advisory lock ============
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

  -- Never remove the last active super_admin (SPEC-06 §19). The advisory
  -- lock serializes concurrent super_admin revocations so two callers
  -- cannot both pass the count check and leave zero super_admins.
  if p_role_key = 'super_admin' then
    perform pg_advisory_xact_lock(hashtext('admin_revoke_role.super_admin'), 0);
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

revoke all on function public.admin_revoke_role(uuid, text) from public, anon;
grant execute on function public.admin_revoke_role(uuid, text) to authenticated, service_role;
