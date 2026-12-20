"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/store/format";
import { useCart } from "./cart-provider";
import { useBundleDiscount } from "./use-bundle-discount";
import { PayPalButtons, paypalEnabled } from "./paypal-buttons";
import { OrderBump } from "./order-bump";
import { PostPurchase } from "./post-purchase";
import { PurchaseTracker } from "./purchase-tracker";

const FREE_SHIPPING_CENTS = 7500;
const FLAT_SHIPPING_CENTS = 599;

const COUNTRIES = [
  { code: "US", name: "United States" },
  { code: "CA", name: "Canada" },
  { code: "GB", name: "United Kingdom" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "ES", name: "Spain" },
  { code: "IT", name: "Italy" },
  { code: "NL", name: "Netherlands" },
  { code: "PL", name: "Poland" },
  { code: "BR", name: "Brazil" },
  { code: "MX", name: "Mexico" },
  { code: "AU", name: "Australia" },
];

interface OrderResult {
  orderNumber: string;
  totalCents: number;
  paid: boolean;
  productIds: string[];
  lines: { itemId: string; name: string; priceCents: number; quantity: number }[];
}

export function CheckoutForm() {
  const { items, subtotalCents, clear, hydrated } = useCart();
  const discountCents = useBundleDiscount(items);
  const [form, setForm] = useState({
    email: "",
    name: "",
    address1: "",
    address2: "",
    city: "",
    province: "",
    zip: "",
    country: "US",
    phone: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OrderResult | null>(null);
  const [coupon, setCoupon] = useState("");
  const processingRef = useRef(false);

  const payableCents = Math.max(0, subtotalCents - discountCents);
  const shippingCents =
    payableCents >= FREE_SHIPPING_CENTS ? 0 : FLAT_SHIPPING_CENTS;
  const totalCents = payableCents + shippingCents;

  const set = (k: keyof typeof form) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Abandoned-cart capture — snapshot the cart once a valid email exists.
  // Debounced; the API upserts by email so repeated calls are cheap.
  const snapshotTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!hydrated || items.length === 0 || !form.email.includes("@")) return;
    if (snapshotTimer.current) clearTimeout(snapshotTimer.current);
    snapshotTimer.current = setTimeout(() => {
      void fetch("/api/store/carts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, items, subtotalCents }),
      }).catch(() => undefined);
    }, 1500);
    return () => {
      if (snapshotTimer.current) clearTimeout(snapshotTimer.current);
    };
  }, [form.email, items, subtotalCents, hydrated]);

  const canSubmit = useMemo(
    () =>
      hydrated &&
      items.length > 0 &&
      form.email.includes("@") &&
      form.name.trim().length > 1 &&
      form.address1.trim().length > 3 &&
      form.city.trim().length > 1 &&
      form.country,
    [hydrated, items.length, form],
  );

  /** Creates the store order server-side; returns the order number. */
  async function createStoreOrder(): Promise<{
    orderNumber: string;
    totalCents: number;
  }> {
    const res = await fetch("/api/store/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: form.email,
        customerName: form.name,
        shipping: {
          address1: form.address1,
          address2: form.address2 || undefined,
          city: form.city,
          province: form.province || undefined,
          zip: form.zip || undefined,
          countryCode: form.country,
          phone: form.phone || undefined,
        },
        items: items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
          bump: i.isBump === true,
        })),
        discountCode: coupon.trim() || undefined,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error ?? "Could not place the order. Please try again.");
    }
    return { orderNumber: json.orderNumber, totalCents: json.totalCents };
  }

  /** Legacy no-payment flow (used only when PayPal is not configured). */
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || submitting || paypalEnabled) return;
    setSubmitting(true);
    setError(null);
    try {
      const order = await createStoreOrder();
      setResult({
        ...order,
        paid: false,
        productIds: items.map((i) => i.productId),
        lines: items.map((i) => ({
          itemId: i.productSlug,
          name: i.name,
          priceCents: i.priceCents,
          quantity: i.quantity,
        })),
      });
      clear();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error — please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  /** PayPal createOrder — store order first, then the paypal order. */
  async function paypalCreateOrder(): Promise<string> {
    if (processingRef.current) throw new Error("already processing");
    if (!canSubmit) {
      setError("Please complete your contact and shipping details first.");
      throw new Error("form incomplete");
    }
    setError(null);
    const order = await createStoreOrder();
    orderRef.current = order;
    const res = await fetch("/api/store/paypal/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderNumber: order.orderNumber }),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error ?? "Could not start payment.");
    }
    return json.paypalOrderId as string;
  }

  const orderRef = useRef<{ orderNumber: string; totalCents: number } | null>(null);

  async function paypalCapture(paypalOrderId: string) {
    if (!orderRef.current) {
      setError("Order reference lost — please contact support.");
      return;
    }
    processingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/store/paypal/capture-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: orderRef.current.orderNumber,
          paypalOrderId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Payment captured but confirmation failed — contact support with your order number.");
        return;
      }
      setResult({
        ...orderRef.current,
        paid: true,
        productIds: items.map((i) => i.productId),
        lines: items.map((i) => ({
          itemId: i.productSlug,
          name: i.name,
          priceCents: i.priceCents,
          quantity: i.quantity,
        })),
      });
      clear();
    } catch {
      setError("Network error confirming payment — if you were charged, contact support with your order number.");
    } finally {
      setSubmitting(false);
      processingRef.current = false;
    }
  }

  if (result) {
    return (
      <div className="mx-auto max-w-lg rounded-[var(--radius-card)] border border-border bg-white p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-2xl text-primary">
          ✓
        </div>
        <h2 className="text-xl font-bold">
          {result.paid ? "Payment received — thank you!" : `Order ${result.orderNumber} received`}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Order <strong>{result.orderNumber}</strong> · Total:{" "}
          <strong>{formatPrice(result.totalCents)}</strong>.
          {result.paid
            ? " Your payment is confirmed and your order is being prepared for shipment. We'll email tracking details as soon as it ships."
            : " We'll email you a confirmation and tracking details once your order ships."}
        </p>
        <Link href="/store/track" className="mt-4 inline-block text-sm text-primary underline">
          Track your order anytime →
        </Link>
        <PostPurchase purchasedProductIds={result.productIds} />
        <PurchaseTracker
          orderNumber={result.orderNumber}
          totalCents={result.totalCents}
          items={result.lines}
        />
        <div>
          <Link href="/store" className="mt-6 inline-block">
            <Button variant="outline">Continue shopping</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!hydrated) return <p className="text-muted-foreground">Loading…</p>;

  if (items.length === 0) {
    return (
      <div className="rounded-[var(--radius-card)] border border-border bg-white p-10 text-center">
        <p className="font-semibold">Nothing to check out</p>
        <Link href="/store" className="mt-4 inline-block text-primary underline">
          Back to the store
        </Link>
      </div>
    );
  }

  const input =
    "h-11 w-full rounded-[var(--radius-control)] border border-border bg-white px-3 text-sm outline-none focus:border-primary";

  return (
    <div className="pb-24 lg:pb-0">
    <form id="checkout-form" onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        <div className="rounded-[var(--radius-card)] border border-border bg-white p-5">
          <h2 className="mb-4 font-bold">Contact</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input required className={input} type="email" placeholder="Email address" value={form.email} onChange={set("email")} />
            <input required className={input} placeholder="Full name" value={form.name} onChange={set("name")} />
          </div>
        </div>

        <div className="rounded-[var(--radius-card)] border border-border bg-white p-5">
          <h2 className="mb-4 font-bold">Shipping address</h2>
          <div className="grid gap-3">
            <input required className={input} placeholder="Address line 1" value={form.address1} onChange={set("address1")} />
            <input className={input} placeholder="Address line 2 (optional)" value={form.address2} onChange={set("address2")} />
            <div className="grid gap-3 sm:grid-cols-2">
              <input required className={input} placeholder="City" value={form.city} onChange={set("city")} />
              <input className={input} placeholder="State / Province" value={form.province} onChange={set("province")} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input className={input} placeholder="ZIP / Postal code" value={form.zip} onChange={set("zip")} />
              <select className={input} value={form.country} onChange={set("country")}>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
            </div>
            <input className={input} placeholder="Phone (optional)" value={form.phone} onChange={set("phone")} />
          </div>
        </div>

        <OrderBump />

        <div className="rounded-[var(--radius-card)] border border-border bg-white p-5">
          <h2 className="mb-2 font-bold">Discount code</h2>
          <input
            className={input}
            placeholder="e.g. WELCOME10"
            value={coupon}
            onChange={(e) => setCoupon(e.target.value.toUpperCase())}
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Subscribers get 10% off with WELCOME10 — stacks with bundle deals.
          </p>
        </div>

        <div className="rounded-[var(--radius-card)] border border-border bg-white p-5">
          <h2 className="mb-2 font-bold">Payment</h2>
          {paypalEnabled ? (
            <p className="rounded-lg bg-primary-soft p-3 text-sm text-charcoal">
              Secure payment via <strong>PayPal</strong> — pay with your PayPal
              balance, bank account, or any major card. Your payment is protected
              by PayPal Buyer Protection.
            </p>
          ) : (
            <p className="rounded-lg bg-honey-light p-3 text-sm text-charcoal">
              Card payments (Stripe + PayPal) go live at launch. Placing the order
              now reserves your items and locks in pricing — no payment is
              collected yet.
            </p>
          )}
        </div>
      </div>

      <div className="h-fit rounded-[var(--radius-card)] border border-border bg-white p-5">
        <h2 className="font-bold">Order summary</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {items.map((i) => (
            <li key={i.variantId} className="flex justify-between gap-2">
              <span className="text-muted-foreground">
                {i.quantity}× {i.name}
                {i.variantLabel ? ` (${i.variantLabel})` : ""}
                {i.isBump && (
                  <span className="ml-1 rounded bg-primary-soft px-1 py-0.5 text-[10px] font-bold text-primary">
                    BUMP DEAL
                  </span>
                )}
              </span>
              <span className="font-medium">{formatPrice(i.priceCents * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-border pt-3 text-sm">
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
          <div className="flex justify-between text-base font-bold">
            <dt>Total</dt>
            <dd>{formatPrice(totalCents)}</dd>
          </div>
        </dl>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        {paypalEnabled ? (
          <div className="mt-4">
            {!canSubmit && (
              <p className="mb-2 rounded-lg bg-muted p-2 text-center text-xs text-muted-foreground">
                Fill in your details above to enable payment
              </p>
            )}
            <PayPalButtons
              disabled={!canSubmit}
              createOrder={paypalCreateOrder}
              onApproved={paypalCapture}
              onError={(msg) => setError(msg)}
            />
            {submitting && (
              <p className="mt-2 text-center text-sm text-muted-foreground">
                Confirming your payment…
              </p>
            )}
          </div>
        ) : (
          <Button type="submit" size="lg" className="mt-4 w-full" disabled={!canSubmit || submitting}>
            {submitting ? "Placing order…" : "Place order"}
          </Button>
        )}
      </div>
    </form>

    {/* Sticky mobile place-order bar */}
    {!paypalEnabled && (
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="text-base font-bold text-charcoal">{formatPrice(totalCents)}</p>
          </div>
          <Button
            type="submit"
            form="checkout-form"
            size="lg"
            className="flex-1 sm:flex-none sm:px-8"
            disabled={!canSubmit || submitting}
          >
            {submitting ? "Placing order…" : "Place order"}
          </Button>
        </div>
      </div>
    )}
    </div>
  );
}
