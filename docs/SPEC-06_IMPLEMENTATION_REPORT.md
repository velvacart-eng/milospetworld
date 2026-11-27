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

- Unit: **136/136** (was 129; +7 admin nav/permissions, DB suite now 53
  incl. 2 new SPEC-06 tests).
- Database regression (PGlite, real migrations): **53/53**.
- Playwright: **39/39**.
- Typecheck, lint (0 errors), production build, `npm audit --omit=dev`
  (0 vulnerabilities): all clean.
- Remote Supabase: migration 0023 applied; RLS verification **16/16 PASS**.

New coverage: `my_permissions` scoping + anon denial; role-management
permission gating; super_admin grant restriction; self-grant/self-revoke;
last-super_admin protection incl. service role; nav permission filtering;
`getPermissions` fail-closed; `can()` set reuse.

## 9. Remote verification

- `migrate-remote.mjs`: 0023 applied (672 ms); 79 tables, 16 views,
  166 policies, 130 functions.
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
