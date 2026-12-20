/**
 * Client-side analytics + Google Ads conversion helpers.
 * The gtag.js tag itself is injected by src/app/layout.tsx when
 * NEXT_PUBLIC_GA_MEASUREMENT_ID or NEXT_PUBLIC_GOOGLE_ADS_ID is set;
 * these helpers no-op when the tag isn't loaded.
 */
const g = globalThis as unknown as {
  gtag?: (...args: unknown[]) => void;
};

function gtag(...args: unknown[]) {
  if (typeof window !== "undefined" && typeof g.gtag === "function") {
    g.gtag(...args);
  }
}

/**
 * Fires a purchase conversion: GA4 `purchase` event when a measurement ID is
 * configured, plus the Google Ads `conversion` event when the Ads ID + label
 * are configured. `transactionId` (the order number) dedupes Ads conversions.
 */
export function trackPurchase(opts: {
  transactionId: string;
  totalCents: number;
  currency?: string;
  items?: { itemId: string; name: string; priceCents: number; quantity: number }[];
}) {
  const value = opts.totalCents / 100;
  const currency = opts.currency ?? "USD";
  const items = (opts.items ?? []).map((i) => ({
    item_id: i.itemId,
    item_name: i.name,
    price: i.priceCents / 100,
    quantity: i.quantity,
  }));

  // dataLayer push — picked up by GTM tags (GA4 ecommerce + Ads via GTM).
  const dl = (globalThis as { dataLayer?: unknown[] }).dataLayer;
  if (Array.isArray(dl)) {
    dl.push({
      event: "purchase",
      ecommerce: {
        transaction_id: opts.transactionId,
        value,
        currency,
        items,
      },
    });
  }

  if (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID) {
    gtag("event", "purchase", {
      transaction_id: opts.transactionId,
      value,
      currency,
      items,
    });
  }

  const adsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
  const label = process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL;
  if (adsId && label) {
    gtag("event", "conversion", {
      send_to: `${adsId}/${label}`,
      value,
      currency,
      transaction_id: opts.transactionId,
    });
  }
}
