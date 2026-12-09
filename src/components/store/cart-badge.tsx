"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useCart } from "./cart-provider";

export function CartBadge() {
  const { count, hydrated } = useCart();
  return (
    <Link
      href="/store/cart"
      className="relative inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-border bg-white px-3 text-sm font-semibold text-charcoal hover:border-primary/40"
      aria-label={`Cart, ${hydrated ? count : 0} items`}
    >
      <ShoppingCart className="h-4 w-4" />
      <span className="hidden sm:inline">Cart</span>
      {hydrated && count > 0 && (
        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-honey px-1 text-[11px] font-bold text-charcoal">
          {count}
        </span>
      )}
    </Link>
  );
}
