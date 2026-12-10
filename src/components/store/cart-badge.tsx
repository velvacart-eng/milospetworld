"use client";

import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { useCart } from "./cart-provider";
import { CartDrawer } from "./cart-drawer";

export function CartBadge() {
  const { count, hydrated } = useCart();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-white text-charcoal transition hover:border-primary/40 sm:h-9 sm:w-auto sm:gap-1.5 sm:rounded-[var(--radius-control)] sm:px-3 sm:text-sm sm:font-semibold"
        aria-label={`Cart, ${hydrated ? count : 0} items`}
      >
        <ShoppingCart className="h-4 w-4" />
        <span className="hidden sm:inline">Cart</span>
        {hydrated && count > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-honey px-1 text-[11px] font-bold text-charcoal">
            {count}
          </span>
        )}
      </button>
      <CartDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}
