import "server-only";
import { createStoreServiceClient } from "./db";
import { cjCreateOrder, isCjConfigured, type CjOrderDetail } from "@/lib/cj/client";

/**
 * Fulfilment: submit a paid store order to CJ Dropshipping.
 * Called by the Stripe webhook once payment succeeds (wired at launch).
 * Idempotent — skips orders that already have a cj_order_id.
 */
export async function fulfilStoreOrder(orderId: string): Promise<{
  ok: boolean;
  cjOrderId?: string;
  error?: string;
}> {
  if (!isCjConfigured()) return { ok: false, error: "CJ_API_KEY not configured" };
  const db = createStoreServiceClient();

  const { data: order, error } = await db
    .from("store_orders")
    .select("*, store_order_items(*)")
    .eq("id", orderId)
    .single();
  if (error || !order) return { ok: false, error: "order not found" };
  if (order.cj_order_id) return { ok: true, cjOrderId: order.cj_order_id };
  if (order.status !== "paid" && order.status !== "processing") {
    return { ok: false, error: `order status ${order.status} not fulfillable` };
  }

  const items = (order.store_order_items ?? []) as {
    cj_vid: string;
    quantity: number;
  }[];
  if (!items.length) return { ok: false, error: "order has no items" };

  const addr = (order.shipping_address ?? {}) as Record<string, string>;
  try {
    const result = await cjCreateOrder({
      orderNumber: order.order_number,
      shippingCountryCode: addr.countryCode ?? "US",
      shippingCountry: addr.country ?? "United States",
      shippingProvince: addr.province,
      shippingCity: addr.city,
      shippingAddress: addr.address1 ?? "",
      shippingAddress2: addr.address2,
      shippingCustomerName: order.customer_name ?? "Customer",
      shippingPhone: addr.phone,
      shippingZip: addr.zip,
      email: order.email,
      remark: `Milo's Pet World order ${order.order_number}`,
      payType: 2, // balance payment — requires prepaid CJ balance
      products: items.map((i) => ({ vid: i.cj_vid, quantity: i.quantity })),
    });
    const cjOrderId = String(result?.orderId ?? result?.orderNumber ?? "");
    await db
      .from("store_orders")
      .update({
        cj_order_id: cjOrderId || null,
        status: "processing",
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId);
    return { ok: true, cjOrderId };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/** Pull latest tracking from CJ and store it on the order. */
export async function syncOrderTracking(orderId: string): Promise<void> {
  if (!isCjConfigured()) return;
  const db = createStoreServiceClient();
  const { data: order } = await db
    .from("store_orders")
    .select("cj_order_id")
    .eq("id", orderId)
    .single();
  if (!order?.cj_order_id) return;
  try {
    const { cjGetOrderDetail } = await import("@/lib/cj/client");
    const detail = (await cjGetOrderDetail(order.cj_order_id)) as CjOrderDetail;
    const trackingNumber =
      detail.trackingNumber ?? detail.trackNumber ?? detail.logisticsTrackNumber;
    if (trackingNumber) {
      await db
        .from("store_orders")
        .update({
          tracking: [
            {
              carrier: detail.logisticsName,
              number: trackingNumber,
              status: detail.orderStatus,
            },
          ],
          status:
            detail.orderStatus === "DELIVERED" ? "delivered" : "shipped",
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId);
    }
  } catch {
    // tracking sync is best-effort; cron can retry
  }
}
