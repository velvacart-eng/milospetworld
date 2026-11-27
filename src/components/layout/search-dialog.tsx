"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { searchEntries } from "@/config/search-index";
import { siteConfig } from "@/config/site";

type Hit = {
  kind: string;
  title: string;
  description: string | null;
  href: string;
};

const kindLabels: Record<string, string> = {
  product: "Product",
  category: "Category",
  need: "By need",
  brand: "Brand",
  content: "Guide",
  page: "Page",
};

/**
 * Unified discovery search (SPEC-04 §15): debounced calls to /api/search
 * backed by PostgreSQL FTS + pg_trgm, with request cancellation. Static
 * info pages are merged in so they remain findable.
 */
export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  if (!open) return null;
  return <SearchPanel onOpenChange={onOpenChange} />;
}

function SearchPanel({ onOpenChange }: { onOpenChange: (o: boolean) => void }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const trimmed = query.trim();

  useEffect(() => {
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onOpenChange(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onOpenChange]);

  // Debounced server search with cancellation of stale requests. All state
  // updates happen inside the timer/fetch callbacks, never synchronously.
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    abortRef.current?.abort();
    timerRef.current = setTimeout(async () => {
      if (trimmed.length < 2) {
        setHits([]);
        setLoading(false);
        return;
      }
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("search failed");
        const body = (await res.json()) as { results?: Hit[] };
        // Merge static info pages (not covered by the DB index) — dedupe by href.
        const staticPages = searchEntries(trimmed, 12)
          .filter((e) => e.type === "page")
          .map((e) => ({
            kind: "page",
            title: e.title,
            description: e.description,
            href: e.href,
          }));
        const seen = new Set((body.results ?? []).map((r) => r.href));
        setHits([...(body.results ?? []), ...staticPages.filter((p) => !seen.has(p.href))]);
      } catch {
        if (!controller.signal.aborted) setHits([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, trimmed.length < 2 ? 0 : 250);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [trimmed]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const catalogueHref = `/products?q=${encodeURIComponent(trimmed)}`;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-charcoal/50 px-4 pt-[12vh]"
      onClick={() => onOpenChange(false)}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Search ${siteConfig.name}`}
        className="w-full max-w-xl overflow-hidden rounded-[var(--radius-card)] border border-border bg-white shadow-[var(--shadow-popover)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, brands, guides…"
            aria-label="Search site"
            className="h-13 w-full bg-transparent text-base text-charcoal placeholder:text-muted-foreground focus:outline-none"
          />
          <button
            type="button"
            aria-label="Close search"
            onClick={() => onOpenChange(false)}
            className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-soft-green hover:text-charcoal"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2" aria-live="polite">
          {trimmed.length < 2 ? (
            <p className="px-4 py-6 text-sm text-muted-foreground">
              Search researched products, categories, brands, needs and guides.
            </p>
          ) : loading && hits.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted-foreground">Searching…</p>
          ) : hits.length === 0 ? (
            <div className="px-4 py-6">
              <p className="text-sm text-muted-foreground">
                No matches for &ldquo;{query}&rdquo;.
              </p>
              <Link
                href={catalogueHref}
                onClick={() => onOpenChange(false)}
                className="mt-3 inline-block text-sm font-semibold text-primary hover:underline"
              >
                Search the full product catalogue →
              </Link>
            </div>
          ) : (
            <>
              <ul className="flex flex-col">
                {hits.slice(0, 8).map((r) => (
                  <li key={r.href + r.title}>
                    <Link
                      href={r.href}
                      onClick={() => onOpenChange(false)}
                      className="flex items-start justify-between gap-3 rounded-lg px-4 py-3 transition-colors hover:bg-soft-green"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-charcoal">
                          {r.title}
                        </span>
                        {r.description && (
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            {r.description}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 shrink-0 rounded-full bg-soft-green px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                        {kindLabels[r.kind] ?? "Result"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="border-t border-border px-4 py-3">
                <Link
                  href={catalogueHref}
                  onClick={() => onOpenChange(false)}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  View all catalogue results for &ldquo;{trimmed}&rdquo; →
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
