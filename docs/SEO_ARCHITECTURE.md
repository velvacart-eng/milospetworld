# SEO Architecture (SPEC-04 §20)

## Metadata

- `pageMetadata()` helper produces unique title/description/canonical/OG/
  Twitter per route; canonicals always point at the production domain.
- `/products` exports `generateMetadata`: any query param present →
  `robots: { index: false, follow: true }` with canonical `/products`.
  Arbitrary filter/sort/page combinations are never indexed (§20).
- Product detail, category, need and brand pages emit per-entity metadata;
  thin brand/need pages add `noindex` until they carry original content.
- Production-wide indexing stays disabled until explicitly authorized
  (env-aware `robots.txt` from SPEC-02).

## Structured data

- `BreadcrumbList` JSON-LD on catalogue, category, product, need and brand
  pages (breadcrumbs are rendered on all of them).
- `Product` JSON-LD on `/products/[slug]` **only for eligible products**:
  name, image, description, brand, offers **only when** a displayable price
  exists. No `Review`, `AggregateRating`, `Offer` price fields are ever
  fabricated — absent data means absent markup.
- SPEC-05 `/products/[slug]/assessment` (only exists when a published
  assessment passes every gate): `Article` + `BreadcrumbList` JSON-LD,
  per-entity metadata from the published version's title/excerpt.
  Assessments are editorial content — no `Review`/`AggregateRating`
  markup is emitted for them.
- `Organization` + `WebSite` JSON-LD site-wide (SPEC-02).

## Sitemap

`src/app/sitemap.ts` is dynamic: static routes + DB-driven entries for
published products, categories, needs and published content — all gated by
the same public projections, so unpublished/blocked items can never appear.
Filtered URLs, search URLs and admin routes are excluded.

## Index hygiene

- Real HTTP 404s for unknown/ineligible slugs (the root `app/loading.tsx`
  that caused soft-404s was removed in SPEC-04).
- Empty search results and filtered combinations carry `noindex`.
- Duplicate content: canonical tags on every indexable page.
