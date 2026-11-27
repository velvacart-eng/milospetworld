# SPEC-04 Implementation Report — Product Catalogue & Discovery

## 1. Executive summary

SPEC-04 is implemented on branch `feat/spec-04-product-catalogue` (PR #3):
the static `/products` shell is now a fully database-driven product
discovery platform. Every public surface reads exclusively through the
SPEC-03 public projection views — no service-role client anywhere in the
public read path. Category pages, `/dogs`, `/shop-by-need`, `/brands`,
product detail routes and unified search are all live against the remote
Supabase project `gqmnohpjnqlckvnbmpdk`.

Post-review audit fixes (sections 16–31) added: private media staging
buckets (migration `0019`), active-market-only facets, `attr_*` filter
validation against public attribute data, `noindex` on filtered catalogue
URLs, bounded pagination, and a SPEC-04 fixture/security regression suite.

**No fabricated production products exist.** The remote catalogue is empty;
all populated-catalogue verification used tagged `shot-*` fixtures that were
removed afterwards.

## 2. Branch & commits

- Branch: `feat/spec-04-product-catalogue` (off `main` @ post-PR#2 merge)
- Commits: see `git log` — core implementation + audit-hardening commits.

## 3. Pull request

PR #3 → `main`: https://github.com/gotraveled/milospetworld/pull/3
**Not merged** — awaiting owner approval.

## 4. Routes implemented

| Route | Status |
|---|---|
| `/products` | Functional catalogue: URL-driven filters, 6 sorts, paginated grid, sidebar (desktop) / drawer (mobile), result counts, empty/loading/error states |
| `/products/[slug]` | Gallery, variants, verified specs, offers by market, editorial score + last-reviewed, related products, affiliate disclosure; real HTTP 404 for unknown/ineligible slugs |
| `/dogs` | Hub: 7 category entries, needs nav, recently-reviewed products, related content |
| `/dogs/[category]` | Upgraded: DB products, category filters, needs, brands, guides; graceful empty states |
| `/shop-by-need`, `/shop-by-need/[slug]` | 12 seeded needs with original editorial copy; thin pages noindex |
| `/brands`, `/brands/[slug]` | Published brands only; noindex when thin; no partnership claims |
| `/guides/[slug]`, `/journal/[slug]` | Published `public_content` only |
| `/api/search` | Unified discovery search (see `docs/SEARCH_ARCHITECTURE.md`) |
| `/sitemap.xml` | Dynamic; includes only approved indexable pages |

## 5. Database changes

| Migration | Contents | Remote |
|---|---|---|
| `0018_public_catalogue.sql` | `products.search_vector` tsvector + GIN; pg_trgm GIN indexes on products/brands/categories/needs; `mpw_similarity`/`mpw_trgm_match` helpers (EXECUTE → anon); views `public_product_catalog`, `public_product_variants`, `public_product_media`, `public_product_attributes`, `public_product_needs`, `public_brands`, `public_product_content`, `public_content_categories`; `search_discovery(text,int)` SECURITY INVOKER RPC | applied + verified |
| `0019_media_staging.sql` | Private `product-media-staging` / `editorial-media-staging` buckets (no public access; `media.manage` staff only) — unapproved uploads can no longer be fetched by URL | applied + verified |

All views carry `security_barrier = true` and gate on
`editorial_status='published' AND lifecycle_status='active' AND
safety_review_status='cleared'` (plus the open-critical-flag check for
offers). `search_discovery` is SECURITY INVOKER so the views' own gates
enforce publication/safety.

## 6. Components

- `product-card.tsx` — rewritten to SPEC-04 contract (type, brand, category,
  verified score labelled as editorial, displayable price, last-reviewed,
  View Product CTA, consistent placeholder, no fabricated ratings)
- `catalogue-filters.tsx` — client component: sidebar + mobile drawer +
  sort select; emits `attr_*` params
- `product-grid.tsx`, `filtered-pagination.tsx` (preserves filter state;
  stock `Pagination` emits bare `?page=N`)
- `content-article.tsx`, `search-dialog.tsx` (250 ms debounce +
  AbortController cancellation, `aria` live region for results)

## 7. Search architecture

See `docs/SEARCH_ARCHITECTURE.md`. PostgreSQL FTS (`search_vector`) +
pg_trgm typo tolerance via `search_discovery`; no paid infrastructure.

## 8. Filters & sorting

Category, brand, product type, customer need, market availability,
price range (verified displayable prices only, dollars in URL), dynamic
`attr_*` category attributes (validated against public attribute keys —
unknown keys dropped, never treated as false). Sorts: relevance
(search), recently reviewed, name A–Z/Z–A, price low/high (eligible
offers only). Deterministic ordering + stable pagination (`page` ≤ 10000,
`per_page` ≤ 60).

Markets: US/USD is the only active market. `public_product_offers` already
filters `mk.is_active`; facets expose active markets only. No currency
conversion, no inactive-market selectors, no shipping claims.

## 9. Security & test results

- **Unit: 84/84** (10 files) — incl. 37 real-PostgreSQL PGlite tests and
  12 catalogue-filter contract tests
- **E2E: 38/38 Playwright**
- typecheck ✅ · lint ✅ · build ✅ · `audit --omit=dev` **0 vulns**
- Remote: migrations through `0019` applied; **16/16 remote RLS checks pass**

New SPEC-04 regression coverage (§25): digital product + multi-variant +
multi-category projection; draft-product variant/media non-leakage;
safety-blocked product absent from catalog + search until reviewer clears;
editorial score hidden when `evidence_sufficient=false`;
`commercial_assessments` anon-denied; expired offers hidden; bounded
pagination params; static guarantee that no public read path imports the
privileged client.

## 10. Screenshots

`docs/screenshots/spec-04/` — 15 captures (desktop/mobile discovery,
filters, attr filter, category, product detail, search dialog, mobile
filter drawer, empty state, shop-by-need, need page, brands) taken against
tagged `shot-*` fixtures, removed after capture.

## 11. Known limitations

- **Scalability limitation (explicit):** catalogue filtering, sorting,
  faceting and pagination run in application memory over the public
  projections (`loadCatalogueData` pages at 1000 rows/request). This is
  correct and deterministic for a small curated catalogue, but it does not
  scale. Migration to database-side filtering/sorting, cursor or keyset
  pagination, exact counts, market-scoped price filtering and facet
  aggregation is required when **any** of these observed triggers fire:
  - `public_product_catalog` row count exceeds ~2,000 published products,
  - `/products` p95 server response time exceeds ~800 ms,
  - per-request DB egress for catalogue reads becomes a measurable cost,
  - facet computation dominates request CPU.
  The replacement must keep the same public projection access pattern,
  deterministic ordering and market-scoped price rules, and be benchmarked
  with query-plan verification before cutover.
- Media approval workflow is DB-enforced but the admin UI for it lands in
  a later spec; until then staff copy cleared assets from `*-staging` into
  the public buckets manually (documented in `docs/PUBLIC_DATA_ACCESS.md`).
- Editorial assessment display is minimal (score + date); SPEC-05 expands it.
- Core Web Vitals not measured — not claimed.

## 12. Readiness for SPEC-05

Projection layer, repository functions and card/detail contracts are in
place; SPEC-05 can build the full editorial assessment experience,
comparison hooks and richer media handling on top without schema churn.
