"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import type { CatalogueFacets, CatalogueFilters } from "@/lib/catalogue-filters";
import { catalogueQueryString } from "@/lib/catalogue-filters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

/**
 * Catalogue filter controls (SPEC-04 §6–7). URL is the single source of
 * truth — the form submits GET to /products so results are shareable.
 * Rendered twice responsively: sidebar on lg+, drawer on smaller screens.
 */
export function CatalogueFilters({
  facets,
  filters,
  attrs,
  resultCount,
}: {
  facets: CatalogueFacets;
  filters: CatalogueFilters;
  attrs: Record<string, string[]>;
  resultCount: number;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const hasActiveFilters = Boolean(
    filters.q || filters.category || filters.brand || filters.type ||
    filters.need || filters.market || filters.price_min || filters.price_max ||
    Object.keys(attrs).length,
  );

  const clearAll = () => router.push("/products");

  const fields = (
    <div className="space-y-6">
      <div>
        <label htmlFor="f-q" className="mb-1.5 block text-sm font-semibold text-charcoal">
          Search
        </label>
        <Input
          id="f-q"
          name="q"
          type="search"
          defaultValue={filters.q ?? ""}
          placeholder="e.g. harness, puzzle toy…"
        />
      </div>

      {facets.categories.length > 0 && (
        <div>
          <label htmlFor="f-category" className="mb-1.5 block text-sm font-semibold text-charcoal">
            Category
          </label>
          <Select id="f-category" name="category" defaultValue={filters.category ?? ""}>
            <option value="">All categories</option>
            {facets.categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </Select>
        </div>
      )}

      {facets.brands.length > 0 && (
        <div>
          <label htmlFor="f-brand" className="mb-1.5 block text-sm font-semibold text-charcoal">
            Brand
          </label>
          <Select id="f-brand" name="brand" defaultValue={filters.brand ?? ""}>
            <option value="">All brands</option>
            {facets.brands.map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.name}{b.product_count > 0 ? ` (${b.product_count})` : ""}
              </option>
            ))}
          </Select>
        </div>
      )}

      <div>
        <label htmlFor="f-type" className="mb-1.5 block text-sm font-semibold text-charcoal">
          Product type
        </label>
        <Select id="f-type" name="type" defaultValue={filters.type ?? ""}>
          <option value="">All types</option>
          <option value="physical">Physical</option>
          <option value="digital">Digital</option>
        </Select>
      </div>

      {facets.needs.length > 0 && (
        <div>
          <label htmlFor="f-need" className="mb-1.5 block text-sm font-semibold text-charcoal">
            Customer need
          </label>
          <Select id="f-need" name="need" defaultValue={filters.need ?? ""}>
            <option value="">Any need</option>
            {facets.needs.map((n) => (
              <option key={n.slug} value={n.slug}>{n.name}</option>
            ))}
          </Select>
        </div>
      )}

      {facets.markets.length > 0 && (
        <div>
          <label htmlFor="f-market" className="mb-1.5 block text-sm font-semibold text-charcoal">
            Market
          </label>
          <Select id="f-market" name="market" defaultValue={filters.market ?? ""}>
            <option value="">All markets</option>
            {facets.markets.map((m) => (
              <option key={m.code} value={m.code}>{m.name}</option>
            ))}
          </Select>
        </div>
      )}

      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-charcoal">
          Price range <span className="font-normal text-muted-foreground">(verified prices only)</span>
        </legend>
        <div className="flex items-center gap-2">
          <Input
            name="price_min"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            defaultValue={filters.price_min ?? ""}
            placeholder="Min $"
            aria-label="Minimum price"
          />
          <span className="text-muted-foreground">–</span>
          <Input
            name="price_max"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            defaultValue={filters.price_max ?? ""}
            placeholder="Max $"
            aria-label="Maximum price"
          />
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Only products with a verified displayable price are matched.
        </p>
      </fieldset>

      {facets.attributes.map((attr) => (
        <fieldset key={attr.key}>
          <legend className="mb-1.5 text-sm font-semibold text-charcoal">{attr.name}</legend>
          <div className="flex flex-wrap gap-1.5">
            {attr.values.map((v) => {
              const active = (attrs[attr.key] ?? []).includes(v.value);
              return (
                <label
                  key={v.value}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-white text-charcoal hover:border-primary/40"
                  }`}
                >
                  <input
                    type="checkbox"
                    name={`attr_${attr.key}`}
                    value={v.value}
                    defaultChecked={active}
                    className="sr-only"
                  />
                  {v.label}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="flex gap-2 pt-2">
        <Button type="submit" className="flex-1">Apply filters</Button>
        {hasActiveFilters && (
          <Button type="button" variant="outline" onClick={clearAll}>
            Clear
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{resultCount} products match</p>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block" aria-label="Product filters">
        <div className="sticky top-24 rounded-[var(--radius-card)] border border-border bg-white p-5">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-charcoal">
            <SlidersHorizontal className="size-4" aria-hidden /> Filters
          </h2>
          <form method="get" action="/products">
            {/* preserve sort across filter submits */}
            {filters.sort !== "reviewed" && (
              <input type="hidden" name="sort" value={filters.sort} />
            )}
            {fields}
          </form>
        </div>
      </aside>

      {/* Mobile filter button + drawer */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] border border-border bg-white px-4 text-sm font-semibold text-charcoal"
          aria-haspopup="dialog"
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          Filters{hasActiveFilters ? " •" : ""}
        </button>
        {open && (
          <div
            className="fixed inset-0 z-[70] flex items-end justify-center bg-charcoal/50 sm:items-center"
            role="presentation"
            onClick={() => setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Product filters"
              className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-[var(--radius-card)] bg-white p-5 sm:rounded-[var(--radius-card)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-charcoal">Filters</h2>
                <button
                  type="button"
                  aria-label="Close filters"
                  onClick={() => setOpen(false)}
                  className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-soft-green"
                >
                  <X className="size-5" />
                </button>
              </div>
              <form method="get" action="/products" onSubmit={() => setOpen(false)}>
                {filters.sort !== "reviewed" && (
                  <input type="hidden" name="sort" value={filters.sort} />
                )}
                {fields}
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/** Sort control — client-side so it can merge with existing params. */
export function SortSelect({
  filters,
  attrs,
}: {
  filters: CatalogueFilters;
  attrs: Record<string, string[]>;
}) {
  const router = useRouter();
  const options: { value: string; label: string }[] = [
    { value: "reviewed", label: "Recently reviewed" },
    { value: "relevance", label: "Relevance" },
    { value: "name-asc", label: "Name A–Z" },
    { value: "name-desc", label: "Name Z–A" },
    { value: "price-asc", label: "Price: low to high" },
    { value: "price-desc", label: "Price: high to low" },
  ];
  // Relevance only makes sense with a query; price sorts need verified prices.
  const visible = options.filter(
    (o) => o.value !== "relevance" || Boolean(filters.q),
  );
  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      Sort
      <Select
        aria-label="Sort products"
        value={filters.sort}
        onChange={(e) => {
          const qs = catalogueQueryString(filters, attrs, {
            sort: e.target.value === "reviewed" ? undefined : e.target.value,
          });
          router.push(`/products${qs}`);
        }}
        className="w-44"
      >
        {visible.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </Select>
    </label>
  );
}
