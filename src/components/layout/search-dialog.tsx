"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { searchEntries, type SearchEntry } from "@/config/search-index";

const typeLabels: Record<SearchEntry["type"], string> = {
  page: "Page",
  category: "Category",
  need: "By need",
};

/**
 * Site search over the static index (pages, categories, needs).
 * Product search arrives with the catalogue in SPEC-16 — no invented results.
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
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => searchEntries(query), [query]);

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

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-charcoal/50 px-4 pt-[12vh]"
      onClick={() => onOpenChange(false)}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search Milo's Pet World"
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
            placeholder="Search pages, categories and needs…"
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

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {query.trim() === "" ? (
            <p className="px-4 py-6 text-sm text-muted-foreground">
              Search pages, dog categories and common needs. Product search is coming soon.
            </p>
          ) : results.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted-foreground">
              No matches for &ldquo;{query}&rdquo;. Try a category like &ldquo;training&rdquo; or
              &ldquo;feeding&rdquo;.
            </p>
          ) : (
            <ul className="flex flex-col">
              {results.map((r) => (
                <li key={r.href + r.title}>
                  <Link
                    href={r.href}
                    onClick={() => onOpenChange(false)}
                    className="flex items-start justify-between gap-3 rounded-lg px-4 py-3 transition-colors hover:bg-soft-green"
                  >
                    <span>
                      <span className="block text-sm font-semibold text-charcoal">{r.title}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {r.description}
                      </span>
                    </span>
                    <span className="mt-0.5 shrink-0 rounded-full bg-soft-green px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                      {typeLabels[r.type]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
