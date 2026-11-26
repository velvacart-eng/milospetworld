# SEO Requirements

## Implemented (SPEC-00/01 + SPEC-02)

- **Centralized metadata** — `siteConfig` + `pageMetadata()` helper in
  `src/lib/seo.ts`; root layout sets title template
  `%s | Milo's Pet World`, default title/description, OG site defaults,
  Twitter `summary` card.
- **Unique page metadata** — homepage has dedicated title/description;
  each of the 7 category pages generates unique title, description and
  canonical via `generateMetadata` (`dogs/[category]/page.tsx`).
- **Canonical URLs** — `absoluteUrl()` + `alternates.canonical` on every
  page via `pageMetadata()` / explicit `alternates`.
- **Breadcrumb structured data** — `BreadcrumbList` JSON-LD on all 7
  category pages via `breadcrumbJsonLd()` (`src/lib/seo.ts`), matching the
  visible `Breadcrumb` component (Home → Dogs → Category).
- **Organization + WebSite JSON-LD** — root layout, confirmed details only.
- **Robots** — `src/app/robots.ts`: allow all, disallow `/admin`, `/api`,
  `/auth`, `/cart`, `/checkout`, `/account`, `/orders`; sitemap reference.
  Environment-aware: `VERCEL_ENV=preview|development` → `noindex` sitewide.
- **Sitemap** — `src/app/sitemap.xml` generated from implemented static
  routes only (homepage, /dogs + 7 categories, trust pages). Coming-soon
  routes are NOT listed.
- **Unfinished pages** — `ComingSoonPage` routes export `noindex` metadata.
- **Semantic HTML** — landmarks (header/nav/main/footer), single h1 per
  page, logical heading hierarchy, breadcrumbs on inner pages.
- **Image SEO** — all content imagery uses `next/image` with descriptive
  `alt`; aspect-ratio boxes reserve dimensions (CLS control).

## Explicitly NOT done (by design)

- No Product, Review, or AggregateRating schema — no verified product data.
- No FAQ schema until real FAQ content exists.
- No invented business details (address, phone, founding date, team size).
- Category pages keep editorial content indexable; if a category ever lacks
  sufficient original content it must be switched to `noindex` (current
  `config/category-pages.ts` provides genuine content for all 7).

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
