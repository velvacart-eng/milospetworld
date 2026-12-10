"use client";

import { useEffect } from "react";

const KEY = "mpw-recent-products";
const MAX = 8;

export type RecentProduct = {
  slug: string;
  name: string;
  imageUrl: string | null;
  priceCents: number;
};

/** Records the viewed product in localStorage (call on every PDP). */
export function TrackRecentView({ product }: { product: RecentProduct }) {
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      const list: RecentProduct[] = raw ? JSON.parse(raw) : [];
      const next = [
        product,
        ...list.filter((p) => p.slug !== product.slug),
      ].slice(0, MAX);
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage unavailable — ignore
    }
  }, [product]);
  return null;
}
