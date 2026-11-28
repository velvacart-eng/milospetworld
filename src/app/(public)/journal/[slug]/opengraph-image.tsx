import { ogImage, OG_SIZE } from "@/lib/og-image";
import { siteConfig } from "@/config/site";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { getContentBySlug } from "@/lib/db/catalogue";

export const alt = "Journal article";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function JournalOgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let title = "Journal";
  let excerpt: string | null = null;

  if (isSupabaseConfigured()) {
    const db = await createPublicDbClient();
    const content = db ? await getContentBySlug(db, slug, "journal_article") : null;
    if (content) {
      title = content.title ?? title;
      excerpt = content.excerpt ?? null;
    }
  }

  return ogImage({
    eyebrow: "The Milo journal",
    title,
    subtitle: excerpt ?? `From ${siteConfig.name}`,
  });
}
