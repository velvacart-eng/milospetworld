import { NextResponse } from "next/server";
import { createStoreAnonClient } from "@/lib/store/db";

export const revalidate = 300;

/** GET /api/store/bundles — active bundle pairs for cart discount previews. */
export async function GET() {
  const db = createStoreAnonClient();
  if (!db) return NextResponse.json([]);
  const { data, error } = await db
    .from("store_bundles")
    .select("product_a_id, product_b_id, discount_pct")
    .eq("active", true);
  if (error) return NextResponse.json([]);
  return NextResponse.json(
    (data ?? []).map((b) => ({
      a: b.product_a_id,
      b: b.product_b_id,
      pct: b.discount_pct,
    })),
  );
}
