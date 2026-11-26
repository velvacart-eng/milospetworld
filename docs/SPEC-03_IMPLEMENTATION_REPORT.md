# SPEC-03 Implementation Report — Database, Auth, RLS

## 1. Executive summary

SPEC-03 is implemented on branch `feat/spec-03-database-auth-rls`: a complete
PostgreSQL schema (~76 tables) covering identity/RBAC, markets, taxonomy,
product catalogue, EAV attributes, merchants/affiliate, research/evidence,
safety, dual-track scoring, editorial workflow, comparisons, AI/job
infrastructure and analytics/audit — with RLS on every table, five
public-safe projection views, DB-enforced publication/safety gates,
Supabase Auth admin area, generated TS types, repository modules and a
real-PostgreSQL test suite (PGlite) covering migrations, constraints, RLS,
gates and bootstrap.

**Remote Supabase verification: COMPLETE** — project `gqmnohpjnqlckvnbmpdk`,
all 17 migrations applied, 16/16 remote RLS checks pass. Post-review
hardening (migration `0017`) applied and re-verified remotely.

## 2. Branch & commits

- Branch: `feat/spec-03-database-auth-rls` (off `main` @ `b565511`)
- Head: see `git log` (schema commit `aa552b5` + follow-ups)

## 3. Pull request

PR opened against `main` — URL in the final message / `gh pr view`.

## 4. Migrations

`0001_init.sql` (pre-existing, untouched) evolved by:

| File | Contents |
|---|---|
| 0002 | extensions (pgcrypto/citext/pg_trgm), `categories_no_cycle`, `set_updated_at` reuse |
| 0003 | roles/permissions/role_permissions/user_roles, profile role retirement, `has_permission` family |
| 0004 | markets, pet_types, category hierarchy + pet_type scoping, customer_needs, brands |
| 0005 | product catalogue evolution (types/statuses, variants, identifiers, features, specs, relationships, internal notes) |
| 0006 | EAV attributes + product_media metadata |
| 0007 | affiliate networks → merchants → programs → terms → offers → price history → links |
| 0008 | research sources/documents/snapshots/runs/tasks, evidence, claims |
| 0009 | safety reviews/flags/recalls + rubrics + editorial/commercial assessments |
| 0010 | content items/immutable versions/reviews/publication records/redirects |
| 0011 | comparisons (2–4 products enforced) |
| 0012 | AI providers/models/budgets/usage/prompts + background_jobs/job_attempts + claim/budget primitives |
| 0013 | affiliate click/conversion/import events + system_settings/feature_flags/audit_events; drops 0001 placeholder `offers`/`affiliate_clicks` |
| 0014 | RLS policies (all tables), grants, 5 public views, storage buckets/policies |
| 0015 | reference data: 8 roles, 28 permissions, grants, 4 markets, dogs, 7 categories, 12 needs, 2 rubrics, 6 disabled feature flags |
| 0016 | publication gates, safety auto-block trigger, profile bootstrap, role grant/revoke, admin_bootstrap |
| 0017 | **post-review hardening**: column-level write restrictions on publication-sensitive tables, controlled transition functions, `affiliates.approve` permission (super_admin only), reviewer/importer identity binding, offer verification freshness (180d), `content_versions.updated_at` latent-bug fix |

## 5. Counts (verified on PGlite)

- Tables: **76** (+`_migrations` tracker on remote) · Views: **5**
- Migrations: **17** files, apply cleanly from scratch (PGlite) and
  incrementally on remote via `scripts/migrate-remote.mjs` tracking.

## 6. ERD

`docs/DATABASE_ERD.md` (Mermaid, actual FK topology).

## 7. Role & permission matrix

| Role | Permissions |
|---|---|
| super_admin | all 29 |
| admin | all except `admin.roles.manage`, `affiliates.approve` |
| researcher | research.manage, products.read_internal, safety.review |
| editor | editorial.write, editorial.assess, products.read_internal, media.manage |
| reviewer | editorial.review, content.publish, safety.review, media.approve, products.read_internal |
| analyst | analytics.read, assessments.commercial.read/.write, products.read_internal |
| customer, supplier_manager | **none** (inactive future roles) |

## 8. RLS coverage

Every application table: RLS enabled, deny-by-default. See
`docs/RLS_POLICY_MATRIX.md`. Public access only via 5 views.
Anon table-level revokes additionally protect the most sensitive tables.

## 9. Authentication

Supabase SSR: `/admin/login`, `/admin/forgot-password`,
`/admin/reset-password`, protected `(panel)` layout via
`requireAdminArea()` → session + `has_any_permission(admin.*)`.
Safe redirects (`safeRedirectPath` + `/admin*` constraint), generic error
messages, server-validated sessions, Supabase rate limits. No registration
UI; disable sign-ups in dashboard (documented). e2e: redirect + noindex.

## 10. Publication gates

`product_publication_blockers` (9 checks), `publish_product`,
`archive_product`, `offer_publication_blockers` (product gate + merchant/
program/market/expiry/verification checks), `publish_content_item`
(version-bound approval required), `unpublish_content_item`. Critical
safety flags auto-block via trigger. See `docs/PUBLICATION_GATES.md`.

## 11. Seeds

Only reference data: markets US(active)/GB/CA/AU, pet_type dog,
7 categories (SPEC-02 slugs preserved), 12 customer needs,
physical-product rubric v1 (active, weights=100),
digital-training rubric v1 (draft, pending approval),
6 feature flags all `enabled=false`. No fabricated products/offers/etc.

## 12. Storage

Buckets: `brand-assets`, `product-media`, `editorial-media` (public),
`research-private` (private). MIME allowlists + size limits; writes
permission-gated; created only when `storage` schema exists.

## 13. Database tests — `tests/unit/database.test.ts` (29 tests, real PG)

Migrations+seeds, slugs, rubric weights (accept/reject), anon denials,
public projections, non-admin isolation, self-escalation (table + RPC),
publication blockers, publish authorization, safety auto-block, version
immutability, audit append-only, 2–4 comparison rule, money checks,
expired-offer exclusion, bootstrap guards + idempotency.

**0017 hardening tests (10 new):** direct column-write denials for
`products`/`content_items`/`content_versions`/`product_offers`/
`merchants` status fields; controlled transition functions
(`set_product_editorial_status` rejects `'published'`,
`set_content_workflow_status` rejects `'published'`,
`set_product_safety_status`, `set_offer_status`, `set_program_status`,
`set_partner_status`); reviewer-bound `review_content_version`;
`affiliates.approve` segregation (admin denied, super_admin allowed);
offer visibility matrix — hidden on merchant suspension, program
unapproved/paused, expiry, unverified, stale verification (>180d),
eligibility withdrawal, market deactivation, product archival/
unpublication, critical safety flag, offer pause; prohibited price hides
the offer row entirely, conditional/unknown price exposes NULL price;
anon cannot execute transition RPCs.
Harness: `scripts/db-harness.mjs` (PGlite + auth/storage stubs + role
switching so RLS genuinely applies).

## 14. Application tests

- Unit: **63/63** (34 prior + 29 DB)
- Playwright: **35/35** (33 prior + 2 admin)
- typecheck ✅ · lint ✅ (0 errors) · `npm audit --omit=dev`: **0 vulns**

## 15. Build

`next build` ✅ — admin routes added (`/admin`, `/admin/login`,
`/admin/forgot-password`, `/admin/reset-password`), all `noindex`.

## 16–17. Supabase connectivity / remote migrations — VERIFIED

- Project ref: `gqmnohpjnqlckvnbmpdk` (verified via `NEXT_PUBLIC_SUPABASE_URL`).
- All 17 migrations applied remotely via `scripts/migrate-remote.mjs`
  (DATABASE_URL pooler; `_migrations` tracking table added — earlier
  files baselined, `0017` applied post-review): 77 tables, 5 views,
  158 policies, 112 functions, 4 storage buckets, reference data seeded,
  0 enabled feature flags.
- Remote RLS verification (`scripts/verify-remote-rls.mjs`, anon key via
  PostgREST): **16/16 checks pass** — re-run after 0017, still green.
- Vercel env vars set on both projects (`milospetworld`,
  `milospetworld-qo65`), production + preview: Supabase URL, anon key,
  service-role key (server-only), site URL.
- First admin bootstrapped: `hexkeyllc@gmail.com` invited via Supabase
  Auth and granted `super_admin` via `admin_bootstrap` (idempotent,
  audit-logged). User must complete the emailed set-password link.

## 18. Security findings

Fixed during implementation: policy/function ordering in 0003, legacy
column/policy dependencies in 0005, ambiguous array-append in gate
functions, missing explicit grants (added in 0014 + default privileges).

**Post-review hardening (0017):**
- Publication-status columns were writable by any holder of the
  corresponding manage permission via plain INSERT/UPDATE — RLS is
  row-level only. Fixed with column-level grants + transition functions.
- `content_reviews.reviewer_id` / `affiliate_import_batches.imported_by`
  were forgeable — now bound to `auth.uid()` in INSERT policies.
- Offer verification had no freshness bound — offers verified >180 days
  ago are now treated as stale and hidden (documented policy constant).
- Latent bug found by new tests: `content_versions` had a
  `set_updated_at` trigger but no `updated_at` column — every UPDATE
  failed. Column added in 0017.
- All 33 SECURITY DEFINER functions verified to have `set search_path`;
  EXECUTE grants restricted to `authenticated`/`service_role` (internal
  permission re-checks) or `service_role` only; trigger functions revoked
  from API roles. `npm audit --omit=dev` clean.

## 19. Known limitations / deviations

- `user_market_access` omitted (justified in 0003 — market access derives
  from merchant/program coverage; revisit with customer accounts).
- Types generated via PGlite introspection (`npm run db:types:local`),
  not `supabase gen types` — reconcile once CLI-linked.
- RLS + column privileges validated on real PostgreSQL via PGlite and
  re-verified remotely post-0017 (16/16 anon checks).
- Rate limiting relies on Supabase Auth defaults (documented).
- Storage file scanning deferred (documented requirement).
- `profiles` had no signup trigger before; `handle_new_user` added in 0016.
- Column-level write restrictions are per-table opt-in; `alter default
  privileges` still grants full DML on *future* tables — new
  publication-sensitive tables must repeat the 0017 pattern (documented
  in `RLS_POLICY_MATRIX.md`).
- `comparisons.status` is set directly by `comparisons.manage` (no
  separate publish gate was specified); `public_comparisons` exposes only
  `status='published'` rows.
- `content_reviews` allows one review per reviewer per version
  (unique constraint) — re-review requires a new version.
- Offer staleness threshold (180 days) is a documented policy constant in
  `public_product_offers`/`offer_publication_blockers`.

## 20. Required operator actions

1. ✅ Done: `.env.local` created; migrations applied remotely; Vercel env
   vars set; `admin_bootstrap` executed for `hexkeyllc@gmail.com`.
2. **User**: complete the Supabase invite email (set password) → sign in
   at `https://milospetworld.com/admin` once the next deploy picks up env
   vars (redeploy may be needed).
3. **User (dashboard)**: Authentication → disable public sign-ups; set
   Site URL `https://milospetworld.com`; add
   `https://milospetworld.com/admin/reset-password` to redirect allowlist.
4. SPEC-04 may begin after merge approval.

## 21. SPEC-04 readiness

**Ready.** Remote schema verified live; public projections + typed
repositories in place; admin auth operational pending the user's
set-password completion. SPEC-04 can consume `public_products`,
`public_product_offers`, `public_content`, `public_comparisons` via
`src/lib/db/*`. Awaiting merge approval.
