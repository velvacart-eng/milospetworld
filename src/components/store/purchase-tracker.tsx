"use client";

import { useEffect, useRef } from "react";
import { trackPurchase } from "@/lib/analytics";

/** Fires the purchase conversion once when the checkout success view mounts. */
export function PurchaseTracker({
  orderNumber,
  totalCents,
}: {
  orderNumber: string;
  totalCents: number;
}) {
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    trackPurchase({ transactionId: orderNumber, totalCents });
  }, [orderNumber, totalCents]);
  return null;
}
