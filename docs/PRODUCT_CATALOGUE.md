# Product Catalogue (SPEC-04)

How the public catalogue works end-to-end.

## Data flow

```
URL params ──▶ parseCatalogueQuery (Zod, src/lib/catalogue-filters.ts)
            ──▶ listCatalogueProducts / getCatalogueProduct (src/lib/db/catalogue.ts)
            ──▶ public_product_* views (migration 0018) on the anon client
            ──▶ ProductCard / detail components
```

All reads use `createDbClient()` — the request-bound anon/authenticated
Supabase client. `createPrivilegedClient()` (service role) is never used in
public read paths; a unit test enforces this statically.

## Public projection views (0018)

| View | Contents | Gates |
|---|---|---|
| `public_product_catalog` | product card/detail fields + brand + primary category + editorial score + primary image | published + active + cleared + no open critical flag |
| `public_product_variants` | variants of eligible products | same |
| `public_product_media` | approved media only (`approval_status='approved'`) | same + media approval |
| `public_product_attributes` | verified attribute values only (`value_status='verified'`) | same |
| `public_product_needs` | product ↔ customer-need links | published/active/cleared |
| `public_brands` | brands with ≥1 published product | — |
| `public_product_content` / `public_content_categories` | published editorial content links | content published |
| `public_product_offers` (0014/0017) | eligible offers: active, unexpired, verified ≤180d, affiliate-eligible, approved merchant, active market/program, allowed price | full eligibility chain |

`security_barrier = true` on all views prevents predicate-pushdown leaks.

## Filter contract

URL params are the single source of truth (`?category=feeding&sort=price-asc`).

- Scalars: `q, category, brand, type(physical|digital), need, market, price_min, price_max, sort, page, per_page`
- Dynamic attributes: `attr_<key>=v1,v2` (any-of). Keys are validated against
  attribute keys present in `public_product_attributes`; unknown keys are
  dropped — unknown attributes are never treated as false.
- `price_*` are **dollars** in the URL; internally compared to verified offer
  prices (minor units → major). Only shown when eligible offers exist.
- `page` ≤ 10000, `per_page` ≤ 60; malformed input falls back to defaults.

## Sorting

`relevance` (search only), `reviewed` (last_reviewed_at desc), `name-asc`,
`name-desc`, `price-asc`, `price-desc` (eligible offers only). Deterministic
tie-break on slug; pagination is a stable slice.

## Markets

Only `markets.is_active = true` markets appear in facets or drive price
display (`public_product_offers` enforces `mk.is_active`). Today: US/USD.
GB/GBP, CA/CAD, AU/AUD are prepared but inactive. No FX conversion.

## Media

- Approved records only via `public_product_media`.
- `product-media` / `editorial-media` buckets are **publication targets** —
  public, but only cleared assets should ever be copied there.
- `product-media-staging` / `editorial-media-staging` (0019) are private;
  `media.manage` staff only. Workflow: upload → staging → approve record →
  copy object to public bucket. Until the admin media UI ships, this copy
  step is manual (see `docs/PUBLIC_DATA_ACCESS.md`).

## Performance note — known scalability limitation

`loadCatalogueData` fetches all published products + links once per request
(paged at 1000 rows) and filters/sorts/facets/paginates **in application
memory**. Correct and deterministic for a curated catalogue, but it does
not scale. The future architecture must move to database-side indexed
filtering, stable sorting, cursor/keyset pagination, exact counts,
market-scoped price filtering and facet aggregation — still through the
same authorized public projections.

**Migration trigger (observed, not assumed):** move to DB-side querying
when published products exceed ~2,000 rows, `/products` p95 exceeds
~800 ms, catalogue-read egress becomes a measurable cost, or facet
computation dominates request CPU. Benchmarks and query-plan verification
are required before cutover. See `docs/DEVELOPMENT_ROADMAP.md`.
