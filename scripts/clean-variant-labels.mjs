// Cleans store_variants.label using CJ's structured variantkey data.
// Raw labels are the full CJ product name + attribute concatenated; the
// structured variantkey is just the attribute (e.g. "Blue Running Car2.-USB").
// Usage: CJ_API_KEY=... node scripts/clean-variant-labels.mjs [--dry-run]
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

function cleanKey(key) {
  if (!key) return null;
  let s = String(key).trim();
  if (!s) return null;
  // "Blue Running Car2.-USB" -> "Blue Running Car 2 — USB"
  s = s.replace(/(\d)\.-/g, "$1 — ").replace(/\s*-\s*/g, " — ");
  // collapse whitespace, tidy separators
  s = s.replace(/\s+/g, " ").replace(/ —  /g, " — ").trim();
  // plug-type only variants ("USB", "EU", "US plug") stay as-is
  if (s.length < 2 || s.length > 120) return null;
  return s;
}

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
let skipped = 0;
for (const p of products) {
  await sleep(1200);
  const j = await cjPost("/product/productDetail/query", token, { id: p.cj_pid });
  const stan = j?.data?.stanProducts ?? [];
  if (!stan.length) {
    skipped++;
    continue;
  }
  // map vid -> clean label
  const labelByVid = new Map();
  for (const v of stan) {
    const vid = String(v.id ?? v.vid ?? "");
    const clean = cleanKey(v.variantkey);
    if (vid && clean) labelByVid.set(vid, clean);
  }
  if (!labelByVid.size) {
    skipped++;
    continue;
  }
  const { data: variants } = await sb
    .from("store_variants")
    .select("id, cj_vid, label")
    .eq("product_id", p.id);
  for (const sv of variants ?? []) {
    const clean = labelByVid.get(String(sv.cj_vid));
    if (!clean || clean === sv.label) continue;
    if (!DRY) {
      await sb.from("store_variants").update({ label: clean }).eq("id", sv.id);
    }
    updated++;
    if (updated <= 8) console.log(" ", (sv.label ?? "").slice(0, 50), "->", clean);
  }
}
console.log(`Done. ${updated} labels cleaned, ${skipped} products had no structured keys`);
