import { describe, expect, it } from "vitest";
import {
  catalogueFilterSchema,
  catalogueQueryString,
  parseCatalogueQuery,
} from "@/lib/catalogue-filters";

describe("catalogueFilterSchema", () => {
  it("applies defaults for empty input", () => {
    const f = catalogueFilterSchema.parse({});
    expect(f.sort).toBe("reviewed");
    expect(f.page).toBe(1);
    expect(f.per_page).toBe(24);
  });

  it("accepts valid filters", () => {
    const f = catalogueFilterSchema.parse({
      q: "harness",
      category: "walking-travel",
      brand: "ruffwear",
      type: "physical",
      need: "travel-with-my-dog",
      market: "US",
      price_min: "10.50",
      price_max: "200",
      sort: "price-asc",
      page: "2",
      per_page: "48",
    });
    expect(f.price_min).toBe(10.5);
    expect(f.price_max).toBe(200);
    expect(f.page).toBe(2);
    expect(f.per_page).toBe(48);
  });

  it("rejects malformed values", () => {
    expect(catalogueFilterSchema.safeParse({ sort: "bogus" }).success).toBe(false);
    expect(catalogueFilterSchema.safeParse({ type: "weird" }).success).toBe(false);
    expect(catalogueFilterSchema.safeParse({ market: "usa" }).success).toBe(false);
    expect(catalogueFilterSchema.safeParse({ category: "Bad Slug!" }).success).toBe(false);
    expect(catalogueFilterSchema.safeParse({ price_min: "-5" }).success).toBe(false);
  });

  it("bounds pagination parameters", () => {
    expect(catalogueFilterSchema.safeParse({ per_page: "999" }).success).toBe(false);
    expect(catalogueFilterSchema.safeParse({ page: "0" }).success).toBe(false);
    expect(catalogueFilterSchema.safeParse({ page: "99999999" }).success).toBe(false);
    expect(catalogueFilterSchema.safeParse({ page: "abc" }).success).toBe(false);
    expect(catalogueFilterSchema.parse({ page: "3", per_page: "60" })).toMatchObject({
      page: 3,
      per_page: 60,
    });
  });
});

describe("parseCatalogueQuery", () => {
  it("parses known keys and ignores unknown params", () => {
    const { filters, attrs } = parseCatalogueQuery({
      category: "feeding",
      sort: "name-asc",
      evil: "<script>",
      page: "3",
    });
    expect(filters.category).toBe("feeding");
    expect(filters.sort).toBe("name-asc");
    expect(filters.page).toBe(3);
    expect(attrs).toEqual({});
  });

  it("collects attr_* params as any-of value lists", () => {
    const { attrs } = parseCatalogueQuery({
      attr_dog_size: "small,medium",
      attr_material: "nylon",
      "attr_bad key!": "x",
    });
    expect(attrs.dog_size).toEqual(["small", "medium"]);
    expect(attrs.material).toEqual(["nylon"]);
    expect(attrs["bad key!"]).toBeUndefined();
  });

  it("falls back to defaults on invalid input", () => {
    const { filters } = parseCatalogueQuery({ sort: "hack", page: "-2" });
    expect(filters.sort).toBe("reviewed");
    expect(filters.page).toBe(1);
  });

  it("takes the first value of repeated params", () => {
    const { filters } = parseCatalogueQuery({ category: ["feeding", "grooming"] });
    expect(filters.category).toBe("feeding");
  });
});

describe("catalogueQueryString", () => {
  const base = catalogueFilterSchema.parse({});

  it("returns empty string for defaults", () => {
    expect(catalogueQueryString(base)).toBe("");
  });

  it("serializes active filters and preserves attr params", () => {
    const qs = catalogueQueryString(
      catalogueFilterSchema.parse({
        q: "toy",
        category: "toys-enrichment",
        sort: "price-asc",
        price_max: 50,
      }),
      { dog_size: ["small", "medium"] },
    );
    expect(qs).toContain("q=toy");
    expect(qs).toContain("category=toys-enrichment");
    expect(qs).toContain("sort=price-asc");
    expect(qs).toContain("price_max=50");
    expect(qs).toContain("attr_dog_size=small%2Cmedium");
  });

  it("round-trips through parseCatalogueQuery", () => {
    const filters = catalogueFilterSchema.parse({
      brand: "acme",
      need: "monitor-my-dog",
      market: "US",
      type: "digital",
    });
    const attrs = { size: ["large"] };
    const qs = catalogueQueryString(filters, attrs);
    const params = Object.fromEntries(new URLSearchParams(qs.slice(1)));
    const parsed = parseCatalogueQuery(params);
    expect(parsed.filters.brand).toBe("acme");
    expect(parsed.filters.need).toBe("monitor-my-dog");
    expect(parsed.filters.market).toBe("US");
    expect(parsed.filters.type).toBe("digital");
    expect(parsed.attrs.size).toEqual(["large"]);
  });

  it("omits default sort and per_page", () => {
    const qs = catalogueQueryString(
      catalogueFilterSchema.parse({ sort: "reviewed", per_page: 24, q: "x" }),
    );
    expect(qs).not.toContain("sort=");
    expect(qs).not.toContain("per_page=");
    expect(qs).toContain("q=x");
  });
});
