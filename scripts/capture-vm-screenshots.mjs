// Captures visual-MVP screenshots (desktop + mobile) against a running
// server. Usage: node scripts/capture-vm-screenshots.mjs [baseUrl]
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv[2] ?? "http://localhost:3100";
const out = join(root, "docs", "screenshots", "visual-mvp");
mkdirSync(out, { recursive: true });

const shots = [
  { name: "homepage-desktop", path: "/", vp: { width: 1440, height: 900 } },
  { name: "homepage-mobile", path: "/", vp: { width: 390, height: 844 } },
  { name: "dogs-desktop", path: "/dogs", vp: { width: 1440, height: 900 } },
  { name: "category-training-desktop", path: "/dogs/training", vp: { width: 1440, height: 900 } },
  { name: "category-grooming-mobile", path: "/dogs/grooming", vp: { width: 390, height: 844 } },
  { name: "meet-milo-desktop", path: "/meet-milo", vp: { width: 1440, height: 900 } },
  { name: "homepage-credits", path: "/", vp: { width: 1440, height: 900 }, full: true },
];

const browser = await chromium.launch();
for (const s of shots) {
  const page = await browser.newPage({ viewport: s.vp });
  await page.goto(base + s.path, { waitUntil: "networkidle" });
  // Let images settle.
  await page.waitForTimeout(800);
  const file = join(out, `${s.name}.png`);
  if (s.name === "homepage-credits") {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: file, fullPage: s.full ?? false });
  console.log(`saved ${s.name}.png`);
  await page.close();
}
await browser.close();
