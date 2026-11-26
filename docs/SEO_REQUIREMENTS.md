# SEO Requirements

## Implemented (SPEC-00/01)

- **Centralized metadata** — `siteConfig` + `pageMetadata()` helper in
  `src/lib/seo.ts`; root layout sets title template
  `%s | Milo's Pet World`, default title/description, OG site defaults,
  Twitter `summary` card.
- **Canonical URLs** — `absoluteUrl()` + `alternates.canonical` on every
  page via `pageMetadata()`.
- **Robots** — `src/app/robots.ts`: allow all, disallow `/admin`, `/api`,
  `/auth`, `/cart`, `/checkout`, `/account`, `/orders`; sitemap reference.
  Environment-aware: `VERCEL_ENV=preview|development` → `noindex` sitewide
  (also set in root metadata).
- **Sitemap** — `src/app/sitemap.xml` generated from implemented static
  routes only. Unimplemented routes are NOT listed.
- **Structured data** — Organization + WebSite JSON-LD in root layout,
  using only confirmed details (name, URL, slogan). No invented address,
  phone, or legal entity.
- **Unfinished pages** — `ComingSoonPage` routes export `noindex` metadata.
- **Semantic HTML** — landmarks (header/nav/main/footer), single h1 per
  page, logical heading hierarchy, breadcrumbs on inner pages.

## Explicitly NOT done (by design)

- No Product, Review, or AggregateRating schema — we have no verified
  product data yet. Adding it early would mean fabricating signals.
- No FAQ schema until real FAQ content exists.
- No invented business details (address, phone, founding date, team size).

## SPEC-19 scope (future)

- Article/Guide JSON-LD on published content.
- Product + Offer schema once SPEC-22 verified catalogue exists.
- BreadcrumbList JSON-LD matching visible breadcrumbs.
- Image sitemap entries for authorized product imagery.
- Core Web Vitals monitoring + performance SEO.
- International hreflang when UK/CA/AU launch.
- Merchant listings policy compliance review before affiliate launch.

## Rules

- Every new public page MUST use `pageMetadata()` (canonical + OG + Twitter).
- Every new indexable route MUST be added to `sitemap.ts` deliberately.
- Never add structured data for data that doesn't exist on the page.
