"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/store/format";
import { useCart } from "./cart-provider";
import { useBundleDiscount } from "./use-bundle-discount";
import { CartUpsell } from "./cart-upsell";

const FREE_SHIPPING_CENTS = 7500;
const FLAT_SHIPPING_CENTS = 599;

/** Slide-over cart drawer — opens from the nav cart icon on all devices. */
export function CartDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { items, count, subtotalCents, setQuantity, removeItem, hydrated } = useCart();
  const discountCents = useBundleDiscount(items);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  const payableCents = Math.max(0, subtotalCents - discountCents);
  const shippingCents = payableCents >= FREE_SHIPPING_CENTS ? 0 : FLAT_SHIPPING_CENTS;
  const remaining = FREE_SHIPPING_CENTS - payableCents;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <button
        type="button"
        aria-label="Close cart"
        className="absolute inset-0 bg-charcoal/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-charcoal">
            <ShoppingCart className="h-5 w-5 text-primary" />
            Your cart {hydrated && count > 0 && `(${count})`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-muted-foreground transition hover:bg-soft-green hover:text-charcoal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!hydrated || items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <ShoppingCart className="h-10 w-10 text-muted-foreground/40" />
            <p className="font-semibold text-charcoal">Your cart is empty</p>
            <Button variant="outline" onClick={onClose}>
              Continue shopping
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {remaining > 0 && (
                <p className="mb-3 rounded-lg bg-primary-soft px-3 py-2 text-xs font-semibold text-primary">
                  Add {formatPrice(remaining)} more for free shipping
                </p>
              )}
              <CartUpsell />
              <ul className="space-y-4">
                {items.map((item) => (
                  <li key={item.variantId} className="flex gap-3">
                    <Link
                      href={`/store/product/${item.productSlug}`}
                      onClick={onClose}
                      className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-soft-green"
                    >
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                      ) : null}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/store/product/${item.productSlug}`}
                        onClick={onClose}
                        className="line-clamp-1 text-sm font-semibold text-charcoal hover:text-primary"
                      >
                        {item.name}
                      </Link>
                      {item.variantLabel && (
                        <p className="text-xs text-muted-foreground">{item.variantLabel}</p>
                      )}
                      {item.isBump && (
                        <p className="text-xs font-semibold text-primary">Bump deal</p>
                      )}
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex items-center rounded-[var(--radius-control)] border border-border">
                          <button
                            type="button"
                            aria-label="Decrease"
                            className="px-2 py-0.5 text-sm"
                            onClick={() => setQuantity(item.variantId, item.quantity - 1)}
                          >
                            −
                          </button>
                          <span className="w-6 text-center text-xs font-semibold">{item.quantity}</span>
                          <button
                            type="button"
                            aria-label="Increase"
                            className="px-2 py-0.5 text-sm"
                            onClick={() => setQuantity(item.variantId, item.quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          aria-label="Remove"
                          className="text-muted-foreground transition hover:text-red-600"
                          onClick={() => removeItem(item.variantId)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <p className="shrink-0 text-sm font-bold text-charcoal">
                      {formatPrice(item.priceCents * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-border px-5 py-4">
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd>{formatPrice(subtotalCents)}</dd>
                </div>
                {discountCents > 0 && (
                  <div className="flex justify-between text-primary">
                    <dt className="font-medium">Bundle savings</dt>
                    <dd className="font-semibold">−{formatPrice(discountCents)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Shipping</dt>
                  <dd>{shippingCents === 0 ? "Free" : formatPrice(shippingCents)}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
                  <dt>Total</dt>
                  <dd>{formatPrice(payableCents + shippingCents)}</dd>
                </div>
              </dl>
              <Button
                size="lg"
                className="mt-4 w-full"
                onClick={() => {
                  onClose();
                  router.push("/store/checkout");
                }}
              >
                Checkout · {formatPrice(payableCents + shippingCents)}
              </Button>
              <Link
                href="/store/cart"
                onClick={onClose}
                className="mt-2 block text-center text-sm font-medium text-muted-foreground underline-offset-2 hover:text-primary hover:underline"
              >
                View full cart
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
