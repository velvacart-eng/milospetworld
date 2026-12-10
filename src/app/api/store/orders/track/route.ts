import { NextResponse } from "next/server";
import { z } from "zod";
import { createStoreServiceClient } from "@/lib/store/db";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  orderNumber: z.string().min(3).max(30),
  email: z.email(),
});

/**
 * POST /api/store/orders/track — order status lookup.
 * Requires order number + the email used at checkout (no auth needed,
 * but both must match so orders can't be enumerated).
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Store is not configured yet." }, { status: 503 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter your order number and email." }, { status: 400 });
  }

  const db = createStoreServiceClient();
  const { data: order, error } = await db
    .from("store_orders")
    .select("order_number, status, created_at, tracking, total_cents, store_order_items(name, variant_label, quantity)")
    .eq("order_number", parsed.data.orderNumber.trim())
    .eq("email", parsed.data.email.toLowerCase())
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Lookup failed." }, { status: 500 });
  }
  if (!order) {
    return NextResponse.json(
      { error: "No order found for that number and email." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    orderNumber: order.order_number,
    status: order.status,
    createdAt: order.created_at,
    totalCents: order.total_cents,
    tracking: order.tracking ?? [],
    items: order.store_order_items ?? [],
  });
}
