import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { ProductCard, toCardData } from "@/components/products/product-card";
import type { CatalogProduct, PriceInfo } from "@/lib/db/catalogue";

/**
 * Isolated populated-catalogue rendering tests — fixture data only, no DB.
 * Verifies product cards render real fields and never fabricate
 * prices/scores/images that aren't provided.
 */

const baseProduct: CatalogProduct = {
  id: "p1",
  slug: "test-product",
  name: "Test Dog Toy",
  product_type: "physical",
  short_description: "A durable fetch toy for medium dogs.",
  summary: "Summary text.",
  brand_name: "TestBrand",
  primary_category_name: "Toys & Enrichment",
  editorial_score: 8.5,
  last_reviewed_at: "2026-11-20T00:00:00Z",
  image_bucket: null,
  image_path: null,
  image_alt: null,
} as unknown as CatalogProduct;

describe("populated catalogue card rendering (isolated fixtures)", () => {
  it("renders name, brand, category, score and verified price", () => {
    const price: PriceInfo = { amount: 2499, currency: "USD", merchant: "TestMerchant" } as PriceInfo;
    const html = renderToStaticMarkup(
      createElement(ProductCard, { product: toCardData(baseProduct, price, null) }),
    );
    expect(html).toContain("Test Dog Toy");
    expect(html).toContain("TestBrand");
    expect(html).toContain("Toys &amp; Enrichment");
    expect(html).toContain("8.5/10 editorial score");
    expect(html).toContain("$24.99");
    expect(html).toContain("TestMerchant");
  });

  it("shows product-specific artwork without an overlay when given a legacy cover", () => {
    const product = { ...baseProduct, slug: "kong-classic-dog-toy" };
    const html = renderToStaticMarkup(
      createElement(ProductCard, {
        product: toCardData(product, null, "/graphics/editorial/covers/legacy.svg"),
      }),
    );
    expect(html).toContain("kong-classic-dog-toy.webp");
    expect(html).not.toContain("Editorial illustration");
    expect(html).not.toContain("legacy.svg");
  });

  it("never fabricates price or score when data is absent", () => {
    const bare = { ...baseProduct, editorial_score: null, brand_name: null, primary_category_name: null } as CatalogProduct;
    const html = renderToStaticMarkup(
      createElement(ProductCard, { product: toCardData(bare, null, null) }),
    );
    expect(html).not.toContain("editorial score");
    expect(html).not.toContain("$");
    expect(html).toContain("Test Dog Toy");
  });

  it("renders approved image URL when provided", () => {
    const html = renderToStaticMarkup(
      createElement(ProductCard, {
        product: toCardData({ ...baseProduct, slug: "kong-classic-dog-toy" }, null, "https://example.com/toy.jpg"),
      }),
    );
    expect(html).toContain("toy.jpg");
    expect(html).not.toContain("Editorial illustration");
  });
});
