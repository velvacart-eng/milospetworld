"use client";

import { useState } from "react";
import { PackageSearch, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/store/format";

type TrackResult = {
  orderNumber: string;
  status: string;
  createdAt: string;
  totalCents: number;
  tracking: { carrier?: string; number?: string; url?: string; status?: string }[];
  items: { name: string; variant_label: string | null; quantity: number }[];
};

const STATUS_LABEL: Record<string, string> = {
  pending_payment: "Awaiting payment",
  paid: "Paid — preparing your order",
  processing: "Processing at warehouse",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export function TrackOrderForm() {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackResult | null>(null);

  const input =
    "h-11 w-full rounded-[var(--radius-control)] border border-border bg-white px-3 text-sm outline-none focus:border-primary";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/store/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, email }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not find that order.");
        return;
      }
      setResult(json);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <form
        onSubmit={submit}
        className="rounded-[var(--radius-card)] border border-border bg-white p-6"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-primary">
            <PackageSearch className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-bold text-charcoal">Track your order</h2>
            <p className="text-xs text-muted-foreground">
              Enter your order number and checkout email.
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-3">
          <input
            required
            className={input}
            placeholder="Order number (e.g. MPW-1001)"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
          />
          <input
            required
            type="email"
            className={input}
            placeholder="Email used at checkout"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <Button type="submit" className="mt-4 w-full" disabled={loading}>
          {loading ? "Looking up…" : "Track order"}
        </Button>
      </form>

      {result && (
        <div className="mt-4 rounded-[var(--radius-card)] border border-border bg-white p-6">
          <div className="flex items-center justify-between">
            <p className="font-bold text-charcoal">Order {result.orderNumber}</p>
            <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
              {STATUS_LABEL[result.status] ?? result.status}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Placed {new Date(result.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} · Total {formatPrice(result.totalCents)}
          </p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {result.items.map((i, idx) => (
              <li key={idx} className="flex justify-between gap-2 text-muted-foreground">
                <span>{i.quantity}× {i.name}{i.variant_label ? ` (${i.variant_label})` : ""}</span>
              </li>
            ))}
          </ul>
          {result.tracking.length > 0 ? (
            <div className="mt-4 space-y-2 border-t border-border pt-4">
              {result.tracking.map((t, idx) => (
                <div key={idx} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {t.carrier ?? "Carrier"}: <strong className="text-charcoal">{t.number}</strong>
                  </span>
                  {t.url && (
                    <a
                      href={t.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      Track <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 border-t border-border pt-4 text-sm text-muted-foreground">
              Tracking is added here as soon as your order ships — you&apos;ll also
              get an email with the tracking link.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
