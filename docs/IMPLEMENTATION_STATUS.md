# Implementation Status

_Last updated: SPEC-04 merged (PR #3 + PR #4 price fix); SPEC-05 in progress._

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

## ❌ Not started (by design — future specs)

- SPEC-05 through SPEC-23 per PROJECT_MASTER_SPEC.md §11
- No products, offers, reviews, or ratings in DB or UI
- No auth flows, admin dashboard, AI pipeline, affiliate tracking,
  checkout, accounts — all feature-flagged OFF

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
