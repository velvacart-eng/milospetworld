"use client";

import { useEffect, useRef } from "react";
import { trackPurchase } from "@/lib/analytics";

/** Fires the purchase conversion once when the checkout success view mounts. */
export function PurchaseTracker({
  orderNumber,
  totalCents,
  items,
}: {
  orderNumber: string;
  totalCents: number;
  items?: { itemId: string; name: string; priceCents: number; quantity: number }[];
}) {
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    trackPurchase({ transactionId: orderNumber, totalCents, items });
  }, [orderNumber, totalCents, items]);
  return null;
}
