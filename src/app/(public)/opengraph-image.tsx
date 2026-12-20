import { ogImage, OG_SIZE } from "@/lib/og-image";
import { siteConfig } from "@/config/site";

export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return ogImage({
    eyebrow: "Researched. Reviewed. Recommended.",
    title: siteConfig.tagline,
    subtitle: siteConfig.description,
  });
}
