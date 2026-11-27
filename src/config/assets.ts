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
} as const;

export const categoryImages: Record<string, string | null> = {
  training: "/images/categories/training.jpg",
  "toys-enrichment": "/images/categories/toys-enrichment.jpg",
  grooming: "/images/categories/grooming.jpg",
  feeding: "/images/categories/feeding.jpg",
  "walking-travel": "/images/categories/walking-travel.jpg",
  "smart-tech": "/images/categories/smart-tech.jpg",
  "beds-comfort": "/images/categories/beds-comfort.jpg",
};
