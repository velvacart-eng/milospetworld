import { describe, expect, it } from "vitest";
import {
  priceForOffers,
  winningOfferForMarket,
  productMatches,
  sortProducts,
  LAUNCH_MARKET_CODE,
  type CatalogueData,
  type CatalogProduct,
  type OfferLite,
} from "@/lib/db/catalogue";
import { catalogueFilterSchema } from "@/lib/catalogue-filters";

// SPEC-05 §1.1 — cross-market price fallback regression suite.

function offer(over: Partial<OfferLite>): OfferLite {
  return {
    product_id: "p1",
    market_id: "m",
    market_code: "US",
    price_amount_minor: 2999,
    price_currency: "USD",
    market_currency: "USD",
    merchant_name: "Merchant",
    ...over,
  };
}

const US_OFFER = offer({});
const GB_OFFER = offer({
  market_code: "GB",
  price_amount_minor: 1999,
  price_currency: "GBP",
  market_currency: "GBP",
});

describe("priceForOffers — single-market, single-currency resolution", () => {
  it("uses the launch market (US/USD) when no market is selected", () => {
    const price = priceForOffers([US_OFFER, GB_OFFER]);
    expect(price).toMatchObject({ amount: 2999, currency: "USD" });
  });

  it("never falls back to another market when the selected market has no price", () => {
    // US price exists, GB selected → null (was: silently showed US price)
    expect(priceForOffers([US_OFFER], "GB")).toBeNull();
    // GB price exists, US selected → null
    expect(priceForOffers([GB_OFFER], "US")).toBeNull();
    expect(priceForOffers([GB_OFFER], "GB")).toMatchObject({
      amount: 1999,
      currency: "GBP",
    });
  });

  it("does not compare prices across currencies within resolution", () => {
    // An offer denominated in EUR on the US market is excluded, not compared.
    const eurOnUs = offer({ price_currency: "EUR", market_currency: "USD" });
    expect(priceForOffers([eurOnUs], "US")).toBeNull();
    // Mixed: USD offer wins pool; EUR offer never participates.
    const price = priceForOffers([US_OFFER, eurOnUs], "US");
    expect(price).toMatchObject({ amount: 2999, currency: "USD" });
  });

  it("returns null for unknown markets and products with no priced offers", () => {
    expect(priceForOffers([US_OFFER], "DE")).toBeNull();
    expect(priceForOffers([], "US")).toBeNull();
    expect(priceForOffers(undefined, "US")).toBeNull();
    expect(priceForOffers([offer({ price_amount_minor: null })], "US")).toBeNull();
  });

  it("fails closed when the market currency is ambiguous", () => {
    const a = offer({ market_currency: "USD" });
    const b = offer({ market_currency: "EUR", price_currency: "EUR" });
    expect(priceForOffers([a, b], "US")).toBeNull();
  });

  it("fails closed when ANY offer has a missing market_currency, even alongside valid ones", () => {
    const valid = offer({ market_currency: "USD", price_currency: "USD" });
    const missing = offer({ market_currency: null, price_currency: "USD" });
    const missingEffective = offer({
      market_currency: null,
      price_currency: null,
    });
    expect(priceForOffers([valid, missing], "US")).toBeNull();
    expect(priceForOffers([valid, missingEffective], "US")).toBeNull();
    expect(priceForOffers([missing], "US")).toBeNull();
    // Sanity: a fully consistent set still resolves.
    expect(priceForOffers([valid], "US")).toMatchObject({ currency: "USD" });
  });

  it("price, merchant and verification date come from the same winning offer", () => {
    type OfferRow = OfferLite & { last_verified_at: string };
    const expensive: OfferRow = {
      ...offer({ price_amount_minor: 4999, merchant_name: "Expensive Merchant" }),
      last_verified_at: "2026-01-01T00:00:00Z",
    };
    const winner: OfferRow = {
      ...offer({ price_amount_minor: 2999, merchant_name: "Winning Merchant" }),
      last_verified_at: "2026-02-02T00:00:00Z",
    };
    const foreign: OfferRow = {
      ...offer({
        market_code: "GB",
        price_amount_minor: 100,
        price_currency: "GBP",
        market_currency: "GBP",
        merchant_name: "Foreign Merchant",
      }),
      last_verified_at: "2026-03-03T00:00:00Z",
    };
    const rows = [expensive, winner, foreign];
    const won = winningOfferForMarket(rows, undefined);
    expect(won).toBe(winner);
    // The page derives all three display fields from `won` — verify the
    // values it would render are mutually consistent.
    expect(won?.price_amount_minor).toBe(2999);
    expect(won?.merchant_name).toBe("Winning Merchant");
    expect(won?.last_verified_at).toBe("2026-02-02T00:00:00Z");
    expect(won?.market_currency).toBe("USD");
    // priceForOffers is a projection of the same winner.
    expect(priceForOffers(rows, undefined)).toMatchObject({
      amount: 2999,
      currency: "USD",
      merchant: "Winning Merchant",
    });
  });

  it("picks the lowest price within the resolved market only", () => {
    const cheap = offer({ price_amount_minor: 1499 });
    const price = priceForOffers([US_OFFER, cheap, GB_OFFER], "US");
    expect(price?.amount).toBe(1499);
  });
});

// --- filter/sort integration within one market ---

function product(id: string, name: string): CatalogProduct {
  return { id, slug: id, name } as CatalogProduct;
}

function dataWith(offers: OfferLite[]): CatalogueData {
  return {
    products: [],
    cats: new Map(),
    needs: new Map(),
    offers: new Map([["p1", offers]]),
    attrs: new Map(),
    categoryNames: new Map(),
    needNames: new Map(),
    marketNames: new Map([["US", "United States"], ["GB", "United Kingdom"]]),
    attrDefs: new Map(),
  };
}

describe("market-scoped price filtering and sorting", () => {
  it("price range filter resolves within the selected market", () => {
    const p = product("p1", "Widget");
    const data = dataWith([US_OFFER, GB_OFFER]);
    const filters = catalogueFilterSchema.parse({
      market: "GB",
      price_min: 15,
      price_max: 25,
    });
    // GB price 19.99 GBP sits inside the range only for the GB market.
    expect(productMatches(p, filters, {}, data)).toBe(true);
    const usFilters = catalogueFilterSchema.parse({
      market: "US",
      price_min: 15,
      price_max: 25,
    });
    // US price is 29.99 USD — outside the same numeric range.
    expect(productMatches(p, usFilters, {}, data)).toBe(false);
  });

  it("price sort uses the selected market and keeps missing prices last", () => {
    const a = product("a", "Alpha"); // US 29.99
    const b = product("b", "Beta"); // no US price, GB only
    const c = product("c", "Gamma"); // US 9.99
    const data: CatalogueData = {
      ...dataWith([US_OFFER]),
      offers: new Map<string, OfferLite[]>([
        ["a", [US_OFFER]],
        ["b", [GB_OFFER]],
        ["c", [offer({ product_id: "c", price_amount_minor: 999 })]],
      ]),
    };
    const asc = sortProducts([a, b, c], "price-asc", undefined, data, "US");
    expect(asc.map((p) => p.id)).toEqual(["c", "a", "b"]);
    const desc = sortProducts([a, b, c], "price-desc", undefined, data, "US");
    expect(desc.map((p) => p.id)).toEqual(["a", "c", "b"]);
    // With GB selected, only the GBP-priced product has a price.
    const gb = sortProducts([a, b, c], "price-asc", undefined, data, "GB");
    expect(gb.map((p) => p.id)).toEqual(["b", "a", "c"]);
  });

  it("launch market constant is the configured US market", () => {
    expect(LAUNCH_MARKET_CODE).toBe("US");
  });
});
