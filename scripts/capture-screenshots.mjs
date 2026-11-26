/**
 * Captures SPEC-02 visual-verification screenshots into docs/screenshots/spec-02/.
 * Requires the production server running (npm run start) on :3000.
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const OUT = "docs/screenshots/spec-02";
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();

async function shot(name, path, { width = 1440, height = 900, actions } = {}) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
  if (actions) await actions(page);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
  await page.close();
  console.log(`✓ ${name}.png`);
}

await shot("home-desktop-1440", "/", { width: 1440, height: 900 });
await shot("home-tablet-768", "/", { width: 768, height: 1024 });
await shot("home-mobile-390", "/", { width: 390, height: 844 });

// Mega menu open
await shot("mega-menu-desktop", "/", {
  width: 1440,
  actions: async (page) => {
    await page.getByRole("button", { name: /dogs/i }).first().hover();
    await page.waitForTimeout(400);
  },
});

// Mobile drawer open
await shot("mobile-nav-drawer", "/", {
  width: 390,
  height: 844,
  actions: async (page) => {
    await page.getByRole("button", { name: /menu/i }).click();
    await page.waitForTimeout(400);
  },
});

await shot("dogs-index", "/dogs");
await shot("category-training", "/dogs/training");
await shot("category-toys-enrichment", "/dogs/toys-enrichment");

// Footer close-ups
await shot("footer-desktop", "/", {
  width: 1440,
  actions: async (page) => {
    await page.locator("footer").scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
  },
});
await shot("footer-mobile", "/", {
  width: 390,
  height: 844,
  actions: async (page) => {
    await page.locator("footer").scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
  },
});

await browser.close();
console.log("Done.");
