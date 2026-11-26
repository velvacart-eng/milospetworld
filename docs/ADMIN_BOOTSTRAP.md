# Administrator Bootstrap (SPEC-03 §23)

One-time, operator-run procedure to create the first `super_admin`.
Requires the **service role** — it cannot be executed by ordinary users,
and there is no hardcoded owner email anywhere in the codebase.

## Prerequisites

1. Migrations applied to the target Supabase project (see
   `docs/SUPABASE_SETUP.md`).
2. A Supabase Auth user exists for the administrator — invite them via
   Dashboard → Authentication → Users → "Invite user" (or create with a
   temporary password they must change). **No default passwords** are
   set by this procedure.
3. `SUPABASE_SERVICE_ROLE_KEY` available to the operator's environment.

## Procedure

Using the Supabase SQL editor (or `psql` with the service connection),
run **as service_role** — e.g. via the Management API or a server script
using `createPrivilegedClient()`:

```sql
-- By email (recommended — operator supplies the address explicitly):
select public.admin_bootstrap(p_email => 'admin@example.com');

-- Or by auth user UUID:
select public.admin_bootstrap(p_user_id => '00000000-0000-0000-0000-000000000000');
```

The function:

- runs `SECURITY DEFINER`, executable **only** by `service_role`
  (`revoke all … from public, anon, authenticated`)
- requires exactly one of `p_email` / `p_user_id`
- ensures a `profiles` row exists (signup trigger normally creates it)
- grants the `super_admin` role via `admin_grant_role` — transactional,
  idempotent (`unique(user_id, role_id)` + `on conflict do nothing`)
- writes an `audit_events` row (`admin.bootstrap`)

## Verification

```sql
select r.key from public.user_roles ur
join public.roles r on r.id = ur.role_id
join auth.users u on u.id = ur.user_id
where u.email = 'admin@example.com';
-- expect: super_admin
```

Then sign in at `/admin` — the landing page confirms identity, roles and
permission-based access.

## Subsequent admins

Use `admin_grant_role(user_id, role_key)` / `admin_revoke_role(...)` from
an authenticated `super_admin` session (or service role). Admins cannot
grant or revoke their own roles; every grant/revoke is audit-logged.
