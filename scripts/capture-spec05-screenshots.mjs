/**
 * Captures SPEC-05 screenshots into docs/screenshots/spec-05/.
 * Requires the production server (npm run start) on :3000 with the shot05-*
 * fixtures inserted (node scripts/spec05-fixtures.mjs insert).
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const OUT = "docs/screenshots/spec-05";
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();

async function shot(name, path, { width = 1440, height = 900, fullPage = false, scroll } = {}) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
  if (scroll !== undefined) {
    await page.evaluate((y) => window.scrollTo(0, y), scroll);
    await page.waitForTimeout(300);
  }
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage });
  await page.close();
  console.log(`ok ${name}.png`);
}

// Product detail — assessment summary card visible in the sidebar column
await shot("product-detail-assessment", "/products/shot05-trail-harness", { width: 1440, height: 900 });
await shot("product-detail-assessment-mobile", "/products/shot05-trail-harness", { width: 390, height: 844 });

// Full assessment page
await shot("assessment-page", "/products/shot05-trail-harness/assessment", { width: 1440, height: 900 });
await shot("assessment-page-full", "/products/shot05-trail-harness/assessment", { width: 1440, height: 900, fullPage: true });
await shot("assessment-page-mobile", "/products/shot05-trail-harness/assessment", { width: 390, height: 844 });
await shot("assessment-page-scores", "/products/shot05-trail-harness/assessment", {
  width: 1440, height: 900, scroll: 1400,
});

await browser.close();
console.log("done");
