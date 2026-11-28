import { ogImage, OG_SIZE } from "@/lib/og-image";
import { siteConfig } from "@/config/site";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { getCatalogueProduct } from "@/lib/db/catalogue";

export const alt = "Product preview";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function ProductOgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let name = "Dog product review";
  let brand: string | null = null;
  let category: string | null = null;

  if (isSupabaseConfigured()) {
    const db = await createPublicDbClient();
    const product = db ? await getCatalogueProduct(db, slug) : null;
    if (product) {
      name = product.name ?? name;
      brand = product.brand_name ?? null;
      category = product.primary_category_name ?? null;
    }
  }

  return ogImage({
    eyebrow: ["Product review", brand].filter(Boolean).join(" · "),
    title: name,
    subtitle: [category, "Editorial assessment on", siteConfig.name].filter(Boolean).join(" — "),
  });
}
