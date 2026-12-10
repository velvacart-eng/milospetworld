import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createStoreServiceClient } from "@/lib/store/db";
import { isPayPalConfigured, paypalCaptureOrder } from "@/lib/store/paypal";
import { fulfilStoreOrder } from "@/lib/store/fulfil";
import {
  sendOrderConfirmationEmail,
  sendOrderNotificationEmail,
} from "@/lib/email";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  orderNumber: z.string().min(4).max(40),
  paypalOrderId: z.string().min(6).max(64),
});

/**
 * POST /api/store/paypal/capture-order
 * Captures an approved PayPal order, verifies amount + linkage server-side,
 * marks the store order paid and triggers CJ fulfilment.
 * Idempotent — a repeat call for an already-paid order is a no-op success.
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
    return NextResponse.json({ error: "Missing fields." }, { status: 400 });
  }
  const { orderNumber, paypalOrderId } = parsed.data;

  const db = createStoreServiceClient();
  const { data: order, error } = await db
    .from("store_orders")
    .select("id, order_number, status, total_cents, email")
    .eq("order_number", orderNumber)
    .single();
  if (error || !order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (order.status === "paid" || order.status === "processing") {
    // Idempotent replay — payment already captured.
    return NextResponse.json({ ok: true, status: order.status });
  }

  try {
    const capture = await paypalCaptureOrder(paypalOrderId);

    if (capture.status !== "COMPLETED") {
      return NextResponse.json(
        { error: `Payment not completed (status ${capture.status}).` },
        { status: 402 },
      );
    }
    // Linkage check: the paypal order must reference THIS store order.
    if (capture.customId && capture.customId !== order.id) {
      return NextResponse.json(
        { error: "Payment/order mismatch." },
        { status: 409 },
      );
    }
    // Amount check: captured value must match the DB total exactly.
    const capturedCents = Math.round(parseFloat(capture.amountValue ?? "0") * 100);
    if (capturedCents !== order.total_cents || capture.currencyCode !== "USD") {
      return NextResponse.json(
        { error: "Captured amount does not match the order total." },
        { status: 409 },
      );
    }

    const now = new Date().toISOString();
    const update: Record<string, unknown> = {
      status: "paid",
      updated_at: now,
      paid_at: now,
      paypal_order_id: paypalOrderId,
    };
    let { error: uErr } = await db
      .from("store_orders")
      .update(update)
      .eq("id", order.id)
      .eq("status", "pending_payment");
    if (uErr && /column/.test(uErr.message)) {
      // Migration 0037 not applied yet — fall back to columns that exist.
      const fallback = await db
        .from("store_orders")
        .update({ status: "paid", updated_at: now })
        .eq("id", order.id)
        .eq("status", "pending_payment");
      uErr = fallback.error;
    }
    if (uErr) {
      return NextResponse.json(
        { error: "Payment captured but order update failed — contact support." },
        { status: 500 },
      );
    }

    // Notifications + fulfilment — fire-and-forget, payment is already secured.
    // Manual fulfilment mode (default): owner is emailed and fulfils on CJ by
    // hand. Set STORE_AUTO_FULFIL=true to auto-create + pay CJ orders instead.
    after(async () => {
      const { data: full } = await db
        .from("store_orders")
        .select("*, store_order_items(*)")
        .eq("id", order.id)
        .single();
      const items = (full?.store_order_items ?? []) as {
        name: string;
        variant_label: string | null;
        quantity: number;
        unit_price_cents: number;
        cj_vid: string;
      }[];
      const shared = {
        orderNumber: order.order_number,
        items,
        totalCents: order.total_cents,
      };
      await Promise.all([
        sendOrderConfirmationEmail({
          ...shared,
          to: order.email,
          customerName: full?.customer_name ?? "there",
          subtotalCents: full?.subtotal_cents ?? order.total_cents,
          discountCents: full?.discount_cents ?? 0,
          shippingCents: full?.shipping_cents ?? 0,
        }),
        sendOrderNotificationEmail({
          ...shared,
          customerName: full?.customer_name ?? "Customer",
          customerEmail: order.email,
          shippingAddress: (full?.shipping_address ?? {}) as Record<string, string | undefined>,
        }),
      ]).catch(() => undefined);

      // Payment captured — stop any abandoned-cart recovery for this email.
      await db
        .from("store_abandoned_carts")
        .update({ recovered_at: now })
        .eq("email", order.email)
        .is("recovered_at", null);

      if (process.env.STORE_AUTO_FULFIL === "true") {
        fulfilStoreOrder(order.id).catch(() => undefined);
      }
    });

    return NextResponse.json({ ok: true, status: "paid" });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "PayPal capture failed." },
      { status: 502 },
    );
  }
}
