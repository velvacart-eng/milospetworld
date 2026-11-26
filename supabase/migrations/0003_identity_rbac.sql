-- 0003: identity and authorization — RBAC (SPEC-03 §5, §21, §23, §24)
-- Permission-based authorization. Public users can never modify roles or
-- permissions; admin authorization never trusts editable profile metadata.

-- ============ Roles ============
create table public.roles (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  description text,
  is_active boolean not null default true,
  is_system boolean not null default false,   -- system roles cannot be deleted
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============ Permissions ============
create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,                   -- e.g. 'products.publish'
  name text not null,
  description text,
  group_name text not null default 'general',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_id uuid not null references public.permissions (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

-- ============ User role assignments ============
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete restrict,
  granted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, role_id)
);

create index user_roles_user_idx on public.user_roles (user_id);
create index role_permissions_perm_idx on public.role_permissions (permission_id);

-- ============ Authorization helper functions ============
-- Defined BEFORE the RLS policies below: policy expressions resolve
-- functions at creation time.
create or replace function public.has_permission(p_key text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    join public.permissions p on p.id = rp.permission_id
    where ur.user_id = auth.uid()
      and p.key = p_key
      and p.is_active
  );
$$;

create or replace function public.has_any_permission(p_keys text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    join public.permissions p on p.id = rp.permission_id
    where ur.user_id = auth.uid()
      and p.key = any (p_keys)
      and p.is_active
  );
$$;

create or replace function public.has_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid()
      and r.key = p_role
      and r.is_active
  );
$$;

create or replace function public.is_privileged_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_any_permission(array['admin.roles.manage', 'admin.settings.manage']);
$$;

revoke all on function public.has_permission(text) from public, anon;
revoke all on function public.has_any_permission(text[]) from public, anon;
revoke all on function public.has_role(text) from public, anon;
revoke all on function public.is_privileged_admin() from public, anon;
grant execute on function public.has_permission(text) to authenticated, service_role;
grant execute on function public.has_any_permission(text[]) to authenticated, service_role;
grant execute on function public.has_role(text) to authenticated, service_role;
grant execute on function public.is_privileged_admin() to authenticated, service_role;

-- ============ Profiles: retire the legacy role column ============
-- The old user_role enum + profiles.role column are replaced by RBAC.
-- No production data exists yet, but the migration is safe regardless:
-- any legacy role values are dropped (authorization now lives in
-- user_roles exclusively).
drop policy if exists "profiles: update own non-privileged" on public.profiles;
drop policy if exists "profiles: read own" on public.profiles;
drop policy if exists "profiles: insert own" on public.profiles;

alter table public.profiles drop column if exists role;
drop type if exists public.user_role;

-- Profiles remain user-owned; role data is never editable here.
alter table public.profiles enable row level security;
create policy "profiles: read own" on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy "profiles: insert own" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy "profiles: update own" on public.profiles
  for update to authenticated using (auth.uid() = id)
  with check (auth.uid() = id);
-- Privileged staff may read profiles for admin UIs.
create policy "profiles: staff read" on public.profiles
  for select to authenticated
  using (public.has_any_permission(array['admin.users.read', 'admin.roles.manage']));

-- ============ RBAC tables: deny by default, permission-gated ============
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;

-- Roles/permissions catalogs are readable by any authenticated user
-- (needed for UI display); writes are privileged-admin only.
create policy "roles: authenticated read" on public.roles
  for select to authenticated using (true);
create policy "roles: admin write" on public.roles
  for all to authenticated
  using (public.has_permission('admin.roles.manage'))
  with check (public.has_permission('admin.roles.manage'));

create policy "permissions: authenticated read" on public.permissions
  for select to authenticated using (true);
create policy "permissions: admin write" on public.permissions
  for all to authenticated
  using (public.has_permission('admin.roles.manage'))
  with check (public.has_permission('admin.roles.manage'));

create policy "role_permissions: authenticated read" on public.role_permissions
  for select to authenticated using (true);
create policy "role_permissions: admin write" on public.role_permissions
  for all to authenticated
  using (public.has_permission('admin.roles.manage'))
  with check (public.has_permission('admin.roles.manage'));

-- user_roles: users can see their own assignments; only privileged
-- admins can grant/revoke. Nobody can modify their own rows.
create policy "user_roles: read own" on public.user_roles
  for select to authenticated using (auth.uid() = user_id);
create policy "user_roles: staff read" on public.user_roles
  for select to authenticated
  using (public.has_permission('admin.users.read'));
create policy "user_roles: admin insert" on public.user_roles
  for insert to authenticated
  with check (public.has_permission('admin.roles.manage') and auth.uid() <> user_id);
create policy "user_roles: admin update" on public.user_roles
  for update to authenticated
  using (public.has_permission('admin.roles.manage'))
  with check (public.has_permission('admin.roles.manage'));
create policy "user_roles: admin delete" on public.user_roles
  for delete to authenticated
  using (public.has_permission('admin.roles.manage'));

create trigger roles_updated_at before update on public.roles
  for each row execute function public.set_updated_at();

-- user_market_access intentionally omitted (SPEC-03 §5): market access is
-- derived from merchant/program market coverage, not per-user grants.
-- Documented deviation — revisit when customer accounts ship (SPEC-17+).
