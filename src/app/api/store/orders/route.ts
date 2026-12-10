import { NextResponse } from "next/server";
import { z } from "zod";
import { createStoreServiceClient } from "@/lib/store/db";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

const FREE_SHIPPING_CENTS = 7500;
const FLAT_SHIPPING_CENTS = 599;
const MAX_QTY = 10;

const bodySchema = z.object({
  email: z.email(),
  customerName: z.string().min(2).max(120),
  shipping: z.object({
    address1: z.string().min(4).max(300),
    address2: z.string().max(300).optional(),
    city: z.string().min(1).max(120),
    province: z.string().max(120).optional(),
    zip: z.string().max(30).optional(),
    countryCode: z.string().length(2),
    phone: z.string().max(40).optional(),
  }),
  items: z
    .array(
      z.object({
        variantId: z.uuid(),
        quantity: z.number().int().min(1).max(MAX_QTY),
        bump: z.boolean().optional(),
      }),
    )
    .min(1)
    .max(50),
  discountCode: z.string().max(40).optional(),
});

/**
 * POST /api/store/orders — creates a pending_payment order.
 * Prices are ALWAYS recomputed server-side from store_variants; the client
 * never sends amounts. Payment capture plugs in here once Stripe keys land.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Store is not configured yet." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form fields and try again." },
      { status: 400 },
    );
  }
  const { email, customerName, shipping, items, discountCode } = parsed.data;

  const db = createStoreServiceClient();

  // Resolve variants server-side — join through to active products only.
  const variantIds = [...new Set(items.map((i) => i.variantId))];
  const { data: variants, error: vErr } = await db
    .from("store_variants")
    .select("*, store_products!inner(id, slug, name, status)")
    .in("id", variantIds);
  if (vErr) {
    return NextResponse.json({ error: "Could not load products." }, { status: 500 });
  }

  const byId = new Map(
    (variants ?? []).map((v: Record<string, unknown>) => [
      v.id as string,
      v,
    ]),
  );

  const orderItems: {
    variant_id: string;
    product_id: string;
    name: string;
    variant_label: string | null;
    cj_vid: string;
    quantity: number;
    unit_price_cents: number;
    is_bump: boolean;
  }[] = [];
  let subtotal = 0;
  let bumpSubtotal = 0;

  for (const item of items) {
    const v = byId.get(item.variantId) as
      | {
          id: string;
          cj_vid: string;
          label: string | null;
          price_cents: number;
          bump_price_cents: number | null;
          store_products: { id: string; name: string; status: string };
        }
      | undefined;
    if (!v || v.store_products.status !== "active") {
      return NextResponse.json(
        { error: "One of the items is no longer available." },
        { status: 409 },
      );
    }
    // Order bump: honoured only when the variant actually has a bump price;
    // otherwise the request was forged and falls back to list price.
    const isBump =
      item.bump === true &&
      typeof v.bump_price_cents === "number" &&
      v.bump_price_cents > 0;
    const unitPrice = isBump ? (v.bump_price_cents as number) : v.price_cents;
    if (unitPrice <= 0) {
      return NextResponse.json(
        { error: "Pricing error — please refresh and try again." },
        { status: 500 },
      );
    }
    orderItems.push({
      variant_id: v.id,
      product_id: v.store_products.id,
      name: v.store_products.name,
      variant_label: v.label,
      cj_vid: v.cj_vid,
      quantity: item.quantity,
      unit_price_cents: unitPrice,
      is_bump: isBump,
    });
    if (isBump) bumpSubtotal += unitPrice * item.quantity;
    else subtotal += unitPrice * item.quantity;
  }

  // Discountable subtotal excludes bump-priced items (they're already
  // specially priced) — bump lines still count toward the order total.
  const discountable = subtotal;

  // Bundle discounts: when both products of an active bundle are in the
  // order, discount_pct applies once to the pair's combined unit prices.
  const productIdsInOrder = [
    ...new Set(orderItems.filter((i) => !i.is_bump).map((i) => i.product_id)),
  ];
  const priceByProduct = new Map<string, number>();
  for (const i of orderItems) {
    if (i.is_bump) continue;
    if (!priceByProduct.has(i.product_id)) {
      priceByProduct.set(i.product_id, i.unit_price_cents);
    }
  }
  let discountCents = 0;
  if (productIdsInOrder.length > 1) {
    const { data: bundles } = await db
      .from("store_bundles")
      .select("product_a_id, product_b_id, discount_pct")
      .eq("active", true)
      .in("product_a_id", productIdsInOrder)
      .in("product_b_id", productIdsInOrder);
    for (const b of bundles ?? []) {
      const pa = priceByProduct.get(b.product_a_id);
      const pb = priceByProduct.get(b.product_b_id);
      if (pa == null || pb == null) continue;
      discountCents += Math.round(((pa + pb) * b.discount_pct) / 100);
    }
    discountCents = Math.min(discountCents, discountable);
  }

  // Coupon codes — currently WELCOME10 (newsletter signup) = 10% off the
  // post-bundle subtotal. Case-insensitive; unknown codes are ignored.
  let couponCode: string | null = null;
  if (discountCode?.trim().toUpperCase() === "WELCOME10") {
    couponCode = "WELCOME10";
    discountCents += Math.round(((discountable - discountCents) * 10) / 100);
  }
  discountCents = Math.min(discountCents, discountable);

  const merchandiseCents = discountable - discountCents + bumpSubtotal;
  const shippingCents =
    merchandiseCents >= FREE_SHIPPING_CENTS ? 0 : FLAT_SHIPPING_CENTS;
  const totalCents = merchandiseCents + shippingCents;

  // Order number from the DB sequence keeps numbers gap-safe under retries.
  const { data: orderNumber, error: seqErr } = await db.rpc(
    "next_store_order_number",
  );
  if (seqErr || !orderNumber) {
    return NextResponse.json(
      { error: "Could not allocate an order number." },
      { status: 500 },
    );
  }

  const { data: order, error: oErr } = await db
    .from("store_orders")
    .insert({
      order_number: orderNumber,
      status: "pending_payment",
      email: email.toLowerCase(),
      customer_name: customerName,
      shipping_address: shipping,
      subtotal_cents: subtotal + bumpSubtotal,
      discount_cents: discountCents,
      coupon_code: couponCode,
      shipping_cents: shippingCents,
      total_cents: totalCents,
      currency: "USD",
    })
    .select("id, order_number, total_cents")
    .single();
  if (oErr || !order) {
    return NextResponse.json(
      { error: "Could not create the order." },
      { status: 500 },
    );
  }

  const { error: iErr } = await db.from("store_order_items").insert(
    orderItems.map((i) => ({ ...i, order_id: order.id })),
  );
  if (iErr) {
    // Roll back the order row so we don't leave an item-less pending order.
    await db.from("store_orders").delete().eq("id", order.id);
    return NextResponse.json(
      { error: "Could not save order items." },
      { status: 500 },
    );
  }

  // TODO(Stripe): when STRIPE_SECRET_KEY is configured, create a Checkout
  // Session for `totalCents` here and return { url } instead; the webhook at
  // /api/store/webhooks/stripe flips status to 'paid' and triggers CJ
  // fulfillment via src/lib/store/fulfil.ts.

  return NextResponse.json({
    orderNumber: order.order_number,
    totalCents: order.total_cents,
    status: "pending_payment",
  });
}
