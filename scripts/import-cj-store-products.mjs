// Imports best-selling pet products from CJ Dropshipping into the
// store_products / store_variants tables (Supabase, migration 0032).
//
// Usage:
//   CJ_API_KEY=... node scripts/import-cj-store-products.mjs [--dry-run]
//       [--per-category 4] [--only feeding,toys] [--max-price 45]
//
// Reads Supabase credentials from .env.prod (same as other scripts).
// CJ_API_KEY can also live in .env.prod.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env.prod"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);
for (const [k, v] of Object.entries(process.env)) if (v) env[k] = v;

const CJ_KEY = env.CJ_API_KEY;
const CJ_BASE = env.CJ_API_BASE ?? "https://developers.cjdropshipping.com/api2.0/v1";
if (!CJ_KEY) {
  console.error("CJ_API_KEY missing (env or .env.prod)");
  process.exit(1);
}
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DRY = process.argv.includes("--dry-run");
const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : dflt;
};
const PER_CATEGORY = parseInt(arg("per-category", "4"), 10);
const MAX_PRICE = parseFloat(arg("max-price", "45"));
const ONLY = arg("only", "")?.split(",").filter(Boolean) ?? [];

// CJ third-level pet categories -> store category slugs.
// Curated toward problem-solving / smart-pet products (our winning shortlist).
const TARGETS = [
  // Feeding & hydration — water fountains, feeders, slow feeders
  { cj: "2410110341331606800", store: "feeding", label: "Pet Drinking Tools" },
  { cj: "2410110341451628800", store: "feeding", label: "Pet Feeding Tools" },
  { cj: "2410110341061612000", store: "feeding", label: "Pet Bowls" },
  // Training & behaviour
  { cj: "2410110340031614900", store: "training", label: "Training Toys" },
  { cj: "2410110342021620700", store: "training", label: "Barking Control" },
  { cj: "2410110342161616300", store: "training", label: "Trainers" },
  // Toys & enrichment
  { cj: "2410110340161623400", store: "toys", label: "Sound Toys" },
  { cj: "2410110340411608400", store: "toys", label: "Toy Sets" },
  { cj: "2410110339451623300", store: "toys", label: "Chew Toys" },
  { cj: "2410110339311602900", store: "toys", label: "Chase Toys" },
  // Grooming — deshedding, hair removal
  { cj: "2410110354491625800", store: "grooming", label: "Hair Removers" },
  { cj: "2410110355021623200", store: "grooming", label: "Nail Polishers" },
  // Walking & travel
  { cj: "2410110352471611400", store: "walking", label: "Leashes" },
  { cj: "2410110352591600400", store: "walking", label: "Harnesses" },
  { cj: "2410110352331629800", store: "walking", label: "Collars" },
  { cj: "2410110343091603200", store: "walking", label: "Seat Belts" },
].filter((t) => ONLY.length === 0 || ONLY.includes(t.store));

// Words that disqualify a product (food, apparel, live animals, huge items).
const SKIP_RE =
  /snack|treat|food|apparel|clothes|dress|costume|leash set(?!.*(harness|collar))/i;
const KID_RE = /\b(dog|cat|pet|puppy|kitty|canine|feline)\b/i;

const MARKUP = parseFloat(env.STORE_MARKUP ?? "1.9");
const EST_SHIPPING_USD = 5.0;
const MIN_PRICE_USD = 24.99;

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function retailUsd(costUsd) {
  return Math.max(MIN_PRICE_USD, Math.ceil((costUsd + EST_SHIPPING_USD) * MARKUP));
}

function stripHtml(html) {
  return (html ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

async function getToken() {
  const res = await fetch(`${CJ_BASE}/authentication/getAccessToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey: CJ_KEY }),
  });
  const j = await res.json();
  if (!j.result) throw new Error(`CJ auth failed: ${j.message}`);
  return j.data.accessToken;
}

let token;
async function cj(path, init) {
  const res = await fetch(`${CJ_BASE}${path}`, {
    ...init,
    headers: {
      "CJ-Access-Token": token,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const j = await res.json();
  if (j.code !== 200) throw new Error(`CJ ${path} -> ${j.code} ${j.message}`);
  return j.data;
}

async function main() {
  token = await getToken();
  console.log(`CJ token ok. Mode: ${DRY ? "DRY RUN" : "LIVE"}`);

  let imported = 0;
  for (const t of TARGETS) {
    const q = new URLSearchParams({
      page: "1",
      size: "30",
      orderBy: "1", // best sellers first
      features: "enable_description",
    });
    for (const id of [t.cj]) q.append("lv3categoryList", id);
    const data = await cj(`/product/listV2?${q}`);
    const items = (data.content ?? []).flatMap((c) => c.productList ?? []);
    console.log(`\n== ${t.label} (${t.store}): ${items.length} candidates`);

    let taken = 0;
    for (const p of items) {
      if (taken >= PER_CATEGORY) break;
      const pid = p.id;
      const name = (p.nameEn ?? "").trim();
      const cost = parseFloat(p.nowPrice ?? p.discountPrice ?? p.sellPrice ?? "0");
      if (!pid || !name || !KID_RE.test(name)) continue;
      if (SKIP_RE.test(name)) continue;
      if (!(cost > 2 && cost <= MAX_PRICE)) continue;
      if ((p.warehouseInventoryNum ?? 0) < 10) continue;

      // Detail: description + images
      let detail = {};
      try {
        detail = await cj(`/product/productDetail/query`, {
          method: "POST",
          body: JSON.stringify({ id: pid }),
        });
      } catch (e) {
        console.log(`   ! detail failed ${pid}: ${e.message}`);
      }
      const description = stripHtml(detail.descriptionen ?? detail.description).slice(0, 1200);
      const images = [detail.bigimg, p.bigImage].filter(Boolean).slice(0, 6);

      // Variants + inventory
      let variants = [];
      try {
        variants = await cj(
          `/product/variant/query?pid=${encodeURIComponent(pid)}`,
        );
      } catch {}
      let inventory = [];
      try {
        inventory = await cj(
          `/product/stock/getInventoryByPid?pid=${encodeURIComponent(pid)}`,
        );
      } catch {}
      const invList = Array.isArray(inventory)
        ? inventory
        : (inventory?.list ?? inventory?.content ?? []);
      const invByVid = new Map(
        invList.map((i) => [i.vid ?? i.variantId, i.totalInventory ?? i.inventory ?? null]),
      );

      const slugBase = slugify(name) || `cj-${pid.slice(-6).toLowerCase()}`;
      const slug = `${slugBase}-${pid.slice(-6).toLowerCase()}`;
      const priceUsd = retailUsd(cost);

      console.log(
        `   + ${name.slice(0, 60)} | cost $${cost.toFixed(2)} -> $${priceUsd.toFixed(2)} | orders ${p.listedNum ?? "?"} | variants ${variants.length}`,
      );
      taken++;
      imported++;
      if (DRY) continue;

      // Upsert product
      const { data: prod, error: pErr } = await sb
        .from("store_products")
        .upsert(
          {
            slug,
            name,
            description: description || null,
            images,
            category_slug: t.store,
            tags: [t.label.toLowerCase(), "fast-shipping"],
            status: "active",
            cj_pid: pid,
            cj_sku: p.sku ?? null,
            cost_cents: Math.round(cost * 100),
            weight_g: null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "slug" },
        )
        .select("id")
        .single();
      if (pErr) {
        console.log(`   ! product upsert failed: ${pErr.message}`);
        continue;
      }

      // Replace variants
      await sb.from("store_variants").delete().eq("product_id", prod.id);
      const rows = (variants.length ? variants : [{}]).map((v) => {
        const vCost = parseFloat(v.variantSellPrice ?? cost) || cost;
        const vPrice = retailUsd(vCost);
        const label =
          v.variantNameEn ?? v.variantKeyEn ?? v.variantKey ?? null;
        return {
          product_id: prod.id,
          cj_vid: v.vid ?? `pid-${pid}`,
          cj_sku: v.variantSku ?? null,
          label,
          options: {},
          price_cents: Math.round(vPrice * 100),
          compare_at_cents:
            vPrice > priceUsd * 1.15 ? Math.round(vPrice * 1.15 * 100) : null,
          cost_cents: Math.round(vCost * 100),
          stock: invByVid.get(v.vid) ?? v.totalInventory ?? null,
          weight_g: null,
          image_url: null,
        };
      });
      const { error: vvErr } = await sb.from("store_variants").insert(rows);
      if (vvErr) console.log(`   ! variants failed: ${vvErr.message}`);
    }
  }
  console.log(`\nDone. ${imported} products ${DRY ? "would be" : ""} imported.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
