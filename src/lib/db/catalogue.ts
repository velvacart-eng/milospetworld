/* eslint-disable @typescript-eslint/no-explicit-any -- PostgREST builders are dynamically typed */
import "server-only";
import type { DbClient } from "./client";
import { pageQuerySchema, toPage, type Page } from "./pagination";
import type { Database } from "@/types/database";
import {
  catalogueFilterSchema,
  parseCatalogueQuery,
  catalogueQueryString,
  type CatalogueFilters,
  type CatalogueFacets,
  type ParsedCatalogueQuery,
} from "@/lib/catalogue-filters";

export {
  catalogueFilterSchema,
  catalogueQueryString,
  parseCatalogueQuery,
};
export type {
  CatalogueFilters,
  CatalogueFacets,
  ParsedCatalogueQuery,
} from "@/lib/catalogue-filters";

// ------------------------------------------------------------------
// Public projection row types (SPEC-04 §5 — views only, never base tables)
// ------------------------------------------------------------------
export type CatalogProduct =
  Database["public"]["Views"]["public_product_catalog"]["Row"];
export type CatalogOffer =
  Database["public"]["Views"]["public_product_offers"]["Row"];
export type ProductVariant =
  Database["public"]["Views"]["public_product_variants"]["Row"];
export type ProductMedia =
  Database["public"]["Views"]["public_product_media"]["Row"];
export type ProductAttribute =
  Database["public"]["Views"]["public_product_attributes"]["Row"];
export type ProductNeed =
  Database["public"]["Views"]["public_product_needs"]["Row"];
export type PublicBrand =
  Database["public"]["Views"]["public_brands"]["Row"];
export type PublicContent =
  Database["public"]["Views"]["public_content"]["Row"];
export type PublicContentCategory =
  Database["public"]["Views"]["public_content_categories"]["Row"];

/** Lowest verified displayable merchant price. `amount` is minor units. */
export interface PriceInfo {
  amount: number;
  currency: string;
  merchant: string | null;
}

// ------------------------------------------------------------------
// Internal data shapes for catalogue filtering/sorting/facets
// ------------------------------------------------------------------

export type OfferLite = {
  product_id: string | null;
  market_id: string | null;
  market_code: string | null;
  price_amount_minor: number | null;
  price_currency: string | null;
  market_currency: string | null;
  merchant_name: string | null;
};

type AttrLite = {
  product_id: string | null;
  attribute_key: string | null;
  attribute_name: string | null;
  unit: string | null;
  value_text: string | null;
  value_number: number | null;
  value_boolean: boolean | null;
  value_enum: string | null;
};

type CategoryLink = {
  product_id: string | null;
  category_id: string | null;
  category_slug: string | null;
};

type NeedLink = {
  product_id: string | null;
  need_slug: string | null;
};

export interface CatalogueData {
  products: CatalogProduct[];
  /** product_id → set of category slugs (any, not just primary) */
  cats: Map<string, Set<string>>;
  /** product_id → set of need slugs */
  needs: Map<string, Set<string>>;
  /** product_id → eligible public offers */
  offers: Map<string, OfferLite[]>;
  /** product_id → verified attributes */
  attrs: Map<string, AttrLite[]>;
  /** category slug → display name */
  categoryNames: Map<string, string>;
  /** need slug → display name */
  needNames: Map<string, string>;
  /** ACTIVE market code → display name (inactive markets never selectable) */
  marketNames: Map<string, string>;
  /** active attribute keys → display metadata (attr_* filter validation) */
  attrDefs: Map<string, { name: string; unit: string | null }>;
}

const PAGE_SIZE = 1000;

async function fetchAll<T>(
  db: DbClient,
  table: string,
  columns: string,
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await db
      .from(table as never)
      .select(columns)
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }
  return out;
}

function groupBy<K, V>(rows: V[], key: (v: V) => K | null): Map<K, V[]> {
  const map = new Map<K, V[]>();
  for (const row of rows) {
    const k = key(row);
    if (k === null || k === undefined) continue;
    const list = map.get(k) ?? [];
    list.push(row);
    map.set(k, list);
  }
  return map;
}

function addToSetMap(map: Map<string, Set<string>>, key: string | null, value: string | null) {
  if (!key || !value) return;
  const set = map.get(key) ?? new Set<string>();
  set.add(value);
  map.set(key, set);
}

/**
 * Loads the full public catalogue dataset once per request. The catalogue is
 * a curated affiliate storefront — published products number in the
 * hundreds, so an in-memory filter/sort/facet pass is correct, deterministic
 * and keeps every query on the public projection views.
 */
async function loadCatalogueData(db: DbClient): Promise<CatalogueData> {
  const [products, catLinks, needLinks, offers, attrs, categories, needs, markets] =
    await Promise.all([
      fetchAll<CatalogProduct>(
        db,
        "public_product_catalog",
        "id,slug,name,pet_type_id,brand_id,product_type,short_description,summary,description,primary_category_id,primary_category_slug,primary_category_name,brand_name,brand_slug,brand_description,last_reviewed_at,created_at,updated_at,editorial_score,editorial_score_at,image_bucket,image_path,image_alt",
      ),
      fetchAll<CategoryLink>(
        db,
        "public_product_categories",
        "product_id,category_id,category_slug",
      ),
      fetchAll<NeedLink>(db, "public_product_needs", "product_id,need_slug"),
      fetchAll<OfferLite>(
        db,
        "public_product_offers",
        "product_id,market_id,market_code,price_amount_minor,price_currency,market_currency,merchant_name",
      ),
      fetchAll<AttrLite>(
        db,
        "public_product_attributes",
        "product_id,attribute_key,attribute_name,unit,value_text,value_number,value_boolean,value_enum",
      ),
      fetchAll<{ slug: string | null; name: string | null }>(
        db,
        "categories",
        "slug,name",
      ),
      fetchAll<{ slug: string | null; name: string | null }>(
        db,
        "customer_needs",
        "slug,name",
      ),
      fetchAll<{ code: string | null; name: string | null; is_active: boolean | null }>(
        db,
        "markets",
        "code,name,is_active",
      ),
    ]);

  const cats = new Map<string, Set<string>>();
  for (const l of catLinks) addToSetMap(cats, l.product_id, l.category_slug);
  const needsMap = new Map<string, Set<string>>();
  for (const l of needLinks) addToSetMap(needsMap, l.product_id, l.need_slug);

  return {
    products,
    cats,
    needs: needsMap,
    offers: groupBy(offers, (o) => o.product_id ?? null) as Map<string, OfferLite[]>,
    attrs: groupBy(attrs, (a) => a.product_id ?? null) as Map<string, AttrLite[]>,
    categoryNames: new Map(
      categories.filter((c) => c.slug && c.name).map((c) => [c.slug!, c.name!]),
    ),
    needNames: new Map(
      needs.filter((n) => n.slug && n.name).map((n) => [n.slug!, n.name!]),
    ),
    marketNames: new Map(
      markets
        .filter((m) => m.code && m.name && m.is_active !== false)
        .map((m) => [m.code!, m.name!]),
    ),
    // attribute_definitions is staff-only; the public attribute-values view
    // is the anon-safe source of which attribute keys actually exist.
    attrDefs: (() => {
      const defs = new Map<string, { name: string; unit: string | null }>();
      for (const a of attrs) {
        if (!a.attribute_key || defs.has(a.attribute_key)) continue;
        defs.set(a.attribute_key, {
          name: a.attribute_name ?? a.attribute_key,
          unit: a.unit,
        });
      }
      return defs;
    })(),
  };
}

// ------------------------------------------------------------------
// Price helpers — only offers already eligible in public_product_offers
// carry non-null displayable prices (SPEC-03 §offer gates, verified 0017).
// ------------------------------------------------------------------

/** Launch market used when no market is selected (SPEC-02 §23 / SPEC-05 §1.1). */
export const LAUNCH_MARKET_CODE = "US";
export const LAUNCH_MARKET_CURRENCY = "USD";

/**
 * Resolves the single displayable price for a product (SPEC-05 §1.1).
 *
 * - An explicit market selects ONLY that market's eligible, displayable
 *   offers; no offer in that market → null. Never falls back across markets.
 * - No market → the configured launch market (US), not the cheapest price
 *   across currencies.
 * - All candidates must be denominated in the market's own currency
 *   (`market_currency` from the public offers view); offers priced in any
 *   other currency are excluded rather than compared across currencies.
 * - Public offers already passed the full eligibility chain, so anything
 *   reaching here is displayable by definition.
 */
export function priceForOffers(
  offers: OfferLite[] | undefined,
  market?: string,
): PriceInfo | null {
  const best = winningOfferForMarket(offers, market);
  if (!best) return null;
  return {
    amount: best.price_amount_minor!,
    currency: best.market_currency!,
    merchant: best.merchant_name ?? null,
  };
}

/**
 * The single eligible offer that wins price display for a market — the
 * cheapest offer denominated in that market's own currency. Callers that
 * need additional fields (merchant, last_verified_at) must read them from
 * this same row so price, merchant and verification date can never diverge
 * (SPEC-05 §1.1 review correction).
 */
export function winningOfferForMarket<T extends OfferLite>(
  offers: T[] | undefined,
  market?: string,
): T | null {
  const resolved = market ?? LAUNCH_MARKET_CODE;
  const priced = (offers ?? []).filter(
    (o) => o.market_code === resolved && o.price_amount_minor !== null,
  );
  if (priced.length === 0) return null;
  // market_currency is joined from markets.currency — identical for every
  // offer of a given market. ANY missing value or disagreement fails closed
  // rather than comparing across currencies (SPEC-05 §1.1).
  const marketCurrencies = priced.map((o) => o.market_currency);
  if (marketCurrencies.some((c) => !c)) return null;
  if (new Set(marketCurrencies).size !== 1) return null;
  const permitted = marketCurrencies[0]!;
  const pool = priced.filter(
    (o) => (o.price_currency ?? o.market_currency) === permitted,
  );
  if (pool.length === 0) return null;
  return pool.reduce((a, b) =>
    (a.price_amount_minor ?? Infinity) <= (b.price_amount_minor ?? Infinity) ? a : b,
  );
}

function attrValue(attr: AttrLite): string | null {
  if (attr.value_text !== null) return attr.value_text;
  if (attr.value_enum !== null) return attr.value_enum;
  if (attr.value_number !== null) return String(attr.value_number);
  if (attr.value_boolean !== null) return String(attr.value_boolean);
  return null;
}

// ------------------------------------------------------------------
// Filtering (SPEC-04 §7). Unknown attributes are never treated as false —
// absence of a verified value simply doesn't match an active attr filter.
// ------------------------------------------------------------------

type SkipKey =
  | "q" | "category" | "brand" | "type" | "need"
  | "market" | "price" | "attrs";

/** Exported for tests: single-product filter evaluation (SPEC-05 §1.1). */
export function productMatches(
  p: CatalogProduct,
  filters: CatalogueFilters,
  attrs: Record<string, string[]>,
  data: CatalogueData,
  skip: ReadonlySet<SkipKey> = new Set(),
): boolean {
  if (!skip.has("q") && filters.q) {
    const q = filters.q.toLowerCase();
    const hay = [p.name, p.short_description, p.summary, p.brand_name]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (!hay.includes(q)) return false;
  }
  if (!skip.has("category") && filters.category) {
    if (!data.cats.get(p.id ?? "")?.has(filters.category)) return false;
  }
  if (!skip.has("brand") && filters.brand) {
    if (p.brand_slug !== filters.brand) return false;
  }
  if (!skip.has("type") && filters.type) {
    if (p.product_type !== filters.type) return false;
  }
  if (!skip.has("need") && filters.need) {
    if (!data.needs.get(p.id ?? "")?.has(filters.need)) return false;
  }
  if (!skip.has("market") && filters.market) {
    const os = data.offers.get(p.id ?? "") ?? [];
    if (!os.some((o) => o.market_code === filters.market)) return false;
  }
  if (!skip.has("price") && (filters.price_min !== undefined || filters.price_max !== undefined)) {
    const price = priceForOffers(data.offers.get(p.id ?? ""), filters.market);
    if (!price) return false;
    const dollars = price.amount / 100;
    if (filters.price_min !== undefined && dollars < filters.price_min) return false;
    if (filters.price_max !== undefined && dollars > filters.price_max) return false;
  }
  if (!skip.has("attrs")) {
    for (const [key, allowed] of Object.entries(attrs)) {
      const wanted = new Set(allowed.map((v) => v.toLowerCase()));
      const list = data.attrs.get(p.id ?? "") ?? [];
      const ok = list.some((a) => {
        if (a.attribute_key !== key) return false;
        const v = attrValue(a);
        return v !== null && wanted.has(v.toLowerCase());
      });
      if (!ok) return false;
    }
  }
  return true;
}

// ------------------------------------------------------------------
// Sorting (SPEC-04 §8) — deterministic, stable tiebreak on name+id.
// ------------------------------------------------------------------

function compareName(a: CatalogProduct, b: CatalogProduct) {
  return (a.name ?? "").localeCompare(b.name ?? "") || (a.id ?? "").localeCompare(b.id ?? "");
}

function compareReviewed(a: CatalogProduct, b: CatalogProduct) {
  const at = a.last_reviewed_at ?? "";
  const bt = b.last_reviewed_at ?? "";
  // nulls last: empty string sorts before real dates in desc order otherwise
  if (at === "" && bt !== "") return 1;
  if (bt === "" && at !== "") return -1;
  return bt.localeCompare(at) || compareName(a, b);
}

function relevanceScore(p: CatalogProduct, q: string): number {
  const needle = q.toLowerCase();
  if ((p.name ?? "").toLowerCase().includes(needle)) return 0;
  if ((p.short_description ?? "").toLowerCase().includes(needle)) return 1;
  if ((p.summary ?? "").toLowerCase().includes(needle)) return 2;
  if ((p.brand_name ?? "").toLowerCase().includes(needle)) return 3;
  return 4;
}

/** Exported for tests: deterministic catalogue sort (SPEC-05 §1.1). */
export function sortProducts(
  rows: CatalogProduct[],
  sort: CatalogueFilters["sort"],
  q: string | undefined,
  data: CatalogueData,
  market?: string,
): CatalogProduct[] {
  const out = [...rows];
  // Price sorts resolve within the selected market's currency only
  // (SPEC-05 §1.1) — missing prices always sort last.
  const priceOf = (p: CatalogProduct) =>
    priceForOffers(data.offers.get(p.id ?? ""), market)?.amount ?? null;
  switch (sort) {
    case "name-asc":
      return out.sort(compareName);
    case "name-desc":
      return out.sort((a, b) => compareName(b, a));
    case "price-asc":
      return out.sort((a, b) => {
        const pa = priceOf(a);
        const pb = priceOf(b);
        if (pa === null && pb === null) return compareName(a, b);
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pa - pb || compareName(a, b);
      });
    case "price-desc":
      return out.sort((a, b) => {
        const pa = priceOf(a);
        const pb = priceOf(b);
        if (pa === null && pb === null) return compareName(a, b);
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pb - pa || compareName(a, b);
      });
    case "relevance":
      if (q) {
        return out.sort(
          (a, b) => relevanceScore(a, q) - relevanceScore(b, q) || compareReviewed(a, b),
        );
      }
      return out.sort(compareReviewed);
    case "reviewed":
    default:
      return out.sort(compareReviewed);
  }
}

// ------------------------------------------------------------------
// Facets (SPEC-04 §7) — counts respect the other active filters.
// ------------------------------------------------------------------

const MAX_ATTR_KEYS = 8;
const MAX_ATTR_VALUES = 12;

function computeFacets(
  data: CatalogueData,
  filters: CatalogueFilters,
  attrs: Record<string, string[]>,
): CatalogueFacets {
  const baseFor = (skip: SkipKey) =>
    data.products.filter((p) => productMatches(p, filters, attrs, data, new Set([skip])));

  // Categories
  const catCounts = new Map<string, number>();
  for (const p of baseFor("category")) {
    for (const slug of data.cats.get(p.id ?? "") ?? []) {
      catCounts.set(slug, (catCounts.get(slug) ?? 0) + 1);
    }
  }
  const categories = [...catCounts.entries()]
    .map(([slug, count]) => ({
      slug,
      name: data.categoryNames.get(slug) ?? slug,
      count,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  // Brands (slug carried on the catalogue row)
  const brandCounts = new Map<string, { name: string; count: number }>();
  for (const p of baseFor("brand")) {
    if (!p.brand_slug) continue;
    const cur = brandCounts.get(p.brand_slug) ?? { name: p.brand_name ?? p.brand_slug, count: 0 };
    cur.count += 1;
    brandCounts.set(p.brand_slug, cur);
  }
  const brands = [...brandCounts.entries()]
    .map(([slug, v]) => ({ slug, name: v.name, product_count: v.count }))
    .sort((a, b) => b.product_count - a.product_count || a.name.localeCompare(b.name));

  // Needs
  const needCounts = new Map<string, number>();
  for (const p of baseFor("need")) {
    for (const slug of data.needs.get(p.id ?? "") ?? []) {
      needCounts.set(slug, (needCounts.get(slug) ?? 0) + 1);
    }
  }
  const needs = [...needCounts.entries()]
    .map(([slug, count]) => ({
      slug,
      name: data.needNames.get(slug) ?? slug,
      count,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  // Markets — count each product once per market it has an offer in
  const marketCounts = new Map<string, number>();
  for (const p of baseFor("market")) {
    const codes = new Set(
      (data.offers.get(p.id ?? "") ?? [])
        .map((o) => o.market_code)
        .filter((c): c is string => Boolean(c)),
    );
    for (const code of codes) {
      // Inactive markets are never selectable (SPEC-04 §17).
      if (data.marketNames.has(code)) {
        marketCounts.set(code, (marketCounts.get(code) ?? 0) + 1);
      }
    }
  }
  const markets = [...marketCounts.entries()]
    .map(([code, count]) => ({
      code,
      name: data.marketNames.get(code) ?? code,
      count,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  // Verified attributes → selectable values
  const attrGroups = new Map<
    string,
    { name: string; unit: string | null; values: Map<string, number> }
  >();
  for (const p of baseFor("attrs")) {
    const seen = new Set<string>();
    for (const a of data.attrs.get(p.id ?? "") ?? []) {
      if (!a.attribute_key) continue;
      const v = attrValue(a);
      if (v === null) continue;
      const dedupeKey = `${a.attribute_key}${v.toLowerCase()}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      const group =
        attrGroups.get(a.attribute_key) ??
        { name: a.attribute_name ?? a.attribute_key, unit: a.unit, values: new Map() };
      group.values.set(v, (group.values.get(v) ?? 0) + 1);
      attrGroups.set(a.attribute_key, group);
    }
  }
  const attributes = [...attrGroups.entries()]
    .slice(0, MAX_ATTR_KEYS)
    .map(([key, g]) => ({
      key,
      name: g.name,
      unit: g.unit,
      values: [...g.values.entries()]
        .map(([value, count]) => ({
          value,
          label: g.unit ? `${value} ${g.unit}` : value,
          count,
        }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
        .slice(0, MAX_ATTR_VALUES),
    }))
    .filter((a) => a.values.length > 0);

  // Verified price bounds across the price-unfiltered set (dollars)
  let min: number | null = null;
  let max: number | null = null;
  for (const p of baseFor("price")) {
    const price = priceForOffers(data.offers.get(p.id ?? ""), filters.market);
    if (!price) continue;
    const dollars = price.amount / 100;
    if (min === null || dollars < min) min = dollars;
    if (max === null || dollars > max) max = dollars;
  }

  return { categories, brands, needs, markets, attributes, price: { min, max } };
}

// ------------------------------------------------------------------
// Catalogue listing (SPEC-04 §6)
// ------------------------------------------------------------------

export interface CatalogueResult {
  page: Page<CatalogProduct>;
  /** product_id → display price for rows on the current page */
  prices: Record<string, PriceInfo>;
  facets: CatalogueFacets;
}

export async function listCatalogueProducts(
  db: DbClient,
  parsed: ParsedCatalogueQuery,
): Promise<CatalogueResult> {
  const { filters } = parsed;
  const data = await loadCatalogueData(db);
  // Validate attr_* params against attribute keys that actually exist in
  // public verified data — unknown keys are dropped, never treated as false.
  const attrs = Object.fromEntries(
    Object.entries(parsed.attrs).filter(([k]) => data.attrDefs.has(k)),
  );

  const matched = data.products.filter((p) =>
    productMatches(p, filters, attrs, data),
  );
  const sorted = sortProducts(matched, filters.sort, filters.q, data, filters.market);

  const from = (filters.page - 1) * filters.per_page;
  const items = sorted.slice(from, from + filters.per_page);
  const page = toPage(items, matched.length, {
    page: filters.page,
    perPage: filters.per_page,
  });

  const prices: Record<string, PriceInfo> = {};
  for (const p of items) {
    const price = priceForOffers(data.offers.get(p.id ?? ""), filters.market);
    if (p.id && price) prices[p.id] = price;
  }

  return { page, prices, facets: computeFacets(data, filters, attrs) };
}

/** Exposed for tests: the set of attribute keys valid for attr_* filters. */
export async function listPublicAttributeKeys(db: DbClient): Promise<string[]> {
  const data = await loadCatalogueData(db);
  return [...data.attrDefs.keys()].sort();
}

// ------------------------------------------------------------------
// Product detail + related content (SPEC-04 §13)
// ------------------------------------------------------------------

export async function getCatalogueProduct(
  db: DbClient,
  slug: string,
): Promise<CatalogProduct | null> {
  const { data, error } = await db
    .from("public_product_catalog")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return (data as CatalogProduct | null) ?? null;
}

export async function listProductVariants(db: DbClient, productId: string) {
  const { data, error } = await db
    .from("public_product_variants")
    .select("*")
    .eq("product_id", productId)
    .order("sort_order");
  if (error) throw error;
  return (data ?? []) as ProductVariant[];
}

export async function listProductMedia(db: DbClient, productId: string) {
  const { data, error } = await db
    .from("public_product_media")
    .select("*")
    .eq("product_id", productId)
    .order("sort_order");
  if (error) throw error;
  return (data ?? []) as ProductMedia[];
}

export async function listProductAttributes(db: DbClient, productId: string) {
  const { data, error } = await db
    .from("public_product_attributes")
    .select("*")
    .eq("product_id", productId)
    .order("attribute_name");
  if (error) throw error;
  return (data ?? []) as ProductAttribute[];
}

export type ProductFeature =
  Database["public"]["Views"]["public_product_features"]["Row"];

export async function listProductFeatures(db: DbClient, productId: string) {
  const { data, error } = await db
    .from("public_product_features")
    .select("*")
    .eq("product_id", productId)
    .order("feature_key");
  if (error) throw error;
  return (data ?? []) as ProductFeature[];
}

export type VerifiedPrice =
  Database["public"]["Views"]["public_product_verified_prices"]["Row"];

export async function getVerifiedPrice(
  db: DbClient,
  productId: string,
): Promise<VerifiedPrice | null> {
  const { data, error } = await db
    .from("public_product_verified_prices")
    .select("*")
    .eq("product_id", productId)
    .maybeSingle();
  if (error) throw error;
  return (data as VerifiedPrice | null) ?? null;
}

export async function listProductNeeds(db: DbClient, productId: string) {
  const { data, error } = await db
    .from("public_product_needs")
    .select("*")
    .eq("product_id", productId);
  if (error) throw error;
  return (data ?? []) as ProductNeed[];
}

export type ProductLinkedContent =
  Database["public"]["Views"]["public_product_content"]["Row"];

export async function listProductContent(
  db: DbClient,
  productId: string,
): Promise<ProductLinkedContent[]> {
  const { data, error } = await db
    .from("public_product_content")
    .select("*")
    .eq("product_id", productId);
  if (error) throw error;
  return (data ?? []) as ProductLinkedContent[];
}

/** Related products: same primary category first, then same brand. */
export async function listRelatedProducts(
  db: DbClient,
  product: CatalogProduct,
  limit = 4,
): Promise<CatalogProduct[]> {
  const { data, error } = await db
    .from("public_product_catalog")
    .select(
      "id,slug,name,product_type,short_description,primary_category_id,primary_category_name,brand_id,brand_name,last_reviewed_at,editorial_score,image_bucket,image_path,image_alt",
    )
    .neq("id", product.id ?? "")
    .order("last_reviewed_at", { ascending: false, nullsFirst: false })
    .order("name")
    .limit(24);
  if (error) throw error;
  const rows = (data ?? []) as CatalogProduct[];
  const scored = rows.map((r) => ({
    r,
    s:
      (r.primary_category_id && r.primary_category_id === product.primary_category_id ? 2 : 0) +
      (r.brand_id && r.brand_id === product.brand_id ? 1 : 0),
  }));
  return scored
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || compareReviewed(a.r, b.r))
    .slice(0, limit)
    .map((x) => x.r);
}

// ------------------------------------------------------------------
// Category-scoped listing (SPEC-04 §10) — DB-side pagination.
// ------------------------------------------------------------------

export interface ScopedCatalogueResult {
  items: CatalogProduct[];
  prices: Record<string, PriceInfo>;
  page: Page<CatalogProduct>;
}

const LIST_COLUMNS =
  "id,slug,name,product_type,short_description,summary,primary_category_id,primary_category_slug,primary_category_name,brand_name,brand_slug,last_reviewed_at,created_at,editorial_score,image_bucket,image_path,image_alt";

function orderFor(sort: string) {
  switch (sort) {
    case "name-asc":
      return [
        { column: "name", ascending: true },
        { column: "id", ascending: true },
      ];
    case "name-desc":
      return [
        { column: "name", ascending: false },
        { column: "id", ascending: true },
      ];
    case "price-asc":
    case "price-desc":
    case "relevance":
    default:
      return [
        { column: "last_reviewed_at", ascending: false, nullsFirst: false },
        { column: "name", ascending: true },
      ];
  }
}

/** Escape user input for PostgREST `or` ilike filters. */
function ilikeTerm(q: string): string | null {
  const cleaned = q.replace(/[%(),"\\]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned.length >= 2 ? cleaned : null;
}

async function fetchPricesFor(
  db: DbClient,
  productIds: string[],
  market?: string,
): Promise<Record<string, PriceInfo>> {
  if (productIds.length === 0) return {};
  const { data, error } = await db
    .from("public_product_offers")
    .select(
      "product_id,market_code,price_amount_minor,price_currency,market_currency,merchant_name",
    )
    .in("product_id", productIds)
    .not("price_amount_minor", "is", null);
  if (error) throw error;
  const offersByProduct = groupBy(
    (data ?? []) as OfferLite[],
    (o) => o.product_id ?? null,
  ) as Map<string, OfferLite[]>;
  const out: Record<string, PriceInfo> = {};
  for (const id of productIds) {
    const price = priceForOffers(offersByProduct.get(id), market);
    if (price) out[id] = price;
  }
  return out;
}

async function listScopedProducts(
  db: DbClient,
  productIds: string[],
  opts: { q?: string; sort?: string; page?: number; perPage?: number; market?: string },
): Promise<ScopedCatalogueResult> {
  const page = Math.max(1, opts.page ?? 1);
  const perPage = Math.min(60, Math.max(1, opts.perPage ?? 12));
  const empty: Page<CatalogProduct> = {
    items: [],
    page,
    perPage,
    total: 0,
    hasMore: false,
  };
  if (productIds.length === 0) return { items: [], prices: {}, page: empty };

  let query = db
    .from("public_product_catalog")
    .select(LIST_COLUMNS, { count: "exact" })
    .in("id", productIds);

  const term = opts.q ? ilikeTerm(opts.q) : null;
  if (term) {
    const pat = `%${term}%`;
    query = query.or(
      `name.ilike.${pat},short_description.ilike.${pat},brand_name.ilike.${pat}`,
    );
  }

  for (const o of orderFor(opts.sort ?? "reviewed")) {
    query = query.order(o.column, {
      ascending: o.ascending,
      nullsFirst: o.nullsFirst ?? false,
    } as never);
  }

  const from = (page - 1) * perPage;
  const { data, error, count } = await query.range(from, from + perPage - 1);
  if (error) throw error;
  const items = (data ?? []) as CatalogProduct[];
  const result = toPage(items, count ?? items.length, { page, perPage });
  const prices = await fetchPricesFor(
    db,
    items.map((i) => i.id ?? "").filter(Boolean),
    opts.market,
  );
  return { items, prices, page: result };
}

/** Products in a category (any link, not just primary). */
export async function listCategoryProducts(
  db: DbClient,
  categorySlug: string,
  opts: { q?: string; sort?: string; page?: number; perPage?: number; market?: string } = {},
): Promise<ScopedCatalogueResult> {
  const { data: cat } = await db
    .from("categories")
    .select("id")
    .eq("slug", categorySlug)
    .eq("is_active", true)
    .maybeSingle();
  if (!cat) return { items: [], prices: {}, page: { items: [], page: 1, perPage: opts.perPage ?? 12, total: 0, hasMore: false } };

  const { data: links, error } = await db
    .from("public_product_categories")
    .select("product_id")
    .eq("category_id", cat.id);
  if (error) throw error;
  const ids = [...new Set((links ?? []).map((l) => l.product_id).filter(Boolean))] as string[];
  return listScopedProducts(db, ids, opts);
}

export interface CategoryBrand {
  slug: string;
  name: string;
  product_count: number;
}

/** Brands with published products in a category (for category pages). */
export async function listCategoryBrands(
  db: DbClient,
  categorySlug: string,
  limit = 8,
): Promise<CategoryBrand[]> {
  const { data: cat } = await db
    .from("categories")
    .select("id")
    .eq("slug", categorySlug)
    .eq("is_active", true)
    .maybeSingle();
  if (!cat) return [];
  const { data: links, error } = await db
    .from("public_product_categories")
    .select("product_id")
    .eq("category_id", cat.id);
  if (error) throw error;
  const ids = [...new Set((links ?? []).map((l) => l.product_id).filter(Boolean))] as string[];
  if (ids.length === 0) return [];

  const { data: rows, error: qErr } = await db
    .from("public_product_catalog")
    .select("brand_id,brand_slug,brand_name")
    .in("id", ids)
    .not("brand_slug", "is", null);
  if (qErr) throw qErr;

  const counts = new Map<string, { name: string; count: number }>();
  for (const r of rows ?? []) {
    if (!r.brand_slug) continue;
    const cur = counts.get(r.brand_slug) ?? { name: r.brand_name ?? r.brand_slug, count: 0 };
    cur.count += 1;
    counts.set(r.brand_slug, cur);
  }
  return [...counts.entries()]
    .map(([slug, v]) => ({ slug, name: v.name, product_count: v.count }))
    .sort((a, b) => b.product_count - a.product_count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** Products matched to a customer need. */
export async function listNeedProducts(
  db: DbClient,
  needSlug: string,
  opts: { limit?: number; market?: string } = {},
): Promise<{ items: CatalogProduct[]; prices: Record<string, PriceInfo> }> {
  const { data: need } = await db
    .from("customer_needs")
    .select("id")
    .eq("slug", needSlug)
    .eq("is_active", true)
    .maybeSingle();
  if (!need) return { items: [], prices: {} };

  const { data: links, error } = await db
    .from("public_product_needs")
    .select("product_id")
    .eq("need_slug", needSlug);
  if (error) throw error;
  const ids = [...new Set((links ?? []).map((l) => l.product_id).filter(Boolean))] as string[];
  if (ids.length === 0) return { items: [], prices: {} };

  const limit = Math.min(48, Math.max(1, opts.limit ?? 12));
  const { data: rows, error: qErr } = await db
    .from("public_product_catalog")
    .select(LIST_COLUMNS)
    .in("id", ids)
    .order("last_reviewed_at", { ascending: false, nullsFirst: false })
    .order("name")
    .limit(limit);
  if (qErr) throw qErr;
  const items = (rows ?? []) as CatalogProduct[];
  const prices = await fetchPricesFor(
    db,
    items.map((i) => i.id ?? "").filter(Boolean),
    opts.market,
  );
  return { items, prices };
}

/** Recently reviewed published products (dogs hub, SPEC-04 §11). */
export async function listRecentlyReviewed(
  db: DbClient,
  limit = 8,
  market?: string,
): Promise<{ items: CatalogProduct[]; prices: Record<string, PriceInfo> }> {
  const { data, error } = await db
    .from("public_product_catalog")
    .select(LIST_COLUMNS)
    .order("last_reviewed_at", { ascending: false, nullsFirst: false })
    .order("name")
    .limit(Math.min(48, Math.max(1, limit)));
  if (error) throw error;
  const items = (data ?? []) as CatalogProduct[];
  const prices = await fetchPricesFor(
    db,
    items.map((i) => i.id ?? "").filter(Boolean),
    market,
  );
  return { items, prices };
}

// ------------------------------------------------------------------
// Brands (SPEC-04 §14)
// ------------------------------------------------------------------

export async function listBrands(
  db: DbClient,
  opts: { q?: string; page?: number; perPage?: number } = {},
): Promise<Page<PublicBrand>> {
  const q = pageQuerySchemaSafe(opts);
  let query = db
    .from("public_brands")
    .select("*", { count: "exact" })
    .order("name");
  const term = opts.q ? ilikeTerm(opts.q) : null;
  if (term) query = query.ilike("name", `%${term}%`);
  const from = (q.page - 1) * q.perPage;
  const { data, error, count } = await query.range(from, from + q.perPage - 1);
  if (error) throw error;
  return toPage((data ?? []) as PublicBrand[], count ?? 0, q);
}

export async function getBrandBySlug(
  db: DbClient,
  slug: string,
): Promise<PublicBrand | null> {
  const { data, error } = await db
    .from("public_brands")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return (data as PublicBrand | null) ?? null;
}

/** Published products for a brand (by slug). */
export async function listBrandProducts(
  db: DbClient,
  brandSlug: string,
  opts: { page?: number; perPage?: number; market?: string } = {},
): Promise<ScopedCatalogueResult> {
  const page = Math.max(1, opts.page ?? 1);
  const perPage = Math.min(60, Math.max(1, opts.perPage ?? 12));
  const { data: brand } = await db
    .from("public_brands")
    .select("id")
    .eq("slug", brandSlug)
    .maybeSingle();
  if (!brand?.id) {
    return {
      items: [],
      prices: {},
      page: { items: [], page, perPage, total: 0, hasMore: false },
    };
  }
  const { data: rows, error, count } = await db
    .from("public_product_catalog")
    .select(LIST_COLUMNS, { count: "exact" })
    .eq("brand_id", brand.id)
    .order("last_reviewed_at", { ascending: false, nullsFirst: false })
    .order("name")
    .range((page - 1) * perPage, page * perPage - 1);
  if (error) throw error;
  const items = (rows ?? []) as CatalogProduct[];
  const prices = await fetchPricesFor(
    db,
    items.map((i) => i.id ?? "").filter(Boolean),
    opts.market,
  );
  return {
    items,
    prices,
    page: toPage(items, count ?? items.length, { page, perPage }),
  };
}

// ------------------------------------------------------------------
// Editorial content links (SPEC-04 §10/§12) — published only via views.
// ------------------------------------------------------------------

/** Route for a published content item, or null when no public route exists. */
export function contentHref(
  kind: string | null,
  slug: string | null,
): string | null {
  if (!slug) return null;
  switch (kind) {
    case "journal_article":
      return `/journal/${slug}`;
    case "buying_guide":
    case "educational_guide":
    case "customer_need_guide":
      return `/guides/${slug}`;
    default:
      return null;
  }
}

export interface LinkedContent {
  id: string;
  kind: string | null;
  slug: string | null;
  title: string | null;
  excerpt: string | null;
  href: string | null;
}

function toLinkedContent(row: {
  id?: string | null;
  content_item_id?: string | null;
  kind?: string | null;
  slug?: string | null;
  title?: string | null;
  excerpt?: string | null;
}): LinkedContent | null {
  const href = contentHref(row.kind ?? null, row.slug ?? null);
  if (!href) return null;
  return {
    id: row.id ?? row.content_item_id ?? "",
    kind: row.kind ?? null,
    slug: row.slug ?? null,
    title: row.title ?? null,
    excerpt: row.excerpt ?? null,
    href,
  };
}

/** Published content linked to a category. */
export async function listContentForCategory(
  db: DbClient,
  categorySlug: string,
  limit = 6,
): Promise<LinkedContent[]> {
  const { data, error } = await db
    .from("public_content_categories")
    .select("content_item_id,kind,slug,title,excerpt")
    .eq("category_slug", categorySlug)
    .limit(Math.min(24, Math.max(1, limit)));
  if (error) throw error;
  return (data ?? [])
    .map(toLinkedContent)
    .filter((c): c is LinkedContent => c !== null);
}

/** Published content linked to a product. */
export async function listContentForProduct(
  db: DbClient,
  productId: string,
): Promise<LinkedContent[]> {
  const { data, error } = await db
    .from("public_product_content")
    .select("content_item_id,kind,slug,title,excerpt")
    .eq("product_id", productId);
  if (error) throw error;
  return (data ?? [])
    .map(toLinkedContent)
    .filter((c): c is LinkedContent => c !== null);
}

export interface NeedCategory {
  slug: string;
  name: string;
  description: string | null;
}

/** Active categories mapped to a customer need (category_customer_needs). */
export async function listCategoriesForNeed(
  db: DbClient,
  needSlug: string,
  limit = 6,
): Promise<NeedCategory[]> {
  const { data: need } = await db
    .from("customer_needs")
    .select("id")
    .eq("slug", needSlug)
    .eq("is_active", true)
    .maybeSingle();
  if (!need) return [];
  const { data: links, error } = await db
    .from("category_customer_needs")
    .select("category_id, categories(slug,name,description)")
    .eq("customer_need_id", need.id);
  if (error) throw error;
  const out: NeedCategory[] = [];
  const seen = new Set<string>();
  for (const l of (links ?? []) as any[]) {
    const c = l.categories;
    if (!c?.slug || seen.has(c.slug)) continue;
    seen.add(c.slug);
    out.push({ slug: c.slug, name: c.name, description: c.description });
    if (out.length >= limit) break;
  }
  return out;
}

/** Published content linked to any category mapped to a need. */
export async function listContentForNeed(
  db: DbClient,
  needSlug: string,
  limit = 6,
): Promise<LinkedContent[]> {
  const cats = await listCategoriesForNeed(db, needSlug, 12);
  if (cats.length === 0) return [];
  const slugs = cats.map((c) => c.slug);
  const { data, error } = await db
    .from("public_content_categories")
    .select("content_item_id,kind,slug,title,excerpt")
    .in("category_slug", slugs)
    .limit(Math.min(48, limit * 3));
  if (error) throw error;
  const seen = new Set<string>();
  const out: LinkedContent[] = [];
  for (const row of data ?? []) {
    const c = toLinkedContent(row);
    if (!c || seen.has(c.id)) continue;
    seen.add(c.id);
    out.push(c);
    if (out.length >= limit) break;
  }
  return out;
}

/** Fetch a single published content item by slug, optionally by kind. */
export async function getContentBySlug(
  db: DbClient,
  slug: string,
  kind?: string | string[],
): Promise<PublicContent | null> {
  let query = db.from("public_content").select("*").eq("slug", slug);
  if (Array.isArray(kind)) query = query.in("kind", kind);
  else if (kind) query = query.eq("kind", kind);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return (data as PublicContent | null) ?? null;
}

// ------------------------------------------------------------------
// Unified discovery search (SPEC-04 §15) — SECURITY INVOKER RPC over
// FTS + pg_trgm; publication/safety gates enforced by the views.
// ------------------------------------------------------------------

export interface SearchHit {
  kind: string;
  title: string;
  description: string | null;
  href: string;
  rank: number;
}

export async function searchDiscovery(
  db: DbClient,
  query: string,
  limit = 8,
): Promise<SearchHit[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const { data, error } = await db.rpc("search_discovery", {
    p_query: q.slice(0, 200),
    p_limit: Math.min(20, Math.max(1, limit)),
  } as never);
  if (error) throw error;
  return ((data ?? []) as { kind: string; title: string; description: string | null; href: string; rank_score: number }[]).map(
    (r) => ({
      kind: r.kind,
      title: r.title,
      description: r.description,
      href: r.href,
      rank: r.rank_score,
    }),
  );
}

// ------------------------------------------------------------------
// Needs + taxonomy helpers for discovery pages
// ------------------------------------------------------------------

export interface NeedWithCount {
  slug: string;
  name: string;
  description: string | null;
  product_count: number;
}

/** Active dog customer needs with published-product counts. */
export async function listNeedsWithCounts(db: DbClient): Promise<NeedWithCount[]> {
  const { data: petType } = await db
    .from("pet_types")
    .select("id")
    .eq("key", "dog")
    .eq("is_active", true)
    .maybeSingle();
  if (!petType) return [];

  const { data: needs, error } = await db
    .from("customer_needs")
    .select("id,slug,name,description,sort_order")
    .eq("pet_type_id", petType.id)
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw error;
  if (!needs || needs.length === 0) return [];

  const { data: links, error: lErr } = await db
    .from("public_product_needs")
    .select("need_id,product_id");
  if (lErr) throw lErr;
  const counts = new Map<string, number>();
  for (const l of links ?? []) {
    if (l.need_id) counts.set(l.need_id, (counts.get(l.need_id) ?? 0) + 1);
  }
  // public_product_needs rows are already publication-gated, but a product
  // may link the same need once — count distinct products per need.
  const distinct = new Map<string, Set<string>>();
  for (const l of links ?? []) {
    if (!l.need_id || !l.product_id) continue;
    const set = distinct.get(l.need_id) ?? new Set<string>();
    set.add(l.product_id);
    distinct.set(l.need_id, set);
  }
  for (const [k, v] of distinct) counts.set(k, v.size);

  return needs.map((n) => ({
    slug: n.slug,
    name: n.name,
    description: n.description,
    product_count: counts.get(n.id) ?? 0,
  }));
}

export async function getNeedBySlug(
  db: DbClient,
  slug: string,
): Promise<{ id: string; slug: string; name: string; description: string | null } | null> {
  const { data, error } = await db
    .from("customer_needs")
    .select("id,slug,name,description")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  return (data as never) ?? null;
}

export async function listActiveMarkets(db: DbClient) {
  const { data, error } = await db
    .from("markets")
    .select("id,code,name,currency,is_active")
    .eq("is_active", true)
    .order("name");
  if (error) throw error;
  return data ?? [];
}

function pageQuerySchemaSafe(opts: { page?: number; perPage?: number }) {
  return pageQuerySchema.parse({ page: opts.page ?? 1, perPage: opts.perPage ?? 24 });
}
