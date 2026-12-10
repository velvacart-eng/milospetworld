"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { PawIcon } from "@/components/ui/paw-icon";
import { formatPrice } from "@/lib/store/format";
import type { RecentProduct } from "./track-recent-view";

const KEY = "mpw-recent-products";
const EMPTY: RecentProduct[] = [];

let lastRaw: string | null = null;
let lastParsed: RecentProduct[] = EMPTY;

function readRecent(): RecentProduct[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === lastRaw) return lastParsed;
    lastRaw = raw;
    lastParsed = raw ? (JSON.parse(raw) as RecentProduct[]).slice(0, 8) : EMPTY;
    return lastParsed;
  } catch {
    return EMPTY;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** Horizontal "Recently viewed" rail — renders nothing if empty. */
export function RecentlyViewed() {
  const items = useSyncExternalStore(subscribe, readRecent, () => EMPTY);

  if (items.length === 0) return null;

  return (
    <div className="mb-10">
      <h2 className="mb-4 text-xl font-black tracking-tight text-charcoal">
        Recently viewed
      </h2>
      <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((p) => (
          <Link
            key={p.slug}
            href={`/store/product/${p.slug}`}
            className="group w-36 shrink-0 overflow-hidden rounded-[var(--radius-card)] border border-border bg-white transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-popover)]"
          >
            <div className="aspect-square overflow-hidden bg-soft-green">
              {p.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.imageUrl}
                  alt={p.name}
                  className="h-full w-full object-cover transition group-hover:scale-105"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <PawIcon className="h-8 w-8 text-primary/30" />
                </div>
              )}
            </div>
            <div className="p-2.5">
              <p className="line-clamp-2 text-xs font-semibold leading-snug text-charcoal">
                {p.name}
              </p>
              <p className="mt-1 text-sm font-bold text-primary">
                {formatPrice(p.priceCents)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
