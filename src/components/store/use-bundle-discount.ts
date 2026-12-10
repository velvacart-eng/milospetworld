"use client";

import { useEffect, useState } from "react";
import type { CartLine } from "@/lib/store/types";

export interface BundleProductCard {
  variantId: string;
  productId: string;
  productSlug: string;
  name: string;
  variantLabel: string | null;
  priceCents: number;
  imageUrl: string | null;
}

export interface BundlePair {
  a: string;
  b: string;
  pct: number;
  productA?: BundleProductCard | null;
  productB?: BundleProductCard | null;
}

let cache: Promise<BundlePair[]> | null = null;
function loadBundles(): Promise<BundlePair[]> {
  cache ??= fetch("/api/store/bundles")
    .then((r) => (r.ok ? r.json() : []))
    .then((j) => (Array.isArray(j) ? j : []))
    .catch(() => [] as BundlePair[]);
  return cache;
}

/** All active bundle pairs (shared cache with useBundleDiscount). */
export function useBundles(): BundlePair[] | null {
  const [bundles, setBundles] = useState<BundlePair[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadBundles().then((b) => {
      if (!cancelled) setBundles(b);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return bundles;
}

/** Computes applicable bundle discounts for the current cart (client-side preview;
 *  the orders API recomputes authoritatively server-side). */
export function useBundleDiscount(items: CartLine[]): number {
  const bundles = useBundles();
  // Bump-priced lines never participate in bundle math (server enforces too).
  const normal = items.filter((i) => !i.isBump);
  if (!bundles || normal.length < 2) return 0;

  const priceByProduct = new Map<string, number>();
  for (const i of normal) {
    if (!priceByProduct.has(i.productId)) {
      priceByProduct.set(i.productId, i.priceCents);
    }
  }
  let total = 0;
  for (const b of bundles) {
    const pa = priceByProduct.get(b.a);
    const pb = priceByProduct.get(b.b);
    if (pa == null || pb == null) continue;
    total += Math.round(((pa + pb) * b.pct) / 100);
  }
  return total;
}
