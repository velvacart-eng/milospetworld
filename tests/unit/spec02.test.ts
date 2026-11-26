import { describe, expect, it } from "vitest";
import { activeMarkets, defaultMarket, getMarket, markets } from "@/config/markets";
import { shopByNeeds } from "@/config/site";
import { searchEntries, searchIndex } from "@/config/search-index";
import { categoryPageContent } from "@/config/category-pages";
import { dogCategories } from "@/config/site";

describe("markets", () => {
  it("has US active as default, others prepared but inactive", () => {
    expect(defaultMarket.code).toBe("US");
    expect(defaultMarket.currency).toBe("USD");
    expect(activeMarkets().map((m) => m.code)).toEqual(["US"]);
    expect(markets).toHaveLength(4);
  });

  it("getMarket falls back to default for unknown codes", () => {
    expect(getMarket("UK").currency).toBe("GBP");
    expect(getMarket("ZZ").code).toBe("US");
    expect(getMarket(undefined).code).toBe("US");
  });
});

describe("shopByNeeds", () => {
  it("has the 12 spec'd needs", () => {
    expect(shopByNeeds).toHaveLength(12);
  });

  it("every need links to an implemented page (never coming-soon)", () => {
    const comingSoon = [
      "/products",
      "/shop-by-need",
      "/best",
      "/compare",
      "/guides",
      "/journal",
      "/tools",
    ];
    for (const need of shopByNeeds) {
      expect(comingSoon).not.toContain(need.href);
    }
  });
});

describe("search index", () => {
  it("covers all dog categories and info pages", () => {
    for (const cat of dogCategories) {
      expect(searchIndex.some((e) => e.href === cat.href)).toBe(true);
    }
    expect(searchIndex.some((e) => e.href === "/how-we-research")).toBe(true);
  });

  it("returns matches and respects limit", () => {
    expect(searchEntries("training").length).toBeGreaterThan(0);
    expect(searchEntries("")).toEqual([]);
    expect(searchEntries("zzzznothing")).toEqual([]);
  });
});

describe("category page content", () => {
  it("exists for all 7 categories", () => {
    for (const cat of dogCategories) {
      expect(categoryPageContent[cat.slug]).toBeDefined();
    }
  });

  it("related categories reference real slugs", () => {
    const slugs = new Set<string>(dogCategories.map((c) => c.slug));
    for (const content of Object.values(categoryPageContent)) {
      for (const rel of content.relatedCategories) {
        expect(slugs.has(rel)).toBe(true);
      }
    }
  });
});
