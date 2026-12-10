"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "./cart-provider";
import { formatPrice } from "@/lib/store/format";
import type { StoreProductWithVariants } from "@/lib/store/types";
import { PackagePlus, Check } from "lucide-react";

function defaultVariant(p: StoreProductWithVariants) {
  return (
    p.variants.find((v) => (v.stock ?? 1) > 0) ?? p.variants[0]
  );
}

function cartLine(p: StoreProductWithVariants) {
  const v = defaultVariant(p);
  if (!v) return null;
  return {
    variantId: v.id,
    productId: p.id,
    productSlug: p.slug,
    name: p.name,
    variantLabel: v.label,
    priceCents: v.price_cents,
    imageUrl: p.images?.[0] ?? v.image_url ?? null,
  };
}

/** "Buy together & save" card shown on product pages when a bundle exists. */
export function BundleCard({
  product,
  partner,
  bundleName,
  discountPct,
}: {
  product: StoreProductWithVariants;
  partner: StoreProductWithVariants;
  bundleName: string;
  discountPct: number;
}) {
  const { addItems } = useCart();
  const [added, setAdded] = useState(false);

  const own = cartLine(product);
  const other = cartLine(partner);
  if (!own || !other) return null;

  const combined = own.priceCents + other.priceCents;
  const save = Math.round((combined * discountPct) / 100);
  const partnerImg = partner.images?.[0] ?? null;

  return (
    <div className="rounded-[var(--radius-card)] border-2 border-primary/25 bg-gradient-to-br from-primary-soft/60 to-white p-5">
      <div className="flex items-center gap-2">
        <PackagePlus className="h-5 w-5 text-primary" />
        <p className="text-sm font-bold text-charcoal">
          {bundleName} — save {formatPrice(save)}
        </p>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <div className="flex -space-x-3">
          {[product.images?.[0], partnerImg].map((img, i) => (
            <span
              key={i}
              className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-lg border-2 border-white bg-soft-green"
            >
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={img}
                  alt={i === 0 ? product.name : partner.name}
                  className="h-full w-full object-cover"
                />
              ) : null}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-charcoal">
            {product.name}
          </p>
          <p className="truncate text-sm text-muted-foreground">
            + {partner.name}
          </p>
          <p className="mt-0.5 text-sm">
            <span className="font-bold text-primary">
              {formatPrice(combined - save)}
            </span>
            <span className="ml-1.5 text-xs text-muted-foreground line-through">
              {formatPrice(combined)}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => {
            addItems([own, other]);
            setAdded(true);
            setTimeout(() => setAdded(false), 2000);
          }}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-primary text-sm font-bold text-white transition hover:bg-primary-dark"
        >
          {added ? <Check className="h-4 w-4" /> : <PackagePlus className="h-4 w-4" />}
          {added ? "Added!" : "Add both & save"}
        </button>
        <Link
          href={`/store/product/${partner.slug}`}
          className="inline-flex h-11 items-center rounded-[var(--radius-control)] border border-border bg-white px-4 text-sm font-semibold text-charcoal transition hover:border-primary/40"
        >
          View pair
        </Link>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Discount applied automatically at checkout when both items are in your
        cart.
      </p>
    </div>
  );
}
