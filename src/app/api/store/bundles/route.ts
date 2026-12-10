import { NextResponse } from "next/server";
import { createStoreAnonClient } from "@/lib/store/db";

export const revalidate = 300;

/**
 * GET /api/store/bundles — active bundle pairs for cart discount previews.
 * Each entry keeps {a, b, pct} for discount math and adds card data for both
 * products so the cart can render "complete the bundle" upsells.
 */
export async function GET() {
  const db = createStoreAnonClient();
  if (!db) return NextResponse.json([]);
  const { data, error } = await db
    .from("store_bundles")
    .select("product_a_id, product_b_id, discount_pct")
    .eq("active", true);
  if (error) return NextResponse.json([]);

  const productIds = [
    ...new Set(
      (data ?? []).flatMap((b) => [b.product_a_id, b.product_b_id]),
    ),
  ] as string[];
  const { data: prods } = productIds.length
    ? await db
        .from("store_products")
        .select("id, slug, name, images, store_variants(id, label, price_cents)")
        .in("id", productIds)
        .eq("status", "active")
    : { data: [] };

  const cardById = new Map(
    (prods ?? []).map((p) => {
      const vs = ((p.store_variants ?? []) as {
        id: string;
        label: string | null;
        price_cents: number;
      }[]).sort((x, y) => x.price_cents - y.price_cents);
      const v = vs[0];
      return [
        p.id as string,
        v
          ? {
              variantId: v.id,
              productId: p.id,
              productSlug: p.slug,
              name: p.name,
              variantLabel: v.label,
              priceCents: v.price_cents,
              imageUrl: (p.images as string[] | null)?.[0] ?? null,
            }
          : null,
      ] as const;
    }),
  );

  return NextResponse.json(
    (data ?? []).map((b) => ({
      a: b.product_a_id,
      b: b.product_b_id,
      pct: b.discount_pct,
      productA: cardById.get(b.product_a_id as string) ?? null,
      productB: cardById.get(b.product_b_id as string) ?? null,
    })),
  );
}
