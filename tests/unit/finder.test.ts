import { describe, it, expect } from "vitest";
import { matchProducts, fallbackProducts, type FinderProduct } from "@/lib/finder";

function product(over: Partial<FinderProduct>): FinderProduct {
  return {
    id: over.id ?? "p1",
    slug: over.slug ?? "product",
    name: over.name ?? "Product",
    productType: over.productType ?? "physical",
    categorySlug: over.categorySlug ?? "toys-enrichment",
    brandName: over.brandName ?? null,
    shortDescription: over.shortDescription ?? "A great dog product",
    priceMinor: over.priceMinor ?? null,
    priceCurrency: over.priceCurrency ?? null,
  };
}

const CATALOGUE: FinderProduct[] = [
  product({ id: "kong", slug: "kong-classic", name: "KONG Classic", categorySlug: "toys-enrichment", shortDescription: "Durable puzzle chew toy for heavy chewers", priceMinor: 1999, priceCurrency: "USD" }),
  product({ id: "harness", slug: "ruffwear-front-range", name: "Ruffwear Front Range Harness", categorySlug: "walking-gear", productType: "physical", shortDescription: "No-pull harness for daily walks", priceMinor: 4999, priceCurrency: "USD" }),
  product({ id: "course", slug: "ztc", name: "Zenith Training Course", categorySlug: "training", productType: "digital", shortDescription: "Online dog training program for puppies", priceMinor: 49700, priceCurrency: "USD" }),
  product({ id: "feeder", slug: "outward-hound", name: "Outward Hound Slow Feeder", categorySlug: "feeding", shortDescription: "Slow feeder bowl for fast eaters", priceMinor: 2499, priceCurrency: "USD" }),
];

describe("product finder matching", () => {
  it("recommends a walking product for a large active dog needing walking gear", () => {
    const results = matchProducts(CATALOGUE, {
      size: "large", age: "adult", activity: "high",
      category: "walking-gear", need: "walking", budget: "25_75",
    });
    expect(results.length).toBeGreaterThan(0);
    expect(results[0]!.product.slug).toBe("ruffwear-front-range");
    expect(results[0]!.reasons.length).toBeGreaterThan(0);
  });

  it("matches digital training programs for puppy training need", () => {
    const results = matchProducts(CATALOGUE, {
      size: "small", age: "puppy", activity: "moderate",
      category: null, need: "puppy_training", budget: "over_150",
    });
    const slugs = results.map((r) => r.product.slug);
    expect(slugs).toContain("ztc");
  });

  it("does not surface products outside the selected budget", () => {
    const results = matchProducts(CATALOGUE, {
      size: "medium", age: "adult", activity: "moderate",
      category: null, need: "chewing", budget: "under_25",
    });
    for (const r of results) {
      if (r.product.priceMinor !== null) {
        expect(r.product.priceMinor).toBeLessThan(2500);
      }
    }
  });

  it("falls back to broad recommendations when nothing matches strongly", () => {
    const sparse: FinderProduct[] = [product({ id: "x", slug: "x", name: "X", categorySlug: "grooming", productType: "physical" })];
    const results = fallbackProducts(sparse, {
      size: "xlarge", age: "senior", activity: "low",
      category: null, need: "travel", budget: "unsure",
    });
    expect(results.length).toBeGreaterThan(0);
    expect(results[0]!.product.slug).toBe("x");
  });
});
