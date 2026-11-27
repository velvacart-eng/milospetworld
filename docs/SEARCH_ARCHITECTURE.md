# Search Architecture (SPEC-04 §15)

Unified discovery search over published products, categories, needs,
brands and editorial content — no paid search infrastructure.

## Pipeline

```
SearchDialog (client)
  └─ 250 ms debounce + AbortController cancellation
     └─ GET /api/search?q=…&limit=8
        └─ searchDiscovery() (src/lib/db/catalogue.ts)
           └─ public.search_discovery(q, limit)  (migration 0018)
              ├─ FTS: products.search_vector @@ plainto_tsquery  (rank A)
              ├─ pg_trgm: similarity() on names/descriptions    (rank B)
              └─ UNION ALL across kinds: product, category, need, brand, content
```

## Database pieces (0018)

- `products.search_vector` — stored tsvector (name + short_description +
  summary + brand name) with GIN index; maintained by trigger.
- pg_trgm GIN indexes on `products.name`, `brands.name`,
  `categories.name`, `customer_needs.name` for partial/typo matching.
- `mpw_similarity(a,b)` / `mpw_trgm_match(a,b)` — threshold helpers,
  EXECUTE granted to `anon, authenticated`.
- `search_discovery(text, int)` — **SECURITY INVOKER**: it selects from the
  public projection views, so publication/safety/content gates are enforced
  by the views themselves. Anon-callable, returns
  `kind, title, description, href, rank_score` ordered by rank.

## Guarantees

- Draft/unpublished/safety-blocked products never appear — verified by
  real-PG tests (`search_discovery` returns nothing for a draft slug).
- Internal fields (research notes, commercial scores, evidence) are not in
  any searched column or returned column.
- Whitespace/empty queries return `[]`; `limit` is clamped server-side.
- Suggestions respect the same gates as page reads — no separate index to
  drift out of sync.

## Client behavior

- Debounce 250 ms; each keystroke aborts the in-flight request.
- Results grouped by kind with hrefs; selecting navigates via Next router.
- `aria-live` region announces result counts; dialog is fully keyboard
  operable (Radix).

## Not implemented (by design)

- Paid search APIs, external indices, click analytics, query logging.
- Faceted search inside the dialog — filters live on `/products`.
