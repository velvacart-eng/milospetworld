import { ogImage, OG_SIZE } from "@/lib/og-image";
import { siteConfig } from "@/config/site";

// twitter:image needs its own file — opengraph-image alone doesn't emit it,
// and `summary_large_image` cards render blank without one.
export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function TwitterImage() {
  return ogImage({
    eyebrow: "Researched. Reviewed. Recommended.",
    title: siteConfig.tagline,
    subtitle: siteConfig.description,
  });
}
