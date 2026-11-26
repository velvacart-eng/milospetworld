# Implementation Status

_Last updated: SPEC-00/01 foundation._

## ✅ Complete

- Next.js 16 + React 19 + TS strict + Tailwind 4 project scaffold
- Design tokens (brand palette, fonts, radii, container) in `globals.css`
- Design system primitives (`components/ui/*`)
- Feature components: ProductCard, CategoryCard, ArticleCard,
  AffiliateDisclosure, Wordmark, Header/Footer/MobileNav, ComingSoonPage,
  TrustPage
- Public shell: announcement bar, sticky header, desktop dropdown nav,
  mobile drawer nav, footer, error/global-error/not-found/loading states
- Homepage (hero, approach, dog categories, transparency)
- `/dogs` index + 7 category pages (honest empty states)
- 9 trust/legal pages (about, meet-milo, editorial-policy, how-we-research,
  affiliate-disclosure, contact, privacy-policy, terms, cookie-policy)
- Coming-soon noindex pages: /products, /shop-by-need, /best, /compare,
  /guides, /journal, /tools
- Env: `.env.example` contract + Zod validation (`lib/env.ts`),
  `config/features.ts` flags (all commerce/AI features OFF)
- Supabase clients: browser, server (cookie-bound), service-role admin
  (`server-only` guarded); session-refresh middleware; safe no-op when
  unconfigured
- Security headers: CSP foundation, Referrer-Policy, Permissions-Policy,
  nosniff, frame deny; `safeRedirectPath`; Zod input schemas
- SEO: metadata helper, title template, canonicals, OG/Twitter, robots
  (env-aware noindex), sitemap, Org/WebSite JSON-LD
- Database: foundation migration + seed (categories only)
- Tests: 8 unit tests passing; Playwright smoke spec written
- Docs: full set in `docs/`
- Quality gates: typecheck ✅ lint ✅ unit ✅ build ✅

## ⚠️ Partial / pending

- Playwright browsers not yet installed — e2e spec written, execution pending
- Supabase project not yet created — clients are safe no-ops until env set
- CSP uses `unsafe-inline` for scripts (Next.js hydration) — nonce-based
  CSP planned for SPEC-21
- Mobile nav is a simple disclosure panel, not a full drawer dialog —
  adequate for foundation; revisit in SPEC-02

## ❌ Not started (by design — future specs)

- SPEC-02 through SPEC-23 per PROJECT_MASTER_SPEC.md §11
- No products, offers, reviews, or ratings in DB or UI
- No auth flows, admin dashboard, AI pipeline, affiliate tracking,
  checkout, accounts — all feature-flagged OFF
