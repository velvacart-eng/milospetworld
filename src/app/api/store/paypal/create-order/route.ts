import { NextResponse } from "next/server";
import { z } from "zod";
import { createStoreServiceClient } from "@/lib/store/db";
import { isPayPalConfigured, paypalCreateOrder } from "@/lib/store/paypal";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  orderNumber: z.string().min(4).max(40),
});

/**
 * POST /api/store/paypal/create-order
 * Creates a PayPal order for an existing pending_payment store order.
 * Amounts come ONLY from the DB — the client can never set prices.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !isPayPalConfigured()) {
    return NextResponse.json(
      { error: "Payments are not configured yet." },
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
    return NextResponse.json({ error: "Missing order number." }, { status: 400 });
  }
  const { orderNumber } = parsed.data;

  const db = createStoreServiceClient();
  const { data: order, error } = await db
    .from("store_orders")
    .select("id, order_number, status, total_cents")
    .eq("order_number", orderNumber)
    .single();
  if (error || !order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  if (order.status !== "pending_payment") {
    return NextResponse.json(
      { error: "This order has already been processed." },
      { status: 409 },
    );
  }
  if (!order.total_cents || order.total_cents <= 0) {
    return NextResponse.json({ error: "Order total invalid." }, { status: 500 });
  }

  try {
    const pp = await paypalCreateOrder({
      totalCents: order.total_cents,
      orderNumber: order.order_number,
      storeOrderId: order.id,
      description: `Milo's Pet World order ${order.order_number}`,
    });

    // Best-effort reconciliation columns — added in migration 0037; ignored if
    // the column doesn't exist yet so checkout works either way.
    await db
      .from("store_orders")
      .update({ paypal_order_id: pp.id, updated_at: new Date().toISOString() })
      .eq("id", order.id)
      .then(() => undefined, () => undefined);

    return NextResponse.json({ paypalOrderId: pp.id });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "PayPal error." },
      { status: 502 },
    );
  }
}
