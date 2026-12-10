"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Check } from "lucide-react";
import { formatPrice } from "@/lib/store/format";
import { useCart } from "./cart-provider";

interface Reco {
  variantId: string;
  productId: string;
  productSlug: string;
  name: string;
  variantLabel: string | null;
  priceCents: number;
  imageUrl: string | null;
  reason: string;
}

/** Post-purchase upsell shown on the order-success screen. */
export function PostPurchase({ purchasedProductIds }: { purchasedProductIds: string[] }) {
  const { addItem } = useCart();
  const [recos, setRecos] = useState<Reco[]>([]);
  const [added, setAdded] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    const q = purchasedProductIds.join(",");
    fetch(`/api/store/recommend?exclude=${encodeURIComponent(q)}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((j) => {
        if (!cancelled && Array.isArray(j)) setRecos(j);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [purchasedProductIds]);

  if (recos.length === 0) return null;

  return (
    <div className="mt-6 border-t border-border pt-5 text-left">
      <p className="text-sm font-bold text-charcoal">Before you go — pairs well with your order</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Add anything to your cart for next time — bundle savings apply automatically.
      </p>
      <ul className="mt-3 space-y-3">
        {recos.map((r) => (
          <li key={r.productId} className="flex items-center gap-3">
            <Link href={`/store/product/${r.productSlug}`} className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-soft-green">
              {r.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.imageUrl} alt={r.name} className="h-full w-full object-cover" loading="lazy" />
              )}
            </Link>
            <div className="min-w-0 flex-1">
              <Link
                href={`/store/product/${r.productSlug}`}
                className="line-clamp-1 text-sm font-semibold text-charcoal hover:text-primary"
              >
                {r.name}
              </Link>
              <p className="text-xs text-muted-foreground">
                {r.reason} · {formatPrice(r.priceCents)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                addItem({
                  variantId: r.variantId,
                  productId: r.productId,
                  productSlug: r.productSlug,
                  name: r.name,
                  variantLabel: r.variantLabel,
                  priceCents: r.priceCents,
                  imageUrl: r.imageUrl,
                });
                setAdded((s) => new Set(s).add(r.productId));
              }}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/40 text-primary transition hover:bg-primary hover:text-white"
              aria-label={`Add ${r.name} to cart`}
            >
              {added.has(r.productId) ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
