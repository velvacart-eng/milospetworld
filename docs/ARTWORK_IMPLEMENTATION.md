# Milo's Pet World artwork implementation

The images are integrated into the public Next.js templates. The archive contains the repo-relative asset paths, the integration source files, and an asset inventory. Its base checkout is `8e655c5`.

| Placement | Exact filename convention |
| --- | --- |
| Product detail, assessment, catalogue, comparison products and Finder results | `public/graphics/products/<product-slug>.webp` |
| Editorial guides and journal articles | `public/graphics/guides/<article-slug>.webp` |
| Comparison index and comparison detail | `public/graphics/comparisons/<comparison-slug>.webp` |
| Breed listings and profiles | `public/graphics/breeds/<breed-slug>.webp` |
| Shop by Need index and detail, and need tiles on the Dogs hub | `public/graphics/needs/<need-slug>.webp` |
| Section introductions and selected informational pages | `public/graphics/pages/<section>.webp` |
| Seven category hero and tile images, plus editorial fallback images | `public/graphics/editorial/<scene>.webp` |

The exact slug and section mappings are in `src/config/illustration-index.ts`, `src/config/editorial-art.ts`, and `src/lib/guide-art.ts`. Public URLs start at `/graphics/`. Keep the approved homepage and Meet Milo brand art. Policy pages use the small brand mark.

The new scenes are original generated editorial illustrations. The product artwork component gives approved product imagery priority, skips the legacy SVG product covers, and labels illustrated product scenes. A product's illustration becomes visible through the existing publishing workflow when the product is public.

## Devin prompt

```text
Work in gotraveled/milospetworld on a branch. The Milo artwork change is implemented
locally against 8e655c5. Use the files from milo-artwork-implementation.zip. Its
paths are relative to the repository root, and artwork-inventory.csv lists
the exact filenames. Compare the included src and tests files with the current
branch and merge the artwork changes where the branch has moved forward.
Read the local Next.js image guide before editing.

Check all 52 product slugs, including the 15 Sprint 04 additions, and keep
their artwork at public/graphics/products/<slug>.webp. Use the matching art on
the detail and assessment pages and in existing product cards and Finder
results. Preserve approved image precedence and the Editorial illustration
label on generated product artwork. Match article, comparison, breed, and
customer need art by URL slug. Check the seven category pages and overview
routes against src/config/editorial-art.ts. Keep publication gates in place.

Run typecheck, unit tests and the production build. Check desktop and mobile
on a populated preview, including the catalogue, a physical product, a training
course, an assessment, a comparison, a guide, a breed, a need and the Finder.
Report any missing assets or approved-photo gaps. Open a PR with the results.
```
