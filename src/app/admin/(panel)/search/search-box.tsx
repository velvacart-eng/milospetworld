"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, Loader2 } from "lucide-react";

interface Result {
  id: string;
  name: string;
  slug: string;
  href: string;
}
interface Results {
  products: Result[];
  brands: Result[];
  categories: Result[];
  needs: Result[];
}

const SECTIONS: { key: keyof Results; label: string }[] = [
  { key: "products", label: "Products" },
  { key: "brands", label: "Brands" },
  { key: "categories", label: "Categories" },
  { key: "needs", label: "Customer needs" },
];

export function AdminSearch() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // "/" focuses search from anywhere in admin.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const query = q.trim();
    const t = setTimeout(async () => {
      if (query.length < 2) {
        setResults(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const res = await fetch(`/api/admin/search?q=${encodeURIComponent(query)}`, {
          signal: ctrl.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as Results;
          setResults(data);
          setActiveIndex(-1);
        }
      } catch {
        /* aborted or network error */
      } finally {
        setLoading(false);
      }
    }, query.length < 2 ? 0 : 250);
    return () => clearTimeout(t);
  }, [q]);

  const flat: Result[] = results
    ? SECTIONS.flatMap((s) => results[s.key])
    : [];

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, flat.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter" && activeIndex >= 0 && flat[activeIndex]) {
      e.preventDefault();
      window.location.href = flat[activeIndex].href;
    } else if (e.key === "Escape") {
      setQ("");
      inputRef.current?.blur();
    }
  };

  const sectionOffsets = new Map<string, number>();
  {
    let acc = 0;
    for (const s of SECTIONS) {
      sectionOffsets.set(s.key, acc);
      acc += results?.[s.key].length ?? 0;
    }
  }

  return (
    <div className="relative mx-auto max-w-2xl">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40" aria-hidden />
        <input
          ref={inputRef}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search products, brands, categories, needs…"
          aria-label="Admin search"
          className="h-12 w-full rounded-xl border border-border bg-white pl-10 pr-10 text-sm text-charcoal shadow-card focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
        />
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-charcoal/40" aria-hidden />
        )}
      </div>

      {results && (
        <div
          id="admin-search-results"
          role="listbox"
          className="absolute inset-x-0 top-14 z-30 max-h-[28rem] overflow-y-auto rounded-xl border border-border bg-white shadow-popover"
        >
          {flat.length === 0 && (
            <p className="px-4 py-6 text-center text-sm text-charcoal/50">No results for “{q}”.</p>
          )}
          {SECTIONS.map((s) => {
            const items = results[s.key];
            if (items.length === 0) return null;
            const offset = sectionOffsets.get(s.key) ?? 0;
            return (
              <div key={s.key} className="border-b border-border last:border-0">
                <p className="bg-soft-green/60 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-charcoal/50">
                  {s.label}
                </p>
                <ul>
                  {items.map((r, i) => {
                    const myIdx = offset + i;
                    return (
                      <li key={`${s.key}-${r.id}`}>
                        <Link
                          href={r.href}
                          role="option"
                          aria-selected={myIdx === activeIndex}
                          onMouseEnter={() => setActiveIndex(myIdx)}
                          className={`flex items-center justify-between px-4 py-2 text-sm ${
                            myIdx === activeIndex ? "bg-primary-soft" : "hover:bg-soft-green"
                          }`}
                        >
                          <span className="font-medium text-charcoal">{r.name}</span>
                          <span className="font-mono text-xs text-charcoal/40">{r.slug}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
