// Imports PREMIUM pet products from CJ Dropshipping — smart feeders,
// water dispensers/fountains, grooming kits, trackers — targeting
// $40-90 retail (hero products). Stores CJ order count (listedNum).
//
// Usage:
//   CJ_API_KEY=... node scripts/import-cj-store-premium.mjs [--dry-run]
//       [--max-per-search 3]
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
  console.error("CJ_API_KEY missing");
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
const MAX_PER_SEARCH = parseInt(arg("max-per-search", "2"), 10);
const MIN_COST = parseFloat(arg("min-cost", "5"));    // -> ~$24.99 floor retail
const MAX_COST = parseFloat(arg("max-cost", "55"));   // -> ~$114 retail cap

// Each search: CJ keyword + name regex + store category.
// Candidates sorted by CJ order count (listedNum) — proven winners only.
// Wave 3 — proven best-sellers found via broad CJ keyword sweep.
// Cheaper items ($25-60 retail), max 2 per keyword, deduped by pid.
const SEARCHES = [
  { kw: "automatic pet feeder", match: /feeder|dispenser/i, store: "feeding", minCost: 10 },
  { kw: "pet hair remover", match: /remover|lint|mitt|brush/i, store: "grooming", minCost: 6 },
  { kw: "slow feeder dog", match: /slow|lick|feeder/i, store: "feeding", minCost: 6 },
  { kw: "pet water bottle", match: /bottle|dispenser|drinker/i, store: "feeding", minCost: 6 },
  { kw: "dog cooling mat", match: /cooling|chilly/i, store: "comfort", minCost: 8 },
  { kw: "cat scratching post", match: /scratching|climbing|post|frame/i, store: "toys", minCost: 8 },
  { kw: "interactive cat toy", match: /interactive|teaser|ball|wand/i, store: "toys", minCost: 5 },
  { kw: "dog nail grinder", match: /grinder|clipper|nail/i, store: "grooming", minCost: 8 },
  { kw: "pet playpen", match: /playpen|pen|cage|fence/i, store: "training", minCost: 12 },
  { kw: "dog car seat belt", match: /seat ?belt|safety belt|harness|seat cover|hammock/i, store: "walking", minCost: 5 },
  { kw: "dog pee pad", match: /urine|pee|potty|training pad/i, store: "training", minCost: 5 },
  { kw: "dog whistle", match: /whistle|clicker|training/i, store: "training", minCost: 4 },
];

const SKIP_RE =
  /snack|treat\b|apparel|clothes|dress|costume|sweater|shirt|pants|jacket|shoes|human|hair clipper(?!.*(pet|dog|cat))|sticker|decoration|nest\b|bed\b(?!.*cool)/i;
const KID_RE = /\b(dog|cat|pet|puppy|kitty|canine|feline)\b/i;
const CAR_RE = /\b(dash ?cam|reverse|OBD|windshield|motorcycle|vehicle camera|car camera|dashcam)\b/i;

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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
async function cj(path, init, attempt = 0) {
  const res = await fetch(`${CJ_BASE}${path}`, {
    ...init,
    headers: {
      "CJ-Access-Token": token,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const j = await res.json();
  if (j.code === 1600200 && attempt < 3) {
    await sleep(1500 * (attempt + 1));
    return cj(path, init, attempt + 1);
  }
  if (j.code !== 200 && j.code !== 0) {
    throw new Error(`CJ ${path} -> ${j.code} ${j.message}`);
  }
  await sleep(1100);
  return j.data;
}

async function main() {
  token = await getToken();
  console.log(`Mode: ${DRY ? "DRY RUN" : "LIVE"} | cost $${MIN_COST}-${MAX_COST} | max ${MAX_PER_SEARCH}/search`);

  const { data: existing } = await sb.from("store_products").select("cj_pid");
  const havePids = new Set((existing ?? []).map((r) => r.cj_pid));

  let imported = 0;
  const seenPids = new Set();
  for (const s of SEARCHES) {
    const q = new URLSearchParams({
      page: "1",
      size: "40",
      keyWord: s.kw,
      orderBy: "1",
      features: "enable_description",
    });
    let items = [];
    try {
      const data = await cj(`/product/listV2?${q}`);
      items = (data.content ?? []).flatMap((c) => c.productList ?? []);
    } catch (e) {
      console.log(`  ! search "${s.kw}" failed: ${e.message}`);
      continue;
    }

    // Filter then sort by proven order volume.
    const candidates = items
      .filter((p) => {
        const name = (p.nameEn ?? "").trim();
        const cost = parseFloat(p.nowPrice ?? p.discountPrice ?? p.sellPrice ?? "0");
        return (
          p.id && name &&
          KID_RE.test(name) && s.match.test(name) &&
          !SKIP_RE.test(name) && !CAR_RE.test(name) &&
          cost >= Math.max(MIN_COST, s.minCost) && cost <= MAX_COST &&
          (p.warehouseInventoryNum ?? 0) >= 10 &&
          !havePids.has(p.id) && !seenPids.has(p.id)
        );
      })
      .sort((a, b) => (b.listedNum ?? 0) - (a.listedNum ?? 0));

    console.log(`\n== "${s.kw}" -> ${s.store}: ${candidates.length} qualified`);

    let taken = 0;
    for (const p of candidates) {
      if (taken >= MAX_PER_SEARCH) break;
      const pid = p.id;
      const name = (p.nameEn ?? "").trim();
      const cost = parseFloat(p.nowPrice ?? p.discountPrice ?? p.sellPrice ?? "0");

      let detail = {};
      try {
        detail = await cj(`/product/productDetail/query`, {
          method: "POST",
          body: JSON.stringify({ id: pid }),
        });
      } catch {}
      const description = stripHtml(detail.descriptionen ?? detail.description).slice(0, 1200);
      const images = [
        ...new Set(
          (Array.isArray(detail.newImgList) && detail.newImgList.length
            ? detail.newImgList
            : String(detail.img ?? "").split(",").map((x) => x.trim())
          ).filter((u) => /^https?:/.test(u)),
        ),
      ].slice(0, 12);

      let variants = [];
      try {
        variants = await cj(`/product/variant/query?pid=${encodeURIComponent(pid)}`);
      } catch {}

      const slug = `${slugify(name) || `cj-${pid.slice(-6).toLowerCase()}`}-${pid.slice(-6).toLowerCase()}`;
      const priceUsd = retailUsd(cost);
      const listedNum = p.listedNum ?? null;
      console.log(
        `   + ${name.slice(0, 58)} | cost $${cost.toFixed(2)} -> $${priceUsd.toFixed(2)} | CJ orders ${listedNum ?? "?"} | imgs ${images.length}`,
      );
      taken++;
      imported++;
      seenPids.add(pid);
      if (DRY) continue;

      const { data: prod, error: pErr } = await sb
        .from("store_products")
        .upsert(
          {
            slug,
            name,
            description: description || null,
            images,
            videos: [],
            category_slug: s.store,
            tags: ["best-seller", "fast-shipping"],
            status: "active",
            cj_pid: pid,
            cj_sku: p.sku ?? null,
            cost_cents: Math.round(cost * 100),
            cj_listed_num: listedNum,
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

      await sb.from("store_variants").delete().eq("product_id", prod.id);
      const rows = (variants.length ? variants : [{}]).map((v) => {
        const vCost = parseFloat(v.variantSellPrice ?? cost) || cost;
        const vPrice = retailUsd(vCost);
        return {
          product_id: prod.id,
          cj_vid: v.vid ?? `pid-${pid}`,
          cj_sku: v.variantSku ?? null,
          label: v.variantNameEn ?? v.variantKeyEn ?? v.variantKey ?? null,
          options: {},
          price_cents: Math.round(vPrice * 100),
          compare_at_cents:
            vPrice > priceUsd * 1.15 ? Math.round(vPrice * 1.15 * 100) : null,
          cost_cents: Math.round(vCost * 100),
          stock: null,
          weight_g: null,
          image_url: null,
        };
      });
      const { error: vvErr } = await sb.from("store_variants").insert(rows);
      if (vvErr) console.log(`   ! variants failed: ${vvErr.message}`);
    }
  }
  console.log(`\nDone. ${imported} premium products ${DRY ? "would be" : ""} imported.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
