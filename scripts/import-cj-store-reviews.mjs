// Imports real product reviews from CJ Dropshipping (productComments)
// into store_reviews, recomputes rating_avg/rating_count on
// store_products, and seeds store_bundles ("buy together & save" pairs).
//
// Usage:
//   CJ_API_KEY=... node scripts/import-cj-store-reviews.mjs [--dry-run]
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

// Curated "buy together" pairs — matched against product slugs.
// Each entry: [slug substring A, slug substring B, bundle name, discount %]
const BUNDLE_PAIRS = [
  ["automatic-pet-feeder-removable", "stainless-steel-automatic-circulation", "Smart Feeding Station", 10],
  ["pet-automatic-round-timing-feeder", "cake-ceramic-pet-water-dispenser", "Timed Meals & Fresh Water", 10],
  ["animal-hair-remover-brush", "cute-pets-nail-clippers", "Complete Grooming Kit", 15],
  ["pet-steam-hair-removal-comb", "round-handle-pet-passage-comb", "Deshedding Duo", 10],
  ["automatic-intelligent-dog-recognition-bark-stopper", "dog-training-collar-red", "Quiet Walk Kit", 10],
  ["pets-dog-anti-barking-device", "pet-collar-metal-buckle", "Calm & Controlled Walks", 10],
  ["go-out-portable-breathable", "pet-seat-belt-car-safety", "Travel Safety Bundle", 15],
  ["high-quality-durable-pet-cat-dog-vehicle-leash", "pet-seat-belt-car-safety", "Car Ride Safety Pack", 10],
  ["led-luminous-nylon-mesh", "pet-hand-holding-rope", "Night Walk Visibility Kit", 10],
  ["cat-interactive-scratching", "cat-toy-bouncing-ball", "Cat Playtime Duo", 10],
  ["cute-pet-cat-interactive-hide-seek", "cat-toy-cat-teaser", "Ultimate Cat Enrichment Set", 15],
  ["dog-tumbler-toys", "dog-training-bite-resistant-rubber-ball", "Brain & Brawn Toy Pack", 10],
  ["smart-pet-toy-ball", "interactive-3d-squirrel", "High-Energy Play Bundle", 10],
  ["suede-reflective-pet-chest-harness", "pet-hand-knitted-traction", "Comfort Walk Bundle", 10],
  ["pet-lifting-feeding-bowl", "pet-supplies-cat-bowl", "Ergonomic Feeding Set", 10],
  ["4-colors-pet-communication-button", "cute-pet-dog-cat-plush-squeak", "Talk & Play Starter Kit", 10],
];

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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function cj(path, attempt = 0) {
  const res = await fetch(`${CJ_BASE}${path}`, {
    headers: { "CJ-Access-Token": token, "Content-Type": "application/json" },
  });
  const j = await res.json();
  if (j.code === 1600200 && attempt < 3) {
    await sleep(1500 * (attempt + 1));
    return cj(path, attempt + 1);
  }
  if (j.code !== 200) throw new Error(`CJ ${path} -> ${j.code} ${j.message}`);
  await sleep(1100); // CJ QPS limit: 1 request/second
  return j.data;
}

async function main() {
  token = await getToken();
  console.log(`Mode: ${DRY ? "DRY RUN" : "LIVE"}`);

  const { data: products, error } = await sb
    .from("store_products")
    .select("id, slug, name, cj_pid")
    .eq("status", "active");
  if (error) throw error;
  console.log(`${products.length} products`);

  // ---------- Reviews ----------
  let reviewCount = 0;
  for (const p of products) {
    let list = [];
    try {
      const data = await cj(
        `/product/productComments?pid=${encodeURIComponent(p.cj_pid)}&pageNum=1&pageSize=50`,
      );
      list = data?.list ?? [];
    } catch (e) {
      console.log(`  ! comments failed ${p.slug}: ${e.message}`);
      continue;
    }
    if (!list.length) continue;

    const rows = list.map((cm) => ({
      product_id: p.id,
      source: "cj",
      source_id: `${cm.commentId}|${cm.score}|${cm.commentDate}`,
      author_name: cm.commentUser ?? null,
      rating: cm.score ?? null,
      title: null,
      body: (cm.comment ?? "").slice(0, 2000) || null,
      country: cm.countryCode ?? null,
      images: Array.isArray(cm.commentUrls) ? cm.commentUrls : [],
      created_at: cm.commentDate ?? undefined,
    }));

    const ratings = rows.map((r) => r.rating).filter(Boolean);
    const avg = ratings.length
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : null;

    console.log(`  ${p.slug}: ${rows.length} reviews, avg ${avg?.toFixed(1)}`);
    reviewCount += rows.length;
    if (DRY) continue;

    const { error: rErr } = await sb
      .from("store_reviews")
      .upsert(rows, { onConflict: "source,source_id", ignoreDuplicates: true });
    if (rErr) {
      console.log(`    ! review insert: ${rErr.message}`);
      continue;
    }
    await sb
      .from("store_products")
      .update({ rating_avg: avg, rating_count: ratings.length })
      .eq("id", p.id);
  }
  console.log(`Reviews imported: ${reviewCount}`);

  // ---------- Bundles ----------
  const bySlug = (substr) => products.find((p) => p.slug.includes(substr));
  let bundles = 0;
  for (const [a, b, name, pct] of BUNDLE_PAIRS) {
    const pa = bySlug(a);
    const pb = bySlug(b);
    if (!pa || !pb) {
      console.log(`  ! bundle pair not found: ${a} / ${b}`);
      continue;
    }
    bundles++;
    console.log(`  bundle: ${name} (${pa.slug.slice(0, 30)} + ${pb.slug.slice(0, 30)}) -${pct}%`);
    if (DRY) continue;
    const { error: bErr } = await sb.from("store_bundles").upsert(
      {
        name,
        product_a_id: pa.id,
        product_b_id: pb.id,
        discount_pct: pct,
        active: true,
      },
      { onConflict: "product_a_id,product_b_id" },
    );
    if (bErr) console.log(`    ! bundle insert: ${bErr.message}`);
  }
  console.log(`Bundles: ${bundles}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
