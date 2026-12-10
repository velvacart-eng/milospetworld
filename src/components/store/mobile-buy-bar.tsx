"use client";

import { useState } from "react";
import { useCart } from "./cart-provider";
import { formatPrice } from "@/lib/store/format";
import { Button } from "@/components/ui/button";

/** Sticky bottom buy bar — mobile only. Uses the default (first in-stock) variant. */
export function MobileBuyBar({
  productId,
  productSlug,
  productName,
  variantId,
  variantLabel,
  priceCents,
  imageUrl,
}: {
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  variantLabel: string | null;
  priceCents: number;
  imageUrl: string | null;
}) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-charcoal">{productName}</p>
          <p className="text-sm font-semibold text-primary">{formatPrice(priceCents)}</p>
        </div>
        <Button
          className="shrink-0"
          onClick={() => {
            addItem({
              variantId,
              productId,
              productSlug,
              name: productName,
              variantLabel,
              priceCents,
              imageUrl,
            });
            setAdded(true);
            setTimeout(() => setAdded(false), 1600);
          }}
        >
          {added ? "Added ✓" : "Add to cart"}
        </Button>
      </div>
    </div>
  );
}
