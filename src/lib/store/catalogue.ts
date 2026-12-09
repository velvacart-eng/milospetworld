import "server-only";
import { createStoreAnonClient } from "./db";
import type { StoreProduct, StoreVariant } from "./types";

export interface StoreProductWithVariants extends StoreProduct {
  variants: StoreVariant[];
  from_price_cents: number;
}

export async function listStoreProducts(opts?: {
  category?: string;
  limit?: number;
}): Promise<StoreProductWithVariants[]> {
  const db = createStoreAnonClient();
  if (!db) return [];
  let q = db
    .from("store_products")
    .select("*, store_variants(*)")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(opts?.limit ?? 100);
  if (opts?.category) q = q.eq("category_slug", opts.category);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map((row: Record<string, unknown>) => {
    const variants = (row.store_variants as StoreVariant[] | null) ?? [];
    const prices = variants.map((v) => v.price_cents).filter(Boolean);
    const { store_variants: _v1, ...product } = row;
    void _v1;
    return {
      ...(product as unknown as StoreProduct),
      variants,
      from_price_cents: prices.length ? Math.min(...prices) : 0,
    };
  });
}

export async function getStoreProductBySlug(
  slug: string,
): Promise<StoreProductWithVariants | null> {
  const db = createStoreAnonClient();
  if (!db) return null;
  const { data, error } = await db
    .from("store_products")
    .select("*, store_variants(*)")
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as Record<string, unknown>;
  const variants = (row.store_variants as StoreVariant[] | null) ?? [];
  const prices = variants.map((v) => v.price_cents).filter(Boolean);
  const { store_variants: _v2, ...product } = row;
  void _v2;
  return {
    ...(product as unknown as StoreProduct),
    variants: variants.sort((a, b) => a.price_cents - b.price_cents),
    from_price_cents: prices.length ? Math.min(...prices) : 0,
  };
}

export async function listStoreCategories(): Promise<
  { slug: string; name: string; count: number }[]
> {
  const products = await listStoreProducts();
  const map = new Map<string, number>();
  for (const p of products) {
    map.set(p.category_slug, (map.get(p.category_slug) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([slug, count]) => ({
      slug,
      name: slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      count,
    }))
    .sort((a, b) => b.count - a.count);
}

export { formatPrice } from "./format";
