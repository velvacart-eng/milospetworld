import { NextResponse } from "next/server";
import { createStoreAnonClient } from "@/lib/store/db";

export const revalidate = 300;

/**
 * GET /api/store/bump — the active order-bump offer: the cheapest variant
 * with a bump_price_cents set, belonging to an active product.
 */
export async function GET() {
  const db = createStoreAnonClient();
  if (!db) return NextResponse.json(null);

  const { data, error } = await db
    .from("store_variants")
    .select("id, label, price_cents, bump_price_cents, image_url, store_products!inner(id, slug, name, images, status)")
    .not("bump_price_cents", "is", null)
    .gt("bump_price_cents", 0)
    .eq("store_products.status", "active")
    .order("bump_price_cents", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data) return NextResponse.json(null);

  const raw = data.store_products as unknown;
  const p = (Array.isArray(raw) ? raw[0] : raw) as {
    id: string; slug: string; name: string; images: string[] | null;
  };
  if (!p) return NextResponse.json(null);
  return NextResponse.json({
    variantId: data.id,
    productId: p.id,
    productSlug: p.slug,
    name: p.name,
    variantLabel: data.label,
    priceCents: data.bump_price_cents,
    originalPriceCents: data.price_cents,
    imageUrl: p.images?.[0] ?? data.image_url ?? null,
  });
}
