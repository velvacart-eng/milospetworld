"use client";

import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { formatPrice } from "@/lib/store/format";
import { useCart } from "./cart-provider";
import { useBundleDiscount } from "./use-bundle-discount";
import { CartUpsell } from "./cart-upsell";

const FREE_SHIPPING_CENTS = 7500;
const FLAT_SHIPPING_CENTS = 599;

export function CartView() {
  const { items, subtotalCents, setQuantity, removeItem, hydrated } = useCart();
  const discountCents = useBundleDiscount(items);

  if (!hydrated) {
    return <p className="text-muted-foreground">Loading cart…</p>;
  }

  if (items.length === 0) {
    return (
      <div className="rounded-[var(--radius-card)] border border-border bg-white p-10 text-center">
        <p className="text-lg font-semibold">Your cart is empty</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Add something your dog will love.
        </p>
        <Link href="/store" className={buttonClasses({ className: "mt-5" })}>
          Browse the store
        </Link>
      </div>
    );
  }

  const payableCents = Math.max(0, subtotalCents - discountCents);
  const shippingCents = payableCents >= FREE_SHIPPING_CENTS ? 0 : FLAT_SHIPPING_CENTS;
  const remaining = FREE_SHIPPING_CENTS - payableCents;

  return (
    <div className="pb-24 lg:pb-0">
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-3">
        <CartUpsell />
        {items.map((item) => (
          <div
            key={item.variantId}
            className="flex gap-4 rounded-[var(--radius-card)] border border-border bg-white p-4"
          >
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-soft-green">
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <Link
                href={`/store/product/${item.productSlug}`}
                className="font-semibold text-charcoal hover:text-primary"
              >
                {item.name}
              </Link>
              {item.variantLabel && (
                <p className="text-sm text-muted-foreground">{item.variantLabel}</p>
              )}
              {item.isBump && (
                <p className="text-xs font-semibold text-primary">Bump deal</p>
              )}
              <div className="mt-2 flex items-center gap-3">
                <div className="flex items-center rounded-[var(--radius-control)] border border-border">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    className="px-2.5 py-1"
                    onClick={() => setQuantity(item.variantId, item.quantity - 1)}
                  >
                    −
                  </button>
                  <span className="w-7 text-center text-sm font-semibold">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    className="px-2.5 py-1"
                    onClick={() => setQuantity(item.variantId, item.quantity + 1)}
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="text-sm text-muted-foreground underline hover:text-primary"
                  onClick={() => removeItem(item.variantId)}
                >
                  Remove
                </button>
              </div>
            </div>
            <p className="shrink-0 font-semibold">
              {formatPrice(item.priceCents * item.quantity)}
            </p>
          </div>
        ))}
      </div>

      <div className="h-fit rounded-[var(--radius-card)] border border-border bg-white p-5">
        <h2 className="font-bold">Order summary</h2>
        {remaining > 0 && (
          <p className="mt-1 text-sm text-primary">
            Add {formatPrice(remaining)} more for free shipping
          </p>
        )}
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="font-medium">{formatPrice(subtotalCents)}</dd>
          </div>
          {discountCents > 0 && (
            <div className="flex justify-between text-primary">
              <dt className="font-medium">Bundle savings</dt>
              <dd className="font-semibold">−{formatPrice(discountCents)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Shipping</dt>
            <dd className="font-medium">
              {shippingCents === 0 ? "Free" : formatPrice(shippingCents)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
            <dt>Total</dt>
            <dd>{formatPrice(payableCents + shippingCents)}</dd>
          </div>
        </dl>
        <Link
          href="/store/checkout"
          className={buttonClasses({ size: "lg", className: "mt-4 w-full" })}
        >
          Checkout
        </Link>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Secure checkout · Cards, Apple Pay &amp; more
        </p>
      </div>
    </div>

    {/* Sticky mobile checkout bar */}
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">Total</p>
          <p className="text-base font-bold text-charcoal">
            {formatPrice(payableCents + shippingCents)}
          </p>
        </div>
        <Link href="/store/checkout" className={buttonClasses({ size: "lg", className: "flex-1 sm:flex-none sm:px-8" })}>
          Checkout
        </Link>
      </div>
    </div>
    </div>
  );
}
