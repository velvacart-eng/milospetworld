# Database Roadmap — Milo's Pet World

## Done (SPEC-03)

- [x] Full schema: identity/RBAC, markets, taxonomy, catalogue, EAV
      attributes, merchants/affiliate chain, research/evidence, safety,
      dual-track scoring, editorial workflow, comparisons, AI/jobs,
      analytics/audit (~76 tables)
- [x] RLS everywhere + public projection views + storage buckets/policies
- [x] Permission-based authz (`has_permission` family, no metadata trust)
- [x] Publication & offer gates + safety auto-block (DB-enforced)
- [x] Supabase Auth admin area: login/logout/reset/protected `/admin`
- [x] First-admin bootstrap procedure (`admin_bootstrap`, service-role)
- [x] Generated TS types (`src/types/database.ts` via PGlite introspection)
- [x] Repository modules + Zod contracts (`src/lib/db/*`)
- [x] Reference seeds: 4 markets, dogs, 7 categories, 12 needs, 2 rubrics,
      8 roles, 28 permissions, all feature flags OFF

## Next

- [ ] SPEC-04: product catalogue UI + category pages consuming
      `public_products` / `public_product_offers`
- [ ] Remote Supabase: apply migrations, verify RLS remotely, run bootstrap
- [ ] `supabase gen types` once CLI-linked (reconcile with generated file)
- [ ] Affiliate click redirect endpoint (disabled flag `affiliate.redirects`)
- [ ] Conversion import pipeline (`affiliate.imports` flag)

## Later (explicitly out of scope now)

- [ ] Dropshipping/commerce schema: suppliers, mappings, inventory,
      shipping, carts, orders, payments, refunds, fulfillment
      (`commerce.dropshipping`, `commerce.checkout` flags stay OFF)
- [ ] AI research automation (`ai.research`, `ai.content_generation` OFF —
      no external AI calls in SPEC-03)
- [ ] Customer accounts (`customer` role exists, zero permissions)
- [ ] `user_market_access` — deferred until customer accounts (market
      access currently derives from merchant/program coverage)
- [ ] pgTAP suite on remote CI once a persistent test project exists
      (PGlite covers the same semantics locally)
