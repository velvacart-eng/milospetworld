"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { BreedCard } from "./breed-card";
import type { BreedProfile } from "@/config/breeds";

type SizeFilter = "all" | BreedProfile["size"];
type EnergyFilter = "all" | "low" | "high";

const SIZES: { value: SizeFilter; label: string }[] = [
  { value: "all", label: "All sizes" },
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
  { value: "giant", label: "Giant" },
];

const ENERGY: { value: EnergyFilter; label: string }[] = [
  { value: "all", label: "All energy levels" },
  { value: "low", label: "Lower energy (1–3)" },
  { value: "high", label: "High energy (4–5)" },
];

export function BreedBrowser({ breeds }: { breeds: BreedProfile[] }) {
  const [query, setQuery] = useState("");
  const [size, setSize] = useState<SizeFilter>("all");
  const [energy, setEnergy] = useState<EnergyFilter>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return breeds.filter((b) => {
      if (size !== "all" && b.size !== size) return false;
      if (energy === "low" && b.energy > 3) return false;
      if (energy === "high" && b.energy < 4) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.group.toLowerCase().includes(q) ||
        b.overview.toLowerCase().includes(q)
      );
    });
  }, [breeds, query, size, energy]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search breeds — try 'retriever', 'small', 'herding'…"
            aria-label="Search dog breeds"
            className="w-full rounded-full border border-border bg-white py-2.5 pl-9 pr-4 text-sm shadow-sm focus:border-primary focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={size}
            onChange={(e) => setSize(e.target.value as SizeFilter)}
            aria-label="Filter by size"
            className="rounded-full border border-border bg-white px-4 py-2.5 text-sm font-semibold text-charcoal shadow-sm focus:border-primary focus:outline-none"
          >
            {SIZES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <select
            value={energy}
            onChange={(e) => setEnergy(e.target.value as EnergyFilter)}
            aria-label="Filter by energy level"
            className="rounded-full border border-border bg-white px-4 py-2.5 text-sm font-semibold text-charcoal shadow-sm focus:border-primary focus:outline-none"
          >
            {ENERGY.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "breed" : "breeds"}
        {query || size !== "all" || energy !== "all" ? " matching your filters" : ""}
      </p>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-[var(--radius-card)] border border-border bg-white p-10 text-center">
          <p className="font-semibold text-charcoal">No breeds match those filters.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing the search or choosing a different size or energy level.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((b) => (
            <BreedCard key={b.slug} breed={b} />
          ))}
        </div>
      )}
    </div>
  );
}
