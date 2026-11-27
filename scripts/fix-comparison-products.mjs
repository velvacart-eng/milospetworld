// Repairs comparison_products linkage broken by the deferred 2–4 product
// count trigger (single-row inserts committed with count=1). Rebuilds the
// join rows in ONE batch insert per comparison, and trims the 5-product
// fetch comparison to 4 (drops chuckit-indoor-roller + its result rows).
// Run: node scripts/fix-comparison-products.mjs
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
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

const PLAN = {
  "online-dog-training-programs-compared": [
    ["brain-training-for-dogs", "Best all-rounder for everyday obedience + brain games"],
    ["k9-of-mine-30-things", "Best starter course for new dogs"],
    ["spiritdog-training", "Best single-topic depth at lowest prices"],
    ["k9-training-institute", "Best live-coaching experience at premium price"],
  ],
  "positive-reinforcement-dog-academies": [
    ["dogmantics-academy", "Best respected instructor, à-la-carte pricing"],
    ["three-lost-dogs-academy", "Best value membership with live group coaching"],
    ["fenzi-dog-sports-academy", "Best structured cohort classes for sports"],
    ["pupford-academy", "Best mainstream membership for beginners"],
  ],
  "durable-fetch-and-enrichment-toys": [
    ["kong-flyer", "Best all-round fetch disc"],
    ["kong-wubba", "Best squeaky fetch toy"],
    ["chuckit-ultra-ball-launcher", "Best hands-free fetch for open spaces"],
    ["west-paw-toppl", "Most versatile treat dispenser"],
  ],
};
const DROPPED = { "durable-fetch-and-enrichment-toys": "chuckit-indoor-roller" };

for (const [slug, products] of Object.entries(PLAN)) {
  const { data: comp } = await sb.from("comparisons").select("id").eq("slug", slug).single();
  if (!comp) { console.log(`MISSING comparison ${slug}`); continue; }

  // remove result rows for dropped product
  const dropSlug = DROPPED[slug];
  if (dropSlug) {
    const { data: dp } = await sb.from("products").select("id").eq("slug", dropSlug).single();
    if (dp) {
      const { error } = await sb.from("comparison_results").delete()
        .eq("comparison_id", comp.id).eq("product_id", dp.id);
      if (error) console.log(`del results ${slug}: ${error.message}`);
      else console.log(`removed result rows for ${dropSlug}`);
    }
  }

  const rows = [];
  for (const [i, [pslug, note]] of products.entries()) {
    const { data: prod } = await sb.from("products").select("id").eq("slug", pslug).single();
    if (!prod) { console.log(`MISSING product ${pslug}`); continue; }
    rows.push({ comparison_id: comp.id, product_id: prod.id, sort_order: i, note });
  }
  const { error } = await sb.from("comparison_products").insert(rows);
  if (error) console.log(`INSERT FAIL ${slug}: ${error.message}`);
  else console.log(`OK ${slug}: ${rows.length} products linked`);
}

// verify
const { data: cp } = await sb.from("comparison_products").select("comparison_id");
const counts = {};
for (const r of cp ?? []) counts[r.comparison_id] = (counts[r.comparison_id] ?? 0) + 1;
console.log("final counts:", JSON.stringify(counts));
