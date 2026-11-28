import { createPublicDbClient, type DbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { toCardData } from "@/components/products/product-card";
import { publicStorageUrl } from "@/lib/media";
import { guideCover } from "@/lib/guide-art";
import { listPublicComparisons } from "@/lib/db/comparisons";
import type { ProductCardData } from "@/components/products/product-card";
import type { ArticleCardData } from "@/components/content/article-card";
import type { CatalogProduct } from "@/lib/db/catalogue";

/**
 * Homepage data (launch MVP). Reads only public projections — products and
 * content appear here automatically once they pass publication gates.
 * Returns empty arrays when Supabase is not configured or nothing is
 * published yet; sections render nothing in that case.
 */

async function dbOrNull(): Promise<DbClient | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    return await createPublicDbClient();
  } catch {
    return null;
  }
}

export async function getHomePicks(limit = 3): Promise<ProductCardData[]> {
  const db = await dbOrNull();
  if (!db) return [];
  const { data, error } = await db
    .from("public_product_catalog")
    .select(
      "id,slug,name,product_type,short_description,summary,primary_category_slug,primary_category_name,brand_name,last_reviewed_at,editorial_score,image_bucket,image_path,image_alt",
    )
    .order("last_reviewed_at", { ascending: false, nullsFirst: false })
    .order("name")
    .limit(limit);
  if (error) return [];
  return ((data ?? []) as CatalogProduct[]).map((p) =>
    toCardData(p, null, publicStorageUrl(p.image_bucket, p.image_path)),
  );
}

export async function getHomeComparisons() {
  const db = await dbOrNull();
  if (!db) return [];
  return listPublicComparisons(db).then((comparisons) => comparisons.slice(0, 3)).catch(() => []);
}

const GUIDE_KINDS = ["buying_guide", "educational_guide", "customer_need_guide"];

export async function getHomeGuides(limit = 3): Promise<ArticleCardData[]> {
  const db = await dbOrNull();
  if (!db) return [];
  const { data, error } = await db
    .from("public_content")
    .select("slug,title,excerpt,first_published_at,last_substantive_update_at")
    .in("kind", GUIDE_KINDS)
    .order("first_published_at", { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []).map((c: { slug: string | null; title: string | null; excerpt: string | null; first_published_at: string | null; last_substantive_update_at: string | null }) => ({
    slug: c.slug ?? "",
    title: c.title ?? "",
    excerpt: c.excerpt ?? undefined,
    publishedAt: c.first_published_at ?? undefined,
    lastReviewedAt: c.last_substantive_update_at ?? undefined,
    imageUrl: guideCover(c.slug ?? ""),
    basePath: "/guides" as const,
  }));
}

export async function getHomeArticles(limit = 3): Promise<ArticleCardData[]> {
  const db = await dbOrNull();
  if (!db) return [];
  const { data, error } = await db
    .from("public_content")
    .select("slug,title,excerpt,first_published_at,last_substantive_update_at")
    .eq("kind", "journal_article")
    .order("first_published_at", { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []).map((c: { slug: string | null; title: string | null; excerpt: string | null; first_published_at: string | null; last_substantive_update_at: string | null }) => ({
    slug: c.slug ?? "",
    title: c.title ?? "",
    excerpt: c.excerpt ?? undefined,
    publishedAt: c.first_published_at ?? undefined,
    lastReviewedAt: c.last_substantive_update_at ?? undefined,
    imageUrl: guideCover(c.slug ?? "", "journal"),
    basePath: "/journal" as const,
  }));
}

export { GUIDE_KINDS };
