# Implementation Status

_Last updated: SPEC-05 + SPEC-05A + hardening (0020–0022) merged (PR #5, merge `8a09fcd`); SPEC-06 admin dashboard implemented on `feat/spec-06-admin-dashboard` (PR pending review)._

## ✅ Complete

### SPEC-00/01 foundation (merged, PR #1)

- Next.js 16 + React 19 + TS strict + Tailwind 4 project scaffold
- Design tokens (brand palette, fonts, radii, container) in `globals.css`
- Design system primitives (`components/ui/*`)
- Env: `.env.example` contract + Zod validation (`lib/env.ts`),
  `config/features.ts` flags (all commerce/AI features OFF)
- Supabase clients + session-refresh proxy; safe no-op when unconfigured
- Security headers; `safeRedirectPath`; Zod input schemas
- SEO foundation: metadata helper, canonicals, OG/Twitter, env-aware robots,
  sitemap, Org/WebSite JSON-LD
- Database foundation migration + seed (categories only)
- 9 trust/legal pages; noindex coming-soon routes

### SPEC-02 homepage + navigation (this branch)

- Premium modular homepage — all spec'd sections in order; data-dependent
  sections (Milo's Picks, comparisons, guides, tools, journal) hidden until
  genuine content exists; newsletter disabled until backend exists
- Responsive header: announcement bar, brand logo, desktop nav + mega menu,
  functional search (desktop pill + mobile icon), mobile nav
- Accessible mega menu: hover/focus/click open, Escape + click-outside close,
  focus return with reopen suppression
- Mobile drawer on Radix Dialog: focus trap, scroll lock, expandable groups,
  auto-close on navigate
- All 7 category pages rebuilt: breadcrumb + BreadcrumbList JSON-LD, hero,
  original intro, needs, buying + safety considerations, related categories,
  honest "assessments coming soon" state — content in `config/category-pages.ts`
- Functional static search: `config/search-index.ts` + `SearchDialog`
  (pages, categories, needs only — no invented product results, no paid service)
- Markets config `config/markets.ts`: US/USD active launch; UK/GBP, CA/CAD,
  AU/AUD prepared but inactive — no fabricated regional pricing
- Performance: `next/image` for all photographic slots (responsive `sizes`,
  lazy below fold, `priority` hero), reserved aspect-ratio boxes, font
  optimization via `next/font`, `prefers-reduced-motion` support
- Brand assets centralized in `config/assets.ts`; original SVG logo/favicon
  active; photo slots `null` with documented fallback (`docs/BRAND_ASSET_MANIFEST.md`)
- Footer reorganized: Explore / About / Transparency groups
- Tests: 33/33 unit (8 files), 27/27 Playwright e2e incl. overflow at
  320–1920px, a11y landmarks/alt checks, noindex, search, conditional sections

## ⚠️ Partial / pending

- Playwright e2e runs against `next start` (requires `npm run build` first)
- Supabase project not yet created — clients are safe no-ops until env set
- CSP uses `unsafe-inline` for scripts — nonce-based CSP planned for SPEC-21
- Mascot/social/hero/category photography pending authorized assets
- Manual visual review of screenshots still recommended (automated checks pass)

## SPEC-05 + SPEC-05A + hardening — Product Assessments & Controlled Image Generation (merged, PR #5 `8a09fcd`)

- SPEC-04 §1.1 precondition merged first: PR #4 (`2d69767`) — market-scoped
  pricing with fail-closed currency validation; 95/95 unit at merge.
- Migration `0020_product_assessments_media.sql` (applied remotely):
  `product_assessment_profiles` (frozen post-approval),
  `media_generation_assets` + full lifecycle/budget functions,
  `media.generate` permission, `image_generation` ai_operation,
  corrected `publish/unpublish_content_item` (latent re-publish bug),
  `ai_budget_limits.updated_at` (latent trigger bug).
- Migration `0021_media_hardening.sql` (applied remotely): bound budget
  reservations (`media_asset_id`/`requested_by`), immutable terminal
  settlement + requester-scoped reconcile, abandoned-reservation
  recovery, provenance/path-bound publication, orphan tracking/cleanup,
  decoded-byte image validation module.
- Migration `0022_media_accounting_integrity.sql` (applied remotely):
  billing-aware abandoned recovery, trusted-only settlement, DB-derived
  pricing (`ai_models.image_cost_minor`), orphan path/bucket validation
  + cleanup rechecks, public media buckets made service-write-only.
- Public projections: `public_product_assessments`,
  `public_product_assessment_citations`, `public_product_score_breakdown`
  — every publication/safety gate re-checked in SQL; drafts, commercial
  assessments and insufficient-evidence scores unreachable.
- `/products/[slug]` shows an assessment summary card when a published
  assessment exists; `/products/[slug]/assessment` renders the full
  evidence-based page (verdict, structured benefits/trade-offs, safety
  notes, score breakdown, citations, Article JSON-LD). 404 otherwise.
- SPEC-05A pipeline (`src/lib/media-gen/`): provider interface + Gemini
  client, private staging buckets, atomic budget reservation ($0 default
  → fails closed), manual upload works without AI credentials, publish
  copies staging→public with rollback. Generation disabled by default
  (`IMAGE_GENERATION_ENABLED` + provider row + credentials + budget).
- Admin `/admin/media`: upload, gated generation form, review queue,
  approve/reject/publish — all permission-checked server actions.
- Original SVG drafts prepared: `public/brand/mascot.svg`,
  `social-cover.svg` — pending owner approval, not wired into
  `brandAssets`.
- Tests at merge: 129 unit (incl. market-pricing, media-gen gates,
  image-validate, provider-billing, publish-asset, 51 DB regression
  tests on PGlite), 39 Playwright; migrations 0020–0022 applied
  remotely; 16/16 remote RLS checks; both Vercel previews green.
- Docs: `PRODUCT_ASSESSMENTS.md`, `ASSESSMENT_PUBLICATION.md`,
  `IMAGE_GENERATION_ARCHITECTURE.md`, `IMAGE_GENERATION_SECURITY.md`,
  `SPEC-05_IMPLEMENTATION_REPORT.md`.

## SPEC-06 — Central Admin Dashboard & Catalogue Management (implemented; PR pending)

- Admin shell (`components/admin/shell.tsx`): collapsible desktop sidebar,
  mobile drawer, topbar with global search + account menu, breadcrumbs,
  permission-aware nav (`lib/admin/nav.ts` `visibleNav` + `my_permissions()`
  RPC). Nav icons are serializable keys resolved client-side.
- Dashboard `/admin`: real permission-aware metrics (catalogue by
  lifecycle/editorial/research/safety, research tasks, editorial queue,
  media approvals, affiliate programs, AI budget/usage, recent audit) —
  zero vs unavailable distinguished, nothing fabricated.
- Products: `/admin/products` URL-state filters/sort/server pagination;
  `/admin/products/new` draft-only creation; `/admin/products/[id]`
  12-tab editor (overview, categories/needs, features/specs, attributes,
  variants/IDs, media, offers, research, safety, editorial, SEO, activity).
  All mutations via Zod-validated server actions; status columns stay
  function-controlled; publish/archive use the gate functions.
- Taxonomy CRUD: `/admin/categories` (7 dog categories, cycle-safe via
  trigger), `/admin/brands`, `/admin/needs` (12 needs + category links).
- Read-only workspaces: `/admin/markets` (US only active), `/admin/research`,
  `/admin/safety` (controlled status only), `/admin/editorial`,
  `/admin/affiliates` — no fake controls, deferred features documented.
- `/admin/media`: SPEC-05 studio inside new shell + search, category/status
  filters, pagination; generation still disabled, budget $0.
- `/admin/users`: staff/roles/permissions + grant/revoke via hardened RPCs.
- `/admin/settings`: system settings + feature flags (secret redaction),
  AI providers/models/budgets (`ai.manage`).
- `/admin/audit`: searchable/paginated/filterable append-only log.
- `/admin/system`: connectivity, jobs, AI reservations, orphans, flags —
  live DB checks only, no external provider calls.
- `/admin/analytics`: real click/conversion aggregates + import batches.
- `/admin/search` + `/api/admin/search`: bounded, permission-gated,
  keyboard-navigable admin search.
- Migration `0023_admin_workspace.sql` (applied remotely): `my_permissions()`,
  super_admin grant/revoke hardening + last-super_admin protection
  (service role included), admin-query indexes.
- Migration `0024_atomic_admin_writes.sql` (applied remotely, review
  corrections): `admin_save_product`, `admin_set_product_taxonomy`,
  `admin_save_brand`, `admin_save_need` — permission-checked atomic
  SECURITY DEFINER writes with ID validation and audit events; all
  product/taxonomy server actions now use them.
- Tests: **148 unit** (incl. 61 real-PG DB regression), **39 Playwright**;
  typecheck/lint/build clean; `audit --omit=dev` 0; remote RLS **16/16**.
- Screenshots: `docs/screenshots/spec-06/` via `shot06-*` fixtures
  (`scripts/spec06-fixtures.mjs`), removed after capture — zero residue.
- Docs: `SPEC-06_IMPLEMENTATION_REPORT.md`, `ADMIN_ARCHITECTURE.md`,
  `ADMIN_USER_GUIDE.md`, `PRODUCT_MANAGEMENT.md`,
  `ADMIN_PERMISSION_MATRIX.md`.

## ❌ Not started (by design — future specs)

- SPEC-07 through SPEC-23 per PROJECT_MASTER_SPEC.md §11
- No products, offers, reviews, or ratings in DB or UI
- No affiliate management, AI research/content pipeline, checkout,
  accounts — all feature-flagged OFF

## SPEC-03 — Database, Auth, RLS (implemented; PR #2 under review)

- Migrations 0002–0017 applied and verified on real PostgreSQL (PGlite):
  76 tables, 5 public views, 158 RLS policies, column-level write
  restrictions on publication-sensitive tables (0017 hardening).
- Admin auth (`/admin` login/logout/reset + protected panel) implemented.
- Generated DB types + `src/lib/db` repositories + Zod contracts.
- Remote Supabase VERIFIED: all 17 migrations applied to project
  gqmnohpjnqlckvnbmpdk (with `_migrations` tracking), 16/16 anon RLS
  checks pass post-hardening, admin bootstrapped (`super_admin`).

## SPEC-04 — Dynamic Catalogue & Product Discovery (✅ merged)

- PR #3 merged as `724555a`; PR #4 (cross-market price-fallback fix,
  SPEC-05 §1.1 precondition) merged as `2d69767`. Prices now resolve
  within exactly one market and its permitted currency — no cross-market
  fallback, fail-closed on missing/ambiguous `market_currency`, single
  winning offer drives price/merchant/verified-date on detail pages.

- Migration `0018_public_catalogue.sql` (applied remotely): `public_product_catalog`,
  `public_product_variants`, `public_product_media`, `public_product_attributes`,
  `public_product_needs`, `public_brands`, `public_product_content`,
  `public_content_categories` views; FTS tsvector + pg_trgm indexes;
  `mpw_similarity`/`mpw_trgm_match` helpers; `search_discovery` RPC
  (SECURITY INVOKER — publication/safety gates enforced by the views).
- `/products`: full catalogue — URL-driven filters (category, brand, type,
  need, market, verified price range, dynamic verified attributes), six
  sort modes, server-side pagination, desktop sidebar + mobile drawer,
  empty/loading/error states.
- `/products/[slug]`: gallery (approved media only), variants, verified
  specs, needs, availability, editorial score + last-reviewed, related
  products/content, affiliate disclosure when eligible. Real 404s.
- 7 category pages: DB-driven products, brands, published guides +
  needs alongside existing editorial content.
- `/dogs` hub: categories + needs with real product counts + recently
  reviewed products. `/shop-by-need` + `/shop-by-need/[slug]` (12 seeded
  needs, original editorial intros, noindex when thin).
- `/brands` + `/brands/[slug]` (noindex when thin, no partnership claims).
- Unified search: `/api/search` → `search_discovery` (FTS + trigram,
  typo tolerance); dialog debounced 250 ms with AbortController
  cancellation; static info pages merged client-side.
- Content detail routes `/guides/[slug]`, `/journal/[slug]` render
  published `public_content` only.
- Dynamic sitemap: products, needs, brands, content from public views.
- `src/lib/db/catalogue.ts` repository + `src/lib/catalogue-filters.ts`
  client-safe URL contract; unit tests for parse/serialize round-trip.
- Note: global `app/loading.tsx` removed — Suspense boundaries flush the
  shell with HTTP 200 before `notFound()` resolves, producing soft-404s.
  Segment-level `loading.tsx` retained for `/products` only.
- Post-review audit (sections 16–31):
  - `0019_media_staging.sql` (applied remotely): private
    `product-media-staging`/`editorial-media-staging` buckets — unapproved
    uploads no longer fetchable by URL; public buckets are publication
    targets only.
  - Market facets restricted to `markets.is_active`; offers already gated
    by `mk.is_active` in `public_product_offers` (no FX conversion).
  - `attr_*` filters validated against attribute keys present in
    `public_product_attributes` — unknown keys dropped, never false.
  - `/products` `generateMetadata`: any query param → `noindex` + canonical
    `/products` (arbitrary filter combos not indexed).
  - Pagination bounded (`page` ≤ 10000, `per_page` ≤ 60).
  - SPEC-04 fixture/security regression tests: digital product, multi-
    variant, multi-category, draft non-leakage, safety-block removal +
    reviewer re-clear, score gating, commercial-score privacy, expired
    offers, static no-service-role guarantee.
  - Screenshots: `docs/screenshots/spec-04/` via tagged `shot-*` fixtures
    (`scripts/spec04-fixtures.mjs`), removed after capture.
- Docs: `SPEC-04_IMPLEMENTATION_REPORT.md`, `PRODUCT_CATALOGUE.md`,
  `SEARCH_ARCHITECTURE.md`, `PUBLIC_DATA_ACCESS.md`, `SEO_ARCHITECTURE.md`.
- Gates: typecheck, lint, **84/84 unit** (incl. 37 real-PG DB tests), build,
  **38/38 Playwright**, `audit --omit=dev` 0 vulns, **16/16 remote RLS
  checks**, migrations through `0019` applied remotely.
