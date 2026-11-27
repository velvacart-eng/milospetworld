# SPEC-06 — Central Administration Dashboard & Catalogue Management

## 1. Executive summary

SPEC-06 delivers the central administration workspace for Milo's Pet World:
a permission-aware admin shell (collapsible sidebar, mobile drawer, topbar,
breadcrumbs, global search, account menu), a metrics dashboard, full product
catalogue management (list + 12-tab editor + creation workflow), taxonomy
management (categories, brands, customer needs), read-only workspaces for
markets/research/safety/editorial/affiliates, the SPEC-05 media studio
integrated into the new shell with search/filter/pagination, user & role
management, settings, audit log, system health, analytics, and permission-aware
global admin search.

All mutations go through server actions that independently verify
authentication and permissions; protected status columns remain behind the
controlled database functions from SPEC-03/04. Migration `0023` adds the
`my_permissions()` helper, super_admin grant/revoke hardening (only
super_admins may manage super_admin; the last active super_admin can never be
removed — including via the service role), and admin-query indexes.

## 2. Branch & commits

- Branch: `feat/spec-06-admin-dashboard`
- Base: `main` @ `8a09fcd` (SPEC-05/05A/05B merge)

## 3. Implemented routes

| Route | Functionality |
|---|---|
| `/admin` | Permission-aware metrics dashboard + recent activity |
| `/admin/products` | Search/sort/filter/paginated product table (URL state) |
| `/admin/products/new` | Draft product creation (physical/digital) |
| `/admin/products/[id]` | 12-tab product workspace |
| `/admin/categories` | Category CRUD, hierarchy, cycle-safe |
| `/admin/brands` | Brand CRUD + market associations |
| `/admin/needs` | Customer-need CRUD + category links |
| `/admin/markets` | Read-only market configuration (US only active) |
| `/admin/research` | Read-only research candidates/tasks/evidence |
| `/admin/safety` | Safety queue, flags, reviews (read-only + status via controlled fn) |
| `/admin/editorial` | Drafts, versions, assessments, blockers (read-only) |
| `/admin/affiliates` | Networks/merchants/programs/offers (read-only) |
| `/admin/media` | SPEC-05 studio + search/category/status filters/pagination |
| `/admin/analytics` | Click/conversion aggregates + import batches |
| `/admin/users` | Staff users, roles, permission matrix (grant/revoke) |
| `/admin/settings` | System settings, feature flags, AI providers/models/budgets |
| `/admin/audit` | Searchable, paginated, filterable audit log |
| `/admin/system` | Connectivity, jobs, AI reservations, orphans, flags |
| `/admin/search` + `/api/admin/search` | Permission-aware global search |
| `/admin/login`, `/admin/forgot-password`, `/admin/reset-password` | Preserved auth flows |

## 4. Working CRUD

- **Products**: create (always `draft` lifecycle/editorial/research/safety —
  never auto-marked), edit core fields, taxonomy assignment, identifiers,
  variants, features, specifications, attribute values, offers, internal
  notes. Archive via `archive_product()`; publish via `publish_product()`
  (publication gates enforced). Slug collisions and duplicate identifiers
  surface actionable errors (unique-violation mapping).
- **Categories**: name/slug/description/parent/order/active/image. Parent
  changes that would create a cycle are rejected by the
  `categories_no_cycle()` trigger (mapped to a friendly error). Referenced
  categories are deactivated, not deleted.
- **Brands**: name/slug/description/official URL/logo/market links.
  External URLs validated (http/https only).
- **Customer needs**: name/slug/description/pet type/order/active +
  category associations. Inactive needs stay off public pages.
- **Users & roles**: grant/revoke via `admin_grant_role`/`admin_revoke_role`
  RPCs only — self-grant/self-revoke blocked, non-super_admins cannot touch
  `super_admin`, last active super_admin protected even for service role.
- **Settings**: `system_settings` and `feature_flags` updates
  (`admin.settings.manage`); `ai_providers`/`ai_models`/`ai_budget_limits`
  (`ai.manage`). Secret values render as `•••••• (secret)` — the `value`
  column is replaced server-side before reaching the client; API keys and
  credentials are never returned.

## 5. Read-only / deferred modules

- **Markets**: configuration + offer/eligibility display only; US remains the
  sole active market. Activation is not exposed.
- **Research**: candidates, tasks, evidence, status — no AI execution,
  scraping, or discovery (SPEC-08–10).
- **Safety**: queue, flags (severity/verification/resolution), reviews,
  reviewer info. Status changes go through `set_product_safety_status()`;
  ordinary editors cannot clear restrictions; critical flags keep
  suppressing public exposure.
- **Editorial**: drafts, versions, assessments, review queue, blockers.
  No alternative publication path; `published`/`archived` only via the
  controlled functions.
- **Affiliates**: networks, merchants, programs (approval status, partner
  status, market eligibility, verification dates, price-display
  restrictions). Approval stays behind `affiliates.approve`; no monetization,
  redirects, or imports (SPEC-07).
- **Media**: generation remains disabled; budget $0; draft brand assets
  inactive; no provider calls made to render any admin page.

## 6. Database changes — migration `0023_admin_workspace.sql`

Applied remotely after local validation (130 functions, 166 policies).

- `public.my_permissions()` — SECURITY DEFINER setof-text helper returning
  the caller's active permission keys; one RPC for permission-aware nav.
  Revoked from `public`/`anon`; granted to `authenticated`/`service_role`.
- `admin_grant_role` / `admin_revoke_role` hardened: only an existing
  `super_admin` may grant or revoke `super_admin`; the last active
  `super_admin` cannot be removed by anyone including the service role.
  Existing `admin.roles.manage` gating, self-action protection, and audit
  events preserved.
- Indexes: `products_admin_sort_idx`, `products_lifecycle_idx`,
  `audit_events_{created,target,actor}_idx`, `product_safety_flags_open_idx`,
  `research_tasks_status_idx`, `research_runs_status_idx`,
  `content_items_workflow_idx`, `media_generation_assets_status_idx`,
  `background_jobs_status_idx`, `product_offers_product_idx`,
  `affiliate_programs_status_idx`, `product_categories_category_idx`,
  `product_customer_needs_need_idx`, `brand_markets_brand_idx`,
  `category_customer_needs_need_idx`.

No previously applied migration was modified. `src/types/database.ts`
regenerated (function signatures are generically typed — no diff).

## 6b. Migration `0024_atomic_admin_writes.sql` (review corrections)

ChatGPT review on issue #6 required atomic writes for every multi-table
admin mutation. Migration `0024` (forward-only, applied remotely) adds:

- `admin_save_product(product_id, fields jsonb, primary_category_id,
  category_ids, need_ids)` — permission-checked (`products.write`)
  SECURITY DEFINER function that upserts the product core row (whitelisted
  fields only — status columns unreachable) and replaces
  `product_categories`/`product_customer_needs` in one transaction. Slug
  format + uniqueness, brand/pet-type existence, and category/need ID
  validation all happen inside the transaction; any failure rolls back
  everything including the audit row. Create forces draft defaults.
- `admin_set_product_taxonomy(...)` — same atomic association replacement
  for the editor's taxonomy tab without touching core fields.
- `admin_save_brand(brand_id, fields jsonb, market_ids)` — brand row +
  `brand_markets` atomically (`taxonomy.manage`); invalid market IDs roll
  back the whole save.
- `admin_save_need(need_id, fields jsonb, category_ids)` — need row +
  `category_customer_needs` atomically; requires valid `pet_type_id`.
- Shared helpers `_admin_require(permission)` and
  `_admin_assert_uuids_exist(ids, table, label)`; all functions revoked
  from `public`/`anon`, granted to `authenticated`/`service_role`, and
  write `audit_events` on success.

Server actions (`products/actions.ts`, `taxonomy/actions.ts`) now call
these RPCs instead of sequential table writes — Zod validation remains
app-side for friendly field errors; the DB re-validates everything.

Real-PostgreSQL regression tests force mid-transaction failures (bogus
category/need/market IDs) and assert full rollback of core fields AND
associations, plus permission denial for non-privileged and anonymous
callers.

## 6c. Migration `0025_atomic_write_hardening.sql` (review round 2)

- `_admin_require` / `_admin_assert_uuids_exist` are now internal-only:
  EXECUTE revoked from `public`, `anon`, `authenticated` and
  `service_role` (nested calls inside SECURITY DEFINER functions resolve
  as the owner). The existence helper additionally whitelists
  `categories`/`customer_needs`/`markets`, closing the cross-table
  existence oracle flagged in review.
- `admin_save_product`, `admin_set_product_taxonomy`, `admin_save_brand`
  and `admin_save_need` take `SELECT ... FOR UPDATE` locks on the parent
  row, serializing concurrent core+association replacement.
- `admin_revoke_role` takes `pg_advisory_xact_lock` around the
  last-super_admin count check, closing the concurrent-revocation race
  from 0023.
- Regression coverage: direct helper calls denied for `authenticated` and
  `service_role`; RPC happy path through locked-down helpers; function
  bodies asserted to contain the locks/whitelist.

## 7. RBAC & security verification

- Every server action calls `requireAdminArea`/permission checks
  independently — hidden nav is never the only guard.
- Ordinary `authenticated` Supabase clients used throughout; RLS remains
  the data boundary. No service-role bypass for admin CRUD.
- Protected columns (`lifecycle_status`, `editorial_status`,
  `safety_review_status`, `research_status`, `published` paths) are not
  writable via table grants — transitions only through controlled
  SECURITY DEFINER functions (SPEC-03/04/05B).
- Admin search (`/api/admin/search`) is bounded (≤8/section), permission-
  gated per section, parameterized `ilike`, 401 for anonymous.
- Audit viewer sanitizes payloads; `audit_events` remains append-only
  (no UPDATE/DELETE grants exist for any role).
- CSRF: mutations are server actions (SameSite cookies + origin checks by
  the framework); no GET mutations. XSS: React escaping + no
  `dangerouslySetInnerHTML`. SQLi: PostgREST parameterization only.
- Mass assignment: Zod schemas whitelist fields per action; relation
  writes are explicit.

## 8. Test counts

- Unit: **151/151** (was 148; +3 hardening tests, DB suite now 64).
- Database regression (PGlite, real migrations): **64/64**.
- Playwright: **39/39**.
- Typecheck, lint (0 errors), production build, `npm audit --omit=dev`
  (0 vulnerabilities): all clean.
- Remote Supabase: migrations 0023+0024 applied; RLS verification
  **16/16 PASS**.

New coverage: `my_permissions` scoping + anon denial; role-management
permission gating; super_admin grant restriction; self-grant/self-revoke;
last-super_admin protection incl. service role; nav permission filtering;
`getPermissions` fail-closed; `can()` set reuse; atomic product create/
update/taxonomy, brand and need writes with mid-transaction rollback,
slug collisions, primary-category validation, and permission denial.

## 9. Remote verification

- `migrate-remote.mjs`: 0023 applied (672 ms); 0024 applied (~905 ms);
  79 tables, 16 views, 166 policies, 136 functions.
- `verify-remote-rls.mjs`: **16/16 PASS**.
- Screenshots captured against production build + remote DB with tagged
  `shot06-*` fixtures (3 draft products + temp super_admin user), then
  removed — verified zero residue (0 products, 0 brands, 0 users matching
  `shot06-%`).

## 10. Screenshots

`docs/screenshots/spec-06/` — 22 captures: dashboard, all 17 admin
sections, product editor (+activity tab), mobile dashboard/products/
editor. Captured via `scripts/capture-spec06-screenshots.mjs` with
`scripts/spec06-fixtures.mjs` fixtures.

## 11. Known limitations

- Research/safety/editorial/affiliates are intentionally read-only or
  thin — full functionality lands in SPEC-07–13.
- Product editor "SEO" tab is a preview derived from existing fields; no
  dedicated SEO columns exist yet.
- Category media/attribute/need associations are shown as data; dedicated
  assignment UIs for category↔attribute/need links are minimal (needs ↔
  categories editable; category attribute links read-only).
- Admin search covers products/brands/categories/needs + static section
  links; it does not search research/editorial/media records.
- No staff invitation flow — role assignment requires an existing auth
  user (SPEC-later).

## 12. Readiness for SPEC-07

The admin shell, permission plumbing (`my_permissions`, `visibleNav`),
Zod action patterns, data-table conventions, audit wiring, and media
studio integration are in place. SPEC-07 (affiliate management) can build
on `/admin/affiliates` and the `affiliates.*`/`offers.*` permission set
without new infrastructure.
