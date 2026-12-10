import { NextResponse } from "next/server";
import { createStoreAnonClient } from "@/lib/store/db";

export const dynamic = "force-dynamic";

/**
 * GET /api/store/recommend?exclude=id1,id2 — post-purchase upsell picks:
 * bundle partners of the purchased products first, then bestsellers.
 * Returns minimal card data.
 */
export async function GET(request: Request) {
  const db = createStoreAnonClient();
  if (!db) return NextResponse.json([]);

  const exclude = (new URL(request.url).searchParams.get("exclude") ?? "")
    .split(",")
    .filter((s) => /^[0-9a-f-]{36}$/i.test(s));

  const picks: Record<string, {
    variantId: string; productId: string; productSlug: string; name: string;
    variantLabel: string | null; priceCents: number; imageUrl: string | null;
    reason: string;
  }> = {};

  // Bundle partners of the purchased products — strongest "complete the set".
  if (exclude.length > 0) {
    const { data: bundles } = await db
      .from("store_bundles")
      .select("name, discount_pct, product_a_id, product_b_id")
      .eq("active", true)
      .or(`product_a_id.in.(${exclude.join(",")}),product_b_id.in.(${exclude.join(",")})`);
    const partnerIds = [
      ...new Set(
        (bundles ?? [])
          .flatMap((b) => [b.product_a_id, b.product_b_id])
          .filter((id: string) => !exclude.includes(id)),
      ),
    ].slice(0, 3);
    if (partnerIds.length > 0) {
      const { data: prods } = await db
        .from("store_products")
        .select("id, slug, name, images, store_variants(id, label, price_cents)")
        .in("id", partnerIds)
        .eq("status", "active");
      for (const p of prods ?? []) {
        const vs = ((p.store_variants ?? []) as { id: string; label: string | null; price_cents: number }[])
          .sort((a, b) => a.price_cents - b.price_cents);
        const v = vs[0];
        if (!v) continue;
        picks[p.id] = {
          variantId: v.id, productId: p.id, productSlug: p.slug, name: p.name,
          variantLabel: v.label, priceCents: v.price_cents,
          imageUrl: (p.images as string[] | null)?.[0] ?? null,
          reason: "Completes your bundle",
        };
      }
    }
  }

  // Fill remaining slots with bestsellers.
  if (Object.keys(picks).length < 3) {
    const { data: best } = await db
      .from("store_products")
      .select("id, slug, name, images, cj_listed_num, store_variants(id, label, price_cents)")
      .eq("status", "active")
      .order("cj_listed_num", { ascending: false })
      .limit(8);
    for (const p of best ?? []) {
      if (Object.keys(picks).length >= 3) break;
      if (exclude.includes(p.id) || picks[p.id]) continue;
      const vs = ((p.store_variants ?? []) as { id: string; label: string | null; price_cents: number }[])
        .sort((a, b) => a.price_cents - b.price_cents);
      const v = vs[0];
      if (!v) continue;
      picks[p.id] = {
        variantId: v.id, productId: p.id, productSlug: p.slug, name: p.name,
        variantLabel: v.label, priceCents: v.price_cents,
        imageUrl: (p.images as string[] | null)?.[0] ?? null,
        reason: "Bestseller",
      };
    }
  }

  return NextResponse.json(Object.values(picks));
}
