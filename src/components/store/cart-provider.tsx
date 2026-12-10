"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartLine } from "@/lib/store/types";

const STORAGE_KEY = "mpw-store-cart-v1";

interface CartContextValue {
  items: CartLine[];
  count: number;
  subtotalCents: number;
  hydrated: boolean;
  addItem: (line: Omit<CartLine, "quantity">, quantity?: number) => void;
  addItems: (lines: Omit<CartLine, "quantity">[], quantity?: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clear: () => void;
  /** Replace the whole cart — used by the abandoned-cart recovery link. */
  restore: (lines: CartLine[]) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Defer to a microtask: reading localStorage is an external-system
    // sync, and setState must not run synchronously inside the effect.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) setItems(JSON.parse(raw) as CartLine[]);
      } catch {
        // corrupted cart — start fresh
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage full/blocked — cart still works in memory
    }
  }, [items, hydrated]);

  const addItem = useCallback(
    (line: Omit<CartLine, "quantity">, quantity = 1) => {
      setItems((prev) => {
        const idx = prev.findIndex((i) => i.variantId === line.variantId);
        if (idx >= 0) {
          const existing = prev[idx];
          if (!existing) return prev;
          const next = [...prev];
          next[idx] = { ...existing, quantity: existing.quantity + quantity };
          return next;
        }
        return [...prev, { ...line, quantity }];
      });
    },
    [],
  );

  const addItems = useCallback(
    (lines: Omit<CartLine, "quantity">[], quantity = 1) => {
      setItems((prev) => {
        const next = [...prev];
        for (const line of lines) {
          const idx = next.findIndex((i) => i.variantId === line.variantId);
          if (idx >= 0) {
            const existing = next[idx];
            if (existing) {
              next[idx] = { ...existing, quantity: existing.quantity + quantity };
            }
          } else {
            next.push({ ...line, quantity });
          }
        }
        return next;
      });
    },
    [],
  );

  const setQuantity = useCallback((variantId: string, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.variantId !== variantId)
        : prev.map((i) => (i.variantId === variantId ? { ...i, quantity } : i)),
    );
  }, []);

  const removeItem = useCallback((variantId: string) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const restore = useCallback((lines: CartLine[]) => setItems(lines), []);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((n, i) => n + i.quantity, 0);
    const subtotalCents = items.reduce(
      (n, i) => n + i.priceCents * i.quantity,
      0,
    );
    return { items, count, subtotalCents, hydrated, addItem, addItems, setQuantity, removeItem, clear, restore };
  }, [items, hydrated, addItem, addItems, setQuantity, removeItem, clear, restore]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
