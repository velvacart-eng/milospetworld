// Screenshots populated launch-fixture pages (local only).
// Requires: fixture-populated.mjs publish + prod server on :3000.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const OUT = "docs/screenshots/launch-fixture";
mkdirSync(OUT, { recursive: true });
const PAGES = [
  ["home", "/"],
  ["products", "/products"],
  ["product-detail", "/products/kong-classic-dog-toy"],
  ["guides-index", "/guides"],
  ["guide-detail", "/guides/essential-puppy-supplies-new-dog-owners"],
];
const browser = await chromium.launch();
for (const [name, vp] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  for (const [slug, path] of PAGES) {
    await page.goto(`http://localhost:3000${path}`, { waitUntil: "networkidle" });
    await page.screenshot({ path: `${OUT}/${slug}-${name}.png`, fullPage: true });
    console.log(`${slug}-${name}.png`);
  }
  await ctx.close();
}
await browser.close();
