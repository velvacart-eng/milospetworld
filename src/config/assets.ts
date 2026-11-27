/**
 * Central brand asset registry. Only list assets that actually exist in
 * public/ and are authorized for use. See docs/ASSETS.md for the manifest
 * and docs/free-image-manifest.json for stock-photo licenses/provenance.
 */
export const brandAssets = {
  logoHorizontal: "/brand/logo-horizontal.svg",
  logoStacked: "/brand/logo-stacked.svg",
  favicon: "/brand/favicon.svg",
  mascot: "/brand/mascot.svg",
  socialCover: "/brand/social-cover.svg",
  heroImage: "/images/home/hero-golden-retriever.jpg",
  /** Owner-supplied brand kit (milo-graphics.zip) — see docs/graphics-reference/README.md */
  headerLogo: "/graphics/branding/header-logo.webp",
  horizontalWordmark: "/graphics/branding/horizontal-wordmark.webp",
  pawMark: "/graphics/branding/paw-mark.webp",
  profileIcon: "/graphics/branding/profile-icon.webp",
  heroDog: "/graphics/banners/hero-dog.webp",
} as const;

/**
 * Small category tile crops from the owner-supplied graphics kit.
 * Low resolution (~220x108) — use ONLY as small thumbnails, never
 * full-width banners. `smart-tech` intentionally has no entry: the
 * approved CC0 product photo remains the canonical image there.
 */
export const categoryTileImages: Record<string, string> = {
  training: "/graphics/categories/training.webp",
  "toys-enrichment": "/graphics/categories/toys-enrichment.webp",
  grooming: "/graphics/categories/grooming.webp",
  feeding: "/graphics/categories/feeding.webp",
  "walking-travel": "/graphics/categories/walking-travel.webp",
  "beds-comfort": "/graphics/categories/beds-comfort.webp",
};

export const categoryImages: Record<string, string | null> = {
  training: "/images/categories/training.jpg",
  "toys-enrichment": "/images/categories/toys-enrichment.jpg",
  grooming: "/images/categories/grooming.jpg",
  feeding: "/images/categories/feeding.jpg",
  "walking-travel": "/images/categories/walking-travel.jpg",
  "smart-tech": "/images/categories/smart-tech.jpg",
  "beds-comfort": "/images/categories/beds-comfort.jpg",
};
