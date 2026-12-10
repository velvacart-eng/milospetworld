"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/store/format";
import { useCart } from "./cart-provider";

interface VariantOption {
  id: string;
  cjVid: string;
  label: string | null;
  options: Record<string, string>;
  priceCents: number;
  compareAtCents: number | null;
  stock: number | null;
  imageUrl: string | null;
}

export function AddToCart({
  productId,
  productSlug,
  productName,
  fallbackImageUrl = null,
  variants,
}: {
  productId: string;
  productSlug: string;
  productName: string;
  fallbackImageUrl?: string | null;
  variants: VariantOption[];
}) {
  const router = useRouter();
  const { addItem } = useCart();
  const [variantId, setVariantIdState] = useState(variants[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [showAddedModal, setShowAddedModal] = useState(false);

  // Notify the gallery when the selected variant has its own image.
  function setVariantId(id: string) {
    setVariantIdState(id);
    const v = variants.find((x) => x.id === id);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("mpw-variant-image", { detail: v?.imageUrl ?? null }),
      );
    }
  }

  const variant = variants.find((v) => v.id === variantId) ?? variants[0];
  const outOfStock = variant ? (variant.stock ?? 1) <= 0 : true;

  useEffect(() => {
    if (!showAddedModal) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setShowAddedModal(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [showAddedModal]);

  // Group options into selectable dimensions when variants expose them.
  const optionKeys = Array.from(
    new Set(variants.flatMap((v) => Object.keys(v.options ?? {}))),
  );

  function doAdd() {
    if (!variant || outOfStock) return;
    addItem(
      {
        variantId: variant.id,
        productId,
        productSlug,
        name: productName,
        variantLabel: variant.label,
        priceCents: variant.priceCents,
        imageUrl: variant.imageUrl ?? fallbackImageUrl,
      },
      qty,
    );
  }

  function handleAdd() {
    doAdd();
    setAdded(true);
    setShowAddedModal(true);
    setTimeout(() => setAdded(false), 1600);
  }

  return (
    <div className="space-y-4">
      {optionKeys.length > 0 && (
        <div className="space-y-3">
          {optionKeys.map((key) => {
            const choices = Array.from(
              new Set(
                variants
                  .map((v) => v.options?.[key])
                  .filter((x): x is string => Boolean(x)),
              ),
            );
            if (choices.length <= 1) return null;

            // Many options → dropdown; few → buttons
            if (choices.length > 4) {
              return (
                <div key={key}>
                  <label
                    htmlFor={`opt-${key}`}
                    className="mb-1.5 block text-sm font-semibold capitalize text-charcoal"
                  >
                    {key}
                  </label>
                  <select
                    id={`opt-${key}`}
                    value={variant?.options?.[key] ?? ""}
                    onChange={(e) => {
                      const match = variants.find(
                        (v) => v.options?.[key] === e.target.value,
                      );
                      if (match) setVariantId(match.id);
                    }}
                    className="h-11 w-full rounded-[var(--radius-control)] border border-border bg-white px-3 text-sm font-medium text-charcoal outline-none focus:border-primary"
                  >
                    {choices.map((choice) => {
                      const available = variants.some(
                        (v) => v.options?.[key] === choice,
                      );
                      return (
                        <option key={choice} value={choice} disabled={!available}>
                          {choice}
                        </option>
                      );
                    })}
                  </select>
                </div>
              );
            }

            return (
              <div key={key}>
                <p className="mb-1.5 text-sm font-semibold capitalize text-charcoal">
                  {key}
                </p>
                <div className="flex flex-wrap gap-2">
                  {choices.map((choice) => {
                    const matching = variants.find(
                      (v) => v.options?.[key] === choice,
                    );
                    const active = variant?.options?.[key] === choice;
                    return (
                      <button
                        key={choice}
                        type="button"
                        disabled={!matching}
                        onClick={() => matching && setVariantId(matching.id)}
                        className={`rounded-[var(--radius-control)] border px-3 py-1.5 text-sm font-medium transition ${
                          active
                            ? "border-primary bg-primary text-white"
                            : "border-border bg-white hover:border-primary/40"
                        } disabled:opacity-40`}
                      >
                        {choice}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {variants.length > 1 && optionKeys.length === 0 &&
        (variants.length > 4 ? (
          <div>
            <label
              htmlFor="variant-select"
              className="mb-1.5 block text-sm font-semibold text-charcoal"
            >
              Options
            </label>
            <select
              id="variant-select"
              value={variant?.id ?? ""}
              onChange={(e) => setVariantId(e.target.value)}
              className="h-11 w-full rounded-[var(--radius-control)] border border-border bg-white px-3 text-sm font-medium text-charcoal outline-none focus:border-primary"
            >
              {variants.map((v) => (
                <option key={v.id} value={v.id} disabled={(v.stock ?? 1) <= 0}>
                  {v.label ?? v.id.slice(0, 8)}
                  {(v.stock ?? 1) <= 0 ? " — out of stock" : ""}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <p className="mb-1.5 text-sm font-semibold text-charcoal">Options</p>
            <div className="flex flex-wrap gap-2">
              {variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVariantId(v.id)}
                  className={`rounded-[var(--radius-control)] border px-3 py-1.5 text-sm font-medium transition ${
                    variant?.id === v.id
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-white hover:border-primary/40"
                  }`}
                >
                  {v.label ?? v.id.slice(0, 8)}
                </button>
              ))}
            </div>
          </div>
        ))}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center rounded-[var(--radius-control)] border border-border bg-white">
          <button
            type="button"
            aria-label="Decrease quantity"
            className="px-3 py-2 text-lg leading-none"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold">{qty}</span>
          <button
            type="button"
            aria-label="Increase quantity"
            className="px-3 py-2 text-lg leading-none"
            onClick={() => setQty((q) => Math.min(10, q + 1))}
          >
            +
          </button>
        </div>

        <div>
          <p className="text-2xl font-bold text-charcoal">
            {variant ? formatPrice(variant.priceCents) : "—"}
          </p>
          {variant?.compareAtCents && variant.compareAtCents > variant.priceCents && (
            <p className="text-sm text-muted-foreground">
              <span className="line-through">{formatPrice(variant.compareAtCents)}</span>
              <span className="ml-1.5 font-semibold text-honey">
                Save {Math.round((1 - variant.priceCents / variant.compareAtCents) * 100)}%
              </span>
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          size="lg"
          className="flex-1"
          disabled={!variant || outOfStock}
          onClick={handleAdd}
        >
          {outOfStock ? "Out of stock" : added ? "Added to cart ✓" : "Add to cart"}
        </Button>
        <Button
          size="lg"
          variant="honey"
          className="flex-1"
          disabled={!variant || outOfStock}
          onClick={() => {
            doAdd();
            router.push("/store/checkout");
          }}
        >
          Buy now
        </Button>
      </div>
      {!outOfStock && (
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
            <span className="inline-block h-2 w-2 rounded-full bg-primary" />
            In stock — ready to ship
          </p>
          <p className="text-xs text-muted-foreground">
            Ships in 7–12 days · Free shipping over $75 · 30-day returns
          </p>
        </div>
      )}

      {/* Post-add modal — continue shopping or checkout */}
      {showAddedModal && variant && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Added to cart"
        >
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-charcoal/50 backdrop-blur-[2px]"
            onClick={() => setShowAddedModal(false)}
          />
          <div className="relative w-full max-w-sm rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xl text-primary">
                ✓
              </span>
              <div className="min-w-0">
                <p className="font-bold text-charcoal">Added to cart</p>
                <p className="truncate text-sm text-muted-foreground">
                  {qty}× {productName}
                  {variant.label ? ` — ${variant.label}` : ""}
                </p>
              </div>
            </div>
            <div className="mt-5 grid gap-2">
              <Button
                size="lg"
                className="w-full"
                onClick={() => {
                  setShowAddedModal(false);
                  router.push("/store/checkout");
                }}
              >
                Proceed to checkout
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="w-full"
                onClick={() => setShowAddedModal(false)}
              >
                Continue shopping
              </Button>
            </div>
            <Link
              href="/store/cart"
              onClick={() => setShowAddedModal(false)}
              className="mt-3 block w-full text-center text-xs font-medium text-muted-foreground underline-offset-2 hover:text-charcoal hover:underline"
            >
              View cart
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
