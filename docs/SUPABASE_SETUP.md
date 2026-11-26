# Supabase Setup — Milo's Pet World (SPEC-03 §27)

## 1. Project

- Production project: Supabase project under the Milo's Pet World
  organization. Verify the project ref before applying anything.
- Region: choose closest to the primary audience (e.g. `us-east-1`).

## 2. Environment variables

| Variable | Where | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel + local `.env.local` | `https://<ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel + local | public anon key — safe in browser |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel + local, **server-only** | mark Sensitive in Vercel; never `NEXT_PUBLIC_` |
| `DATABASE_URL` | local/operator scripts only | pooler URI for migrations; **never** commit |

The app runs fully without these vars (safe no-op clients); admin auth and
database features activate only when configured.

## 3. Apply migrations

```bash
# Option A — Supabase CLI (recommended)
supabase link --project-ref <ref>
supabase db push          # applies supabase/migrations in order

# Option B — psql with the pooler/direct URI
psql "$DATABASE_URL" -f supabase/migrations/0001_init.sql   # …through 0016
# or concatenate in order:
for f in supabase/migrations/*.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"; done
```

`supabase/seed.sql` is intentionally empty of inserts — all reference
data (roles, permissions, markets, pet types, categories, needs, rubrics,
feature flags) ships inside migration `0015_reference_data.sql` so it is
transactional and ordered correctly.

## 4. Auth configuration (dashboard)

- Authentication → Sign In / Providers: **disable public sign-ups**
  (no registration UI exists; enforce server-side here).
- Authentication → Email Templates → Reset Password: set redirect URL to
  `https://milospetworld.com/admin/reset-password` and add it to the
  redirect allowlist.
- Authentication → Rate Limits: defaults apply; tighten if needed.
- Site URL: `https://milospetworld.com`.

## 5. Storage

Migration `0014` creates buckets when the `storage` schema exists
(Supabase only — skipped in local PGlite tests):

| Bucket | Public | Size limit | MIME |
|---|---|---|---|
| `brand-assets` | yes | 5 MB | webp/png/jpeg/svg/x-icon |
| `product-media` | yes | 10 MB | webp/png/jpeg/avif |
| `editorial-media` | yes | 10 MB | webp/png/jpeg/avif |
| `research-private` | **no** | 25 MB | pdf/png/jpeg/txt |

Writes require `media.manage`/`research.manage` permissions; reads on
`research-private` are staff-only. File scanning/clamav is a documented
future requirement — do not upload untrusted files until then.

## 6. First admin

Follow `docs/ADMIN_BOOTSTRAP.md` — invite the auth user, then run
`admin_bootstrap(p_email => '…')` as service_role.

## 7. Verify

```sql
select count(*) from pg_tables where schemaname='public';   -- ~76
select count(*) from pg_policies where schemaname='public'; -- ~158
select * from public.public_products;                       -- empty until SPEC-04
select key, enabled from public.feature_flags;              -- all false
```

Local equivalent (no remote needed): `npx vitest run tests/unit/database.test.ts`
applies every migration to real PostgreSQL (PGlite) and exercises RLS.
