/**
 * Captures SPEC-04 §28 screenshots into docs/screenshots/spec-04/.
 * Requires the production server running (npm run start) on :3000 with the
 * shot-* fixtures inserted (node scripts/spec04-fixtures.mjs insert).
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const OUT = "docs/screenshots/spec-04";
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();

async function shot(name, path, { width = 1440, height = 900, actions } = {}) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
  if (actions) await actions(page);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
  await page.close();
  console.log(`ok ${name}.png`);
}

// Product discovery — populated catalogue
await shot("products-desktop", "/products", { width: 1440, height: 900 });
await shot("products-desktop-full", "/products", { width: 1440, height: 900, actions: async (p) => { await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2)); await p.waitForTimeout(300); } });
await shot("products-mobile", "/products", { width: 390, height: 844 });

// Filters applied (URL state) — desktop sidebar + result count
await shot("products-filters", "/products?category=feeding&sort=price-asc", { width: 1440, height: 900 });
await shot("products-attr-filter", "/products?attr_dog_size=small", { width: 1440, height: 900 });

// Category page with products
await shot("category-training", "/dogs/training", { width: 1440, height: 900 });

// Product detail
await shot("product-detail", "/products/shot-trail-harness", { width: 1440, height: 900 });
await shot("product-detail-mobile", "/products/shot-trail-harness", { width: 390, height: 844 });

// Search results — open dialog and type
await shot("search-results", "/", {
  width: 1440,
  height: 900,
  actions: async (page) => {
    await page.getByRole("button", { name: /search/i }).first().click();
    await page.getByRole("searchbox").fill("trailmark");
    await page.waitForTimeout(1200);
  },
});

// Mobile filter drawer open
await shot("products-mobile-filters", "/products", {
  width: 390,
  height: 844,
  actions: async (page) => {
    await page.getByRole("button", { name: /filter/i }).first().click();
    await page.waitForTimeout(500);
  },
});

// Empty catalogue state — impossible filter combination
await shot("products-empty", "/products?price_min=900000&price_max=999999", { width: 1440, height: 900 });

// Shop by need
await shot("shop-by-need", "/shop-by-need", { width: 1440, height: 900 });
await shot("need-page", "/shop-by-need/improve-leash-manners", { width: 1440, height: 900 });

// Brands
await shot("brands", "/brands", { width: 1440, height: 900 });
await shot("brand-page", "/brands/shot-brand", { width: 1440, height: 900 });

await browser.close();
console.log("done");
