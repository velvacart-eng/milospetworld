"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "./cart-provider";
import type { CartLine } from "@/lib/store/types";

type State = "loading" | "restoring" | "empty" | "error";

/** Reads the recovery token, rebuilds the cart, sends the shopper to checkout. */
export function RecoverCart({ token }: { token: string }) {
  const router = useRouter();
  const { addItem, hydrated } = useCart();
  const [state, setState] = useState<State>("loading");
  const itemsRef = useRef<CartLine[]>([]);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    fetch(`/api/store/carts?token=${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: { items?: CartLine[] }) => {
        itemsRef.current = Array.isArray(j.items) ? j.items : [];
        setState(itemsRef.current.length ? "restoring" : "empty");
      })
      .catch(() => setState("error"));
  }, [token]);

  useEffect(() => {
    if (state !== "restoring" || !hydrated) return;
    for (const line of itemsRef.current) {
      addItem(line, line.quantity);
    }
    const t = setTimeout(() => router.replace("/store/checkout"), 600);
    return () => clearTimeout(t);
  }, [state, hydrated, addItem, router]);

  return (
    <div className="mx-auto max-w-md rounded-[var(--radius-card)] border border-border bg-white p-10 text-center">
      {state === "error" || state === "empty" ? (
        <>
          <h1 className="text-xl font-bold">
            {state === "empty" ? "That cart has expired" : "We couldn't find that cart"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your saved items are no longer linked to this recovery link — but
            everything is still in the store.
          </p>
          <Link
            href="/store"
            className="mt-5 inline-block rounded-[var(--radius-control)] bg-primary px-6 py-3 text-sm font-bold text-white transition hover:bg-primary-dark"
          >
            Continue shopping
          </Link>
        </>
      ) : (
        <>
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <h1 className="text-xl font-bold">Restoring your cart…</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Taking you straight back to checkout.
          </p>
        </>
      )}
    </div>
  );
}
