"use client";

import Link from "next/link";
import { PackagePlus } from "lucide-react";
import { formatPrice } from "@/lib/store/format";
import { useCart } from "./cart-provider";
import { useBundles } from "./use-bundle-discount";

/**
 * In-cart upsell: when the cart holds one half of an active bundle pair,
 * suggests the partner with the discount it unlocks.
 */
export function CartUpsell() {
  const { items, addItem } = useCart();
  const bundles = useBundles();
  if (!bundles || items.length === 0) return null;

  const inCart = new Set(items.map((i) => i.productId));
  for (const b of bundles) {
    const hasA = inCart.has(b.a);
    const hasB = inCart.has(b.b);
    if (hasA === hasB) continue;
    const partner = hasA ? b.productB : b.productA;
    if (!partner) continue;
    const ownPrice =
      items.find((i) => i.productId === (hasA ? b.a : b.b))?.priceCents ?? 0;
    const save = Math.round(((ownPrice + partner.priceCents) * b.pct) / 100);

    return (
      <div className="mb-3 rounded-lg border border-primary/30 bg-primary-soft/40 p-3">
        <p className="flex items-center gap-1.5 text-xs font-bold text-primary">
          <PackagePlus className="h-4 w-4" />
          Unlock the bundle — save {formatPrice(save)}
        </p>
        <div className="mt-2 flex items-center gap-3">
          <Link
            href={`/store/product/${partner.productSlug}`}
            className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white"
          >
            {partner.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={partner.imageUrl}
                alt={partner.name}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            )}
          </Link>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 text-sm font-semibold text-charcoal">
              {partner.name}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatPrice(partner.priceCents)} · {b.pct}% off the pair
            </p>
          </div>
          <button
            type="button"
            onClick={() => addItem(partner)}
            className="shrink-0 rounded-[var(--radius-control)] bg-primary px-3 py-2 text-xs font-bold text-white transition hover:bg-primary-dark"
          >
            Add
          </button>
        </div>
      </div>
    );
  }
  return null;
}
