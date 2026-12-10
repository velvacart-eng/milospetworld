"use client";

import { useEffect, useState } from "react";
import { Gift } from "lucide-react";
import { formatPrice } from "@/lib/store/format";
import { useCart } from "./cart-provider";
import type { CartLine } from "@/lib/store/types";

interface BumpOffer {
  variantId: string;
  productId: string;
  productSlug: string;
  name: string;
  variantLabel: string | null;
  priceCents: number;
  originalPriceCents: number;
  imageUrl: string | null;
}

let cache: Promise<BumpOffer | null> | null = null;
function loadBump(): Promise<BumpOffer | null> {
  cache ??= fetch("/api/store/bump")
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  return cache;
}

/** One-click order bump on the checkout page — special-price add-on. */
export function OrderBump() {
  const { items, addItem, removeItem } = useCart();
  const [bump, setBump] = useState<BumpOffer | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadBump().then((b) => {
      if (!cancelled) setBump(b);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!bump) return null;
  // Hide only when the product is in the cart as a regular (full-price) line —
  // a bump line must stay visible so it can be unchecked.
  if (items.some((i) => i.productId === bump.productId && !i.isBump)) return null;

  const checked = items.some((i) => i.variantId === bump.variantId && i.isBump);
  const save = bump.originalPriceCents - bump.priceCents;

  const line: Omit<CartLine, "quantity"> = {
    variantId: bump.variantId,
    productId: bump.productId,
    productSlug: bump.productSlug,
    name: bump.name,
    variantLabel: bump.variantLabel,
    priceCents: bump.priceCents,
    imageUrl: bump.imageUrl,
    isBump: true,
  };

  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-[var(--radius-card)] border-2 border-dashed p-4 transition ${
        checked
          ? "border-primary bg-primary-soft/50"
          : "border-primary/40 bg-honey-light/40 hover:border-primary"
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) =>
          e.target.checked ? addItem(line, 1) : removeItem(bump.variantId)
        }
        className="mt-1 h-4 w-4 shrink-0 accent-[#047857]"
      />
      {bump.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={bump.imageUrl}
          alt={bump.name}
          className="h-14 w-14 shrink-0 rounded-lg object-cover"
        />
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-sm font-bold text-charcoal">
          <Gift className="h-4 w-4 shrink-0 text-primary" />
          Order bump — today only
        </span>
        <span className="mt-0.5 block text-sm text-charcoal">
          Add the <strong>{bump.name}</strong> for just{" "}
          <strong className="text-primary">{formatPrice(bump.priceCents)}</strong>
          {save > 0 && (
            <span className="ml-1.5 text-xs text-muted-foreground line-through">
              {formatPrice(bump.originalPriceCents)}
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-xs text-muted-foreground">
          One click — ships free with your order.
        </span>
      </span>
    </label>
  );
}
