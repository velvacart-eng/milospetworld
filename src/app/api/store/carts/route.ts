import { NextResponse } from "next/server";
import { z } from "zod";
import { createStoreServiceClient } from "@/lib/store/db";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

const cartLineSchema = z.object({
  variantId: z.string().max(64),
  productId: z.string().max(64),
  productSlug: z.string().max(200),
  name: z.string().max(300),
  variantLabel: z.string().max(200).nullable(),
  priceCents: z.number().int().min(0).max(10_000_000),
  imageUrl: z.string().max(1000).nullable(),
  quantity: z.number().int().min(1).max(99),
  isBump: z.boolean().optional(),
});

const bodySchema = z.object({
  email: z.email(),
  items: z.array(cartLineSchema).min(1).max(50),
  subtotalCents: z.number().int().min(0).max(100_000_000),
});

/**
 * POST /api/store/carts — snapshots a checkout-intent cart for abandonment
 * recovery. Called (debounced) when the shopper types a valid email on the
 * checkout page. Upserts by email so repeated visits keep one row; the
 * recovery_token is stable across updates.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cart snapshot." }, { status: 400 });
  }
  const { email, items, subtotalCents } = parsed.data;

  const db = createStoreServiceClient();
  const { error } = await db.from("store_abandoned_carts").upsert(
    {
      email: email.toLowerCase(),
      items,
      subtotal_cents: subtotalCents,
      updated_at: new Date().toISOString(),
      // A fresh snapshot after a prior recovery resets the sequence so the
      // shopper can be reminded about the new cart too.
      recovered_at: null,
    },
    { onConflict: "email" },
  );

  if (error) {
    return NextResponse.json({ error: "Could not save cart." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

/**
 * GET /api/store/carts?token=… — returns the saved cart for the recovery
 * page. Token is a 48-char random secret, safe to expose by link.
 */
export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Not configured." }, { status: 503 });
  }
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!/^[a-f0-9]{32,64}$/.test(token)) {
    return NextResponse.json({ error: "Invalid token." }, { status: 400 });
  }

  const db = createStoreServiceClient();
  const { data, error } = await db
    .from("store_abandoned_carts")
    .select("items")
    .eq("recovery_token", token)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: "Cart not found." }, { status: 404 });
  }
  return NextResponse.json({ items: data.items ?? [] });
}
