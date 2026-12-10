// Backfills store_variants.image_url from CJ stanProducts img field —
// enables gallery image switching when a variant is selected.
// Usage: CJ_API_KEY=... node scripts/backfill-variant-images.mjs [--dry-run]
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
const CJ_BASE = "https://developers.cjdropshipping.com/api2.0/v1";
if (!CJ_KEY) {
  console.error("CJ_API_KEY missing");
  process.exit(1);
}
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const DRY = process.argv.includes("--dry-run");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getToken() {
  const res = await fetch(`${CJ_BASE}/authentication/getAccessToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey: CJ_KEY }),
  });
  const j = await res.json();
  return j?.data?.accessToken ?? j?.data?.token;
}

async function cjPost(path, token, body, retries = 3) {
  for (let i = 0; i < retries; i++) {
    const res = await fetch(`${CJ_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "CJ-Access-Token": token },
      body: JSON.stringify(body),
    });
    const j = await res.json();
    if (j.code === 1600200) {
      await sleep(1600 * (i + 1));
      continue;
    }
    return j;
  }
  return null;
}

const token = await getToken();
console.log("Mode:", DRY ? "DRY" : "LIVE");

const { data: products } = await sb
  .from("store_products")
  .select("id, cj_pid")
  .not("cj_pid", "is", null);
console.log(products.length, "products");

let updated = 0;
let noImg = 0;
for (const p of products) {
  await sleep(1200);
  const j = await cjPost("/product/productDetail/query", token, { id: p.cj_pid });
  const stan = j?.data?.stanProducts ?? [];
  const imgByVid = new Map();
  for (const v of stan) {
    const vid = String(v.id ?? v.vid ?? "");
    const img = v.img;
    if (vid && img && /^https?:\/\//.test(img)) imgByVid.set(vid, img);
  }
  if (!imgByVid.size) {
    noImg++;
    continue;
  }
  const { data: variants } = await sb
    .from("store_variants")
    .select("id, cj_vid, image_url")
    .eq("product_id", p.id);
  for (const sv of variants ?? []) {
    const img = imgByVid.get(String(sv.cj_vid));
    if (!img || img === sv.image_url) continue;
    if (!DRY) {
      await sb.from("store_variants").update({ image_url: img }).eq("id", sv.id);
    }
    updated++;
  }
}
console.log(`Done. ${updated} variant images backfilled, ${noImg} products had no per-variant images`);
