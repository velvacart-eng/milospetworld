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
| `public/brand/mascot.svg`          | Milo mascot illustration       | Original vector created for this project       | Project-owned original work | Active (owner-authorized visual MVP)  |
| `public/brand/mascot.webp`         | Milo mascot illustration       | —                                              | —                           | Pending raster export                  |
| `public/brand/social-cover.svg`    | OG/social share image 1200×630 | Original vector created for this project       | Project-owned original work | Active (owner-authorized visual MVP)  |
| `public/brand/social-cover.webp`   | OG/social share image 1200×630 | —                                              | —                           | Pending                            |
| `public/images/home/hero-golden-retriever.jpg` | Homepage hero photography | Scott Beckner via Wikimedia Commons | CC BY 2.0 | Active — staged in media pipeline for review |
| `public/images/categories/*.jpg`   | 7 category images              | See `docs/free-image-manifest.json`            | CC0 / CC BY / CC BY-SA     | Active — staged in media pipeline for review |

## Usage rules

- `brandAssets` maps logical slots → paths or `null`. Components must
  handle `null` with original SVG/CSS fallbacks (current behavior).
- When photography is licensed: add the file, set the path in
  `src/config/assets.ts`, update this manifest with source + license, and
  re-verify `alt` text and `sizes` attributes.
- SVG logos are rendered with plain `<img>` (Next/Image does not optimize
  SVG); photographic slots use `next/image` with responsive `sizes`.
- SPEC-05A note: `mascot.svg` and `social-cover.svg` are original vector
  works created for this project. The owner authorized the visual MVP on
  2026-11-27 (issue #6), so `brandAssets.mascot` / `brandAssets.socialCover`
  are now wired. AI-generated imagery (media pipeline) is for
  lifestyle/editorial contexts only and must never substitute for these
  brand assets or authentic product photography.
- Stock photography was sourced via the Openverse API with
  `license_type=commercial` (CC0 / CC BY / CC BY-SA only — no NC). Full
  provenance, creator, license version and source URLs are recorded in
  `docs/free-image-manifest.json` (regenerate with
  `node scripts/source-free-images.mjs`). BY/BY-SA attribution is rendered
  in the homepage "Photo credits" section.
- Apple touch icon: add `public/brand/apple-touch-icon.png` (180×180) and
  register it in `layout.tsx` metadata when supplied.
