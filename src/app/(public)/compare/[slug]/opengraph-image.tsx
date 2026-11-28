import { ogImage, OG_SIZE } from "@/lib/og-image";
import { siteConfig } from "@/config/site";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { getPublicComparison } from "@/lib/db/comparisons";

export const alt = "Product comparison";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function ComparisonOgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let title = "Product comparison";
  let summary: string | null = null;

  if (isSupabaseConfigured()) {
    const db = await createPublicDbClient();
    try {
      const data = db ? await getPublicComparison(db, slug) : null;
      if (data) {
        title = data.comparison.title ?? title;
        summary = data.comparison.summary ?? null;
      }
    } catch {
      // Draft or missing — fall back to generic card.
    }
  }

  return ogImage({
    eyebrow: "Head-to-head comparison",
    title,
    subtitle: summary ?? `Evidence-based comparison on ${siteConfig.name}`,
  });
}
