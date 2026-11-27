import { z } from "zod";

/**
 * Client-safe catalogue query contract (SPEC-04 §6–8). URL params are the
 * single source of truth; everything here is validated and serializable.
 * price_min/price_max in the URL are major units (dollars).
 */
const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,120}$/);
// Attribute keys may contain underscores (e.g. weight_capacity_kg).
const attrKey = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,120}$/);
const pageQueryShape = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  per_page: z.coerce.number().int().min(1).max(60).default(24),
};

/**
 * price_min/price_max are major units (dollars) in the public URL contract —
 * the plain GET filter form submits them verbatim. Internally they are
 * compared against offer prices converted from minor units.
 */
export const catalogueFilterSchema = z.object({
  q: z.string().trim().max(200).optional(),
  category: slug.optional(),
  brand: slug.optional(),
  type: z.enum(["physical", "digital"]).optional(),
  need: slug.optional(),
  market: z.string().regex(/^[A-Z]{2}$/).optional(),
  price_min: z.coerce.number().min(0).max(1_000_000).optional(),
  price_max: z.coerce.number().min(0).max(1_000_000).optional(),
  sort: z
    .enum(["relevance", "reviewed", "name-asc", "name-desc", "price-asc", "price-desc"])
    .default("reviewed"),
  ...pageQueryShape,
});
export type CatalogueFilters = z.infer<typeof catalogueFilterSchema>;

/**
 * Filter facet options for the catalogue UI (SPEC-04 §7). Client-safe —
 * computed server-side from public projections only. Facets with no
 * useful data are returned empty so the UI can hide them.
 */
export interface CatalogueFacets {
  categories: { slug: string; name: string; count: number }[];
  brands: { slug: string; name: string; product_count: number }[];
  needs: { slug: string; name: string; count: number }[];
  markets: { code: string; name: string; count: number }[];
  attributes: {
    key: string;
    name: string;
    unit: string | null;
    values: { value: string; label: string; count: number }[];
  }[];
  /** Bounds of verified displayable prices across the result set (dollars). */
  price: { min: number | null; max: number | null };
}

export interface ParsedCatalogueQuery {
  filters: CatalogueFilters;
  /** attribute_key → allowed values (any-of) from `attr_<key>` params */
  attrs: Record<string, string[]>;
}

const KNOWN_KEYS = new Set([
  "q", "category", "brand", "type", "need", "market",
  "price_min", "price_max", "sort", "page", "per_page",
]);

export function parseCatalogueQuery(
  searchParams: Record<string, string | string[] | undefined>,
): ParsedCatalogueQuery {
  const raw: Record<string, string> = {};
  const attrs: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(searchParams)) {
    if (v === undefined) continue;
    const val = Array.isArray(v) ? v[0] : v;
    if (val === undefined) continue;
    if (k.startsWith("attr_")) {
      const key = k.slice(5);
      if (attrKey.safeParse(key).success && val) {
        attrs[key] = val.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 12);
      }
    } else if (KNOWN_KEYS.has(k)) {
      raw[k] = val;
    }
  }
  const parsed = catalogueFilterSchema.safeParse(raw);
  return {
    filters: parsed.success ? parsed.data : catalogueFilterSchema.parse({}),
    attrs: Object.fromEntries(Object.entries(attrs).filter(([, v]) => v.length > 0)),
  };
}

/** Serialize filters back to a query string (preserves attr_* params). */
export function catalogueQueryString(
  filters: CatalogueFilters,
  attrs: Record<string, string[]> = {},
  overrides: Record<string, string | number | undefined> = {},
): string {
  const merged: Record<string, string | number | undefined> = {
    q: filters.q || undefined,
    category: filters.category,
    brand: filters.brand,
    type: filters.type,
    need: filters.need,
    market: filters.market,
    price_min: filters.price_min,
    price_max: filters.price_max,
    sort: filters.sort === "reviewed" ? undefined : filters.sort,
    page: undefined,
    per_page: filters.per_page === 24 ? undefined : filters.per_page,
    ...overrides,
  };
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (v !== undefined && v !== "") params.set(k, String(v));
  }
  for (const [k, vals] of Object.entries(attrs)) {
    if (vals.length) params.set(`attr_${k}`, vals.join(","));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}
