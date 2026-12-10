import "server-only";
import { createStoreAnonClient } from "./db";
import type {
  StoreProduct,
  StoreVariant,
  StoreProductWithVariants,
  StoreReviewRow,
  StoreBundleWithProducts,
} from "./types";

export type {
  StoreProductWithVariants,
  StoreReviewRow,
  StoreBundleWithProducts,
} from "./types";

export async function listStoreProducts(opts?: {
  category?: string;
  q?: string;
  sort?: "popular" | "newest" | "price-asc" | "price-desc";
  limit?: number;
}): Promise<StoreProductWithVariants[]> {
  const db = createStoreAnonClient();
  if (!db) return [];
  let q = db
    .from("store_products")
    .select("*, store_variants(*)")
    .eq("status", "active")
    .limit(opts?.limit ?? 100);
  if (opts?.category) q = q.eq("category_slug", opts.category);
  if (opts?.q) q = q.ilike("name", `%${opts.q}%`);
  switch (opts?.sort) {
    case "popular":
      q = q.order("cj_listed_num", { ascending: false, nullsFirst: false });
      break;
    case "price-asc":
    case "price-desc":
      // from_price_cents is computed post-fetch — handled below.
      break;
    default:
      q = q.order("created_at", { ascending: false });
  }
  const { data, error } = await q;
  if (error) throw error;
  const mapped = (data ?? []).map((row: Record<string, unknown>) => {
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
  if (opts?.sort === "price-asc" || opts?.sort === "price-desc") {
    const dir = opts.sort === "price-asc" ? 1 : -1;
    mapped.sort((a, b) => dir * (a.from_price_cents - b.from_price_cents));
  }
  return mapped;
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

export async function listStoreReviews(
  productId: string,
  limit = 12,
): Promise<StoreReviewRow[]> {
  const db = createStoreAnonClient();
  if (!db) return [];
  const { data, error } = await db
    .from("store_reviews")
    .select("id, author_name, rating, title, body, country, created_at")
    .eq("product_id", productId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as StoreReviewRow[];
}

/** Active bundle containing this product (either side), with partner loaded. */
export async function getBundleForProduct(
  product: StoreProductWithVariants,
): Promise<StoreBundleWithProducts | null> {
  const db = createStoreAnonClient();
  if (!db) return null;
  const { data, error } = await db
    .from("store_bundles")
    .select("id, name, product_a_id, product_b_id, discount_pct")
    .eq("active", true)
    .or(`product_a_id.eq.${product.id},product_b_id.eq.${product.id}`)
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  const partnerId =
    data.product_a_id === product.id ? data.product_b_id : data.product_a_id;
  const partner = await getStoreProductBySlugOrId(partnerId);
  if (!partner) return null;
  return {
    id: data.id,
    name: data.name,
    discount_pct: data.discount_pct,
    partner,
  };
}

async function getStoreProductBySlugOrId(
  id: string,
): Promise<StoreProductWithVariants | null> {
  const db = createStoreAnonClient();
  if (!db) return null;
  const { data, error } = await db
    .from("store_products")
    .select("*, store_variants(*)")
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle();
  if (error || !data) return null;
  const row = data as Record<string, unknown>;
  const variants = (row.store_variants as StoreVariant[] | null) ?? [];
  const prices = variants.map((v) => v.price_cents).filter(Boolean);
  const { store_variants: _v, ...product } = row;
  void _v;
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
