# Milo's Pet World — Architecture

Modular monolith on Next.js 16 (App Router) + React 19 + TypeScript strict + Tailwind CSS 4 + Supabase.

## Layers

```
src/
  app/            # Routes only — thin pages that compose features/components
    (public)/     # Public site (/, /dogs, /products, trust pages)
    admin/        # Admin dashboard (future)
    api/          # Route handlers — affiliate clicks, webhooks, jobs
    auth/         # Auth flows (future)
  components/     # Reusable UI — presentational, no business logic
    ui/           # Design system primitives
    home/         # Homepage sections (see HOMEPAGE_SECTION_CONTRACTS.md)
    layout/       # Header, footer, nav (desktop mega menu, mobile drawer),
                  # search dialog/button, affiliate disclosure
    products/     # ProductCard, CategoryCard (data-driven, no fabrication)
    content/      # ArticleCard
    brand/        # Wordmark (brand asset slots in config/assets.ts)
  features/       # Domain modules (catalogue, research, scoring, affiliates, editorial, analytics, search)
  lib/            # Infrastructure — supabase clients, env, seo, validation, jobs, ai/
  config/         # Static site configuration — site, assets, markets,
                  # categories content, customer needs, search index, features
  types/          # Shared domain types + generated DB types
```

## Principles

- **Server Components by default.** Client components only for interaction (mobile nav, dialogs).
- **Secrets stay server-side.** `SUPABASE_SERVICE_ROLE_KEY` is never exposed; admin operations go through `src/lib/supabase/admin.ts`.
- **No fabricated data.** Cards and pages only render fields backed by real data. No fake ratings, prices, or review counts.
- **Honest unfinished states.** Planned routes render `ComingSoonPage` with `noindex` until real content ships; data-dependent homepage sections render `null` when empty.
- **Static-first search.** `config/search-index.ts` indexes only implemented routes (pages, categories, needs). Product search arrives with the catalogue (SPEC-16); no external paid search service.
- **Markets prepared, not fabricated.** `config/markets.ts` defines US (active, USD), UK (GBP), CA (CAD), AU (AUD). Only the active market may display prices — and only from authorized merchant data.
- **Affiliate transparency.** `AffiliateDisclosure` renders wherever affiliate links appear.

## Database

`supabase/migrations/` — forward-only SQL migrations. `supabase/seed.sql` — seed data.
Regenerate TS types with `npm run db:types` after schema changes.

Core tables: `profiles`, `categories`, `products`, `product_categories`, `product_scores`, `offers`, `comparisons`, `comparison_items`, `articles`, `affiliate_clicks`. All have RLS enabled; public read is limited to published content.

## Commands

| Command             | Purpose                 |
| ------------------- | ----------------------- |
| `npm run dev`       | Dev server              |
| `npm run build`     | Production build        |
| `npm run typecheck` | TypeScript strict check |
| `npm run lint`      | ESLint                  |
| `npm test`          | Vitest unit tests       |
| `npm run test:e2e`  | Playwright e2e          |
| `npm run format`    | Prettier                |

## Environment & feature flags

`.env.example` is the contract — every var is optional at build time.
`src/lib/env.ts` validates with Zod and fails loudly on invalid values;
features check their own config and throw clear errors when missing
(never simulate success). `src/config/features.ts` centralizes flags:
`ENABLE_AFFILIATE_MONETIZATION`, `ENABLE_DROPSHIPPING`, `ENABLE_CHECKOUT`,
`ENABLE_CUSTOMER_ACCOUNTS`, `AI_ENABLED`, `WORKER_ENABLED` — all default OFF.

## Security

Security headers (CSP foundation, Referrer-Policy, Permissions-Policy,
nosniff, frame deny) in `next.config.ts`. `server-only` guards privileged
Supabase modules. `src/lib/validation/` holds Zod schemas +
`safeRedirectPath`. Full requirements: `docs/SECURITY_REQUIREMENTS.md`.
