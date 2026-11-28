// Generates docs/PRODUCT_IMAGE_SOURCING.md — authorized-image research per
// physical product. Run: node scripts/build-image-sourcing.mjs
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const evidence = JSON.parse(readFileSync(join(root, "docs/evidence-by-product.json"), "utf8"));

const { data: products } = await sb
  .from("products")
  .select("slug,name,brand_id")
  .eq("product_type", "physical")
  .eq("lifecycle_status", "active")
  .order("name");
const { data: brands } = await sb.from("brands").select("id,name").order("name");
const brandById = Object.fromEntries((brands ?? []).map((b) => [b.id, b.name]));

const L = [];
L.push("# Product Image Sourcing Report — SPEC 07D §C");
L.push("");
L.push(`Generated: ${new Date().toISOString()}`);
L.push("");
L.push("## Policy");
L.push("");
L.push("- Manufacturer product photography is **copyrighted** — we do NOT scrape or republish retailer/manufacturer images without permission.");
L.push("- Approved paths per product: (1) manufacturer press/DAM media kit with written permission, (2) licensed stock photo of the actual product, (3) original editorial illustration/photo we shoot or commission.");
L.push("- Every approved image records: source, license/permission, dimensions, attribution, approval status — see `docs/free-image-manifest.json` convention.");
L.push("- Current state: all 25 physical products display generated SVG editorial covers (`brand-assets/editorial/covers/*.svg`), which are original artwork and carry no third-party copyright issue.");
L.push("");
L.push("## Per-product sourcing targets");
L.push("");
L.push("| # | Product | Brand | Official product page | Recommended image source | Permission status | Target asset |");
L.push("|---|---|---|---|---|---|---|");
(products ?? []).forEach((p, i) => {
  const brand = brandById[p.brand_id] ?? "—";
  const ev = (evidence[p.slug] ?? [])[0];
  const url = ev?.url ?? "—";
  L.push(`| ${i + 1} | ${p.name} | ${brand} | ${url === "—" ? "—" : `[official page](${url})`} | Manufacturer media/press kit or DAM; fallback: commissioned editorial photo | **Not yet obtained** — owner action required | \`public/graphics/products/${p.slug}.webp\` 1200×900 |`);
});
L.push("");
L.push("## Next steps for owner");
L.push("");
L.push("1. For each brand, locate the press/media page or DAM (e.g. Kong Company brand assets, Ruffwear media, Kurgo brand center) and request/confirm reuse permission for editorial review content.");
L.push("2. Record each granted permission in `docs/free-image-manifest.json` with source URL + license terms.");
L.push("3. Until permission is confirmed, generated SVG covers remain the approved display asset — no infringement risk.");
L.push("4. Dimensions needed: card 1200×900 (4:3), detail hero 1600×900, OG 1200×630 — WebP preferred.");

writeFileSync(join(root, "docs/PRODUCT_IMAGE_SOURCING.md"), L.join("\n") + "\n");
console.log(`wrote docs/PRODUCT_IMAGE_SOURCING.md — ${(products ?? []).length} physical products`);
