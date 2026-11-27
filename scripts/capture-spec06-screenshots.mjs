// Captures SPEC-06 admin screenshots into docs/screenshots/spec-06/.
// Requires `npm run start` on :3000 and fixtures inserted
// (node scripts/spec06-fixtures.mjs insert).
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const OUT = "docs/screenshots/spec-06";
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const EMAIL = "shot06-admin@fixtures.milospetworld.dev";
const PASSWORD = "Shot06!fixture-pass";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();

async function loginContext(viewport) {
  const ctx = await browser.newContext({ viewport });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
  await p.fill('input[name="email"]', EMAIL);
  await p.fill('input[name="password"]', PASSWORD);
  await p.click('button[type="submit"]');
  await p.waitForURL(/\/admin(\?.*)?$/, { timeout: 30000 });
  await p.close();
  return ctx;
}

const desktop = await loginContext({ width: 1440, height: 900 });
const mobile = await loginContext({ width: 390, height: 844 });

async function shot(name, path, ctx = desktop, fullPage = false) {
  const p = await ctx.newPage();
  await p.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
  await p.screenshot({ path: `${OUT}/${name}.png`, fullPage });
  await p.close();
  console.log(`ok ${name}.png`);
}

const pages = [
  ["dashboard", "/admin"],
  ["products", "/admin/products"],
  ["product-new", "/admin/products/new"],
  ["categories", "/admin/categories"],
  ["brands", "/admin/brands"],
  ["needs", "/admin/needs"],
  ["markets", "/admin/markets"],
  ["research", "/admin/research"],
  ["safety", "/admin/safety"],
  ["editorial", "/admin/editorial"],
  ["affiliates", "/admin/affiliates"],
  ["media", "/admin/media"],
  ["analytics", "/admin/analytics"],
  ["users", "/admin/users"],
  ["settings", "/admin/settings"],
  ["audit", "/admin/audit"],
  ["system", "/admin/system"],
];

for (const [name, path] of pages) {
  await shot(`admin-${name}`, path);
}

// product editor — resolve the first product link from the list page
{
  const p = await desktop.newPage();
  await p.goto(`${BASE}/admin/products`, { waitUntil: "networkidle" });
  const href = await p.locator('a[href^="/admin/products/"]:not([href$="/new"])').first().getAttribute("href");
  await p.close();
  if (href) {
    await shot("admin-product-editor", href);
    await shot("admin-product-editor-activity", `${href}?tab=activity`);
    await shot("admin-product-editor-mobile", href, mobile);
  }
}

await shot("admin-dashboard-mobile", "/admin", mobile);
await shot("admin-products-mobile", "/admin/products", mobile);

await browser.close();
console.log("done");
