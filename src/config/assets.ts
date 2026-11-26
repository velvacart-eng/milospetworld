/**
 * Central brand asset registry. Only list assets that actually exist in
 * public/ and are authorized for use. See docs/ASSETS.md for the manifest.
 */
export const brandAssets = {
  logoHorizontal: "/brand/logo-horizontal.svg",
  logoStacked: "/brand/logo-stacked.svg",
  favicon: "/brand/favicon.svg",
  mascot: null as string | null, // awaiting approved mascot illustration
  socialCover: null as string | null, // awaiting approved social image
  heroImage: null as string | null, // awaiting authorized hero photography
} as const;

export const categoryImages: Record<string, string | null> = {
  training: null,
  "toys-enrichment": null,
  grooming: null,
  feeding: null,
  "walking-travel": null,
  "smart-tech": null,
  "beds-comfort": null,
};
