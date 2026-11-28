import { ogImage, OG_SIZE } from "@/lib/og-image";
import { siteConfig } from "@/config/site";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { getContentBySlug } from "@/lib/db/catalogue";

export const alt = "Buying guide";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

const GUIDE_KINDS = ["buying_guide", "educational_guide", "customer_need_guide"];

export default async function GuideOgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let title = "Buying guide";
  let excerpt: string | null = null;

  if (isSupabaseConfigured()) {
    const db = await createPublicDbClient();
    const content = db ? await getContentBySlug(db, slug, GUIDE_KINDS) : null;
    if (content) {
      title = content.title ?? title;
      excerpt = content.excerpt ?? null;
    }
  }

  return ogImage({
    eyebrow: "Buying guide",
    title,
    subtitle: excerpt ?? `From ${siteConfig.name}`,
  });
}
