# Brand Asset Manifest

Central registry: `src/config/assets.ts` (`brandAssets`). Files live under
`public/brand/` and `public/images/`. **Only authorized assets may be used —
never scrape Google Images, Amazon, Chewy or competitor sites, and never
fabricate a license.**

| Path                               | Purpose                        | Source / provenance                            | License / permission        | Status                                |
| ---------------------------------- | ------------------------------ | ---------------------------------------------- | --------------------------- | ------------------------------------- |
| `public/brand/logo-horizontal.svg` | Header logo (desktop)          | Original vector created for this project       | Project-owned original work | Active (temporary pending final logo) |
| `public/brand/logo-stacked.svg`    | Stacked logo (footer/mobile)   | Original vector created for this project       | Project-owned original work | Active (temporary pending final logo) |
| `public/brand/favicon.svg`         | Favicon                        | Original vector (paw + bandana, brand palette) | Project-owned original work | Active                                |
| `public/brand/mascot.svg`          | Milo mascot illustration       | Original vector created for this project       | Project-owned original work | **Prepared — pending approval**       |
| `public/brand/mascot.webp`         | Milo mascot illustration       | —                                              | —                           | **Pending approved artwork**          |
| `public/brand/social-cover.svg`    | OG/social share image 1200×630 | Original vector created for this project       | Project-owned original work | **Prepared — pending approval**       |
| `public/brand/social-cover.webp`   | OG/social share image 1200×630 | —                                              | —                           | **Pending**                           |
| `public/images/home/hero.webp`     | Homepage hero photography      | —                                              | —                           | **Pending authorized photography**    |
| `public/images/categories/*.webp`  | 7 category images              | —                                              | —                           | **Pending authorized photography**    |

## Usage rules

- `brandAssets` maps logical slots → paths or `null`. Components must
  handle `null` with original SVG/CSS fallbacks (current behavior).
- When photography is licensed: add the file, set the path in
  `src/config/assets.ts`, update this manifest with source + license, and
  re-verify `alt` text and `sizes` attributes.
- SVG logos are rendered with plain `<img>` (Next/Image does not optimize
  SVG); photographic slots use `next/image` with responsive `sizes`.
- SPEC-05A note: `mascot.svg` and `social-cover.svg` are original vector
  drafts prepared for owner approval. `brandAssets.mascot` /
  `brandAssets.socialCover` intentionally remain `null` — do not wire them
  into `src/config/assets.ts` or replace active assets until the owner
  approves the artwork. AI-generated imagery (media pipeline) is for
  lifestyle/editorial contexts only and must never substitute for these
  brand assets or authentic product photography.
- Apple touch icon: add `public/brand/apple-touch-icon.png` (180×180) and
  register it in `layout.tsx` metadata when supplied.
