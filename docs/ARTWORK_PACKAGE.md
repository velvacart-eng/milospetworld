# Milo's Pet World — graphics package & implementation instructions

This package contains the complete original editorial artwork set for
milospetworld.com, plus the integration code that places it. Base revision:
`8e655c5` (post Sprint 04). All artwork is original flat editorial illustration
in the site palette (`#245c46` primary green, `#e7a936` honey, `#fff8ec` cream,
`#26332e` charcoal) — no licensed photography, no product lookalikes.

## Package contents

- `public/graphics/**` — 211 assets (WebP; 27 legacy SVG covers retained)
- `artwork-inventory.csv` — exact repo path, public URL, bytes, SHA-256 per file
- `docs/ARTWORK_IMPLEMENTATION.md` — upstream integration notes
- `src/`, `tests/` — integration code (already merged on branch
  `artwork-implementation`; diff against `main` before applying elsewhere)

## Placement contract (already implemented)

| Surface | Path convention | Resolver |
| --- | --- | --- |
| Product detail, assessment, catalogue cards, comparison cards, Finder results | `public/graphics/products/<product-slug>.webp` | `src/config/illustration-index.ts` → `productIllustration(slug)` |
| Guides + journal articles | `public/graphics/guides/<article-slug>.webp` | `src/lib/guide-art.ts` → `guideCover(slug, section)` |
| Comparison index + detail | `public/graphics/comparisons/<slug>.webp` | `comparisonIllustration(slug)` |
| Breed cards + profiles | `public/graphics/breeds/<breed-slug>.webp` | `breedIllustration(slug)` |
| Shop by Need index/detail + Dogs hub tiles | `public/graphics/needs/<need-slug>.webp` | `needArtwork(slug)` |
| Section introductions / trust pages | `public/graphics/pages/<section>.webp` | `pageArtwork.*` |
| Category heroes + tiles + fallbacks | `public/graphics/editorial/<scene>.webp`, `public/graphics/categories/<slug>.webp` | `categoryArtwork(slug)`, `registeredCategoryArtwork(slug)` |
| Banners / infographics | `public/graphics/banners/`, `public/graphics/infographics/` | reserved slots — wire only where the manifest marks them in use |

All public URLs start at `/graphics/` (files live under `public/graphics/`).

## Rules Devin must preserve

1. **Approved photography wins.** `ProductArtwork` renders approved
   `image_bucket`/`image_path` media first; the slug illustration is the
   fallback. Never let generated art mask a real approved photo.
2. **Label generated product art.** When a product shows its
   `products/<slug>.webp` illustration, display the "Editorial illustration"
   label (implemented in `src/components/products/product-artwork.tsx`).
3. **Never present illustrations as merchandise photography.** Product art is
   editorial scene-setting, not a depiction of the SKU.
4. **Publication gates stay.** Draft products/assessments stay invisible —
   artwork does not bypass `public_*` views or workflow status.
5. **Keep approved brand art.** Homepage hero and Meet Milo artwork are
   unchanged; policy pages keep the small paw mark.
6. **Alt text.** Decorative banners use `alt=""`; informative illustrations
   carry descriptive alt text. Do not re-add redundant alt on decorative slots.
7. **Filenames/casing are exact** — see `artwork-inventory.csv`.

## Verification checklist

- [ ] `npx tsc --noEmit` clean; `npm test` 166/166; `npm run build` clean
- [ ] `/products` — every card shows its slug illustration or approved photo
- [ ] `/products/<slug>` + `/products/<slug>/assessment` — hero uses
      `ProductArtwork`; "Editorial illustration" label only when illustrated
- [ ] `/compare`, `/compare/<slug>` — comparison art on index cards and detail
- [ ] `/guides`, `/guides/<slug>`, `/journal`, `/journal/<slug>` — unique covers
- [ ] `/dog-breeds`, `/dog-breeds/<slug>` — breed illustrations
- [ ] `/shop-by-need`, `/shop-by-need/<slug>`, `/dogs`, `/dogs/<category>` —
      need + category art including `smart-tech`
- [ ] `/tools/dog-product-finder` — results cards render product art
- [ ] No 404s on any `/graphics/**` URL referenced by the resolvers
- [ ] Draft products (15 Sprint 04 additions pending review) render artwork on
      their public pages only after owner publication

## Known gaps (owner action, not code)

- `public/graphics/breeds/*.webp` are editorial illustrations; licensed breed
  photography can replace them later via the same filenames.
- `public/graphics/banners/home-hero.webp` is an editorial illustration; an
  approved owner photograph can replace it without code changes.
- Product photos: none licensed yet — `docs/PRODUCT_IMAGE_SOURCING.md` tracks
  permission requests; approved photos take precedence automatically.
