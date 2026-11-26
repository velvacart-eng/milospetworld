# Implementation Status

_Last updated: SPEC-02 homepage + navigation (PR #2, pending merge)._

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

- SPEC-03 through SPEC-23 per PROJECT_MASTER_SPEC.md §11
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
