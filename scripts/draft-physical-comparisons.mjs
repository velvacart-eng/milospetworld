// Drafts + publishes physical-product comparisons (SPEC-07B §3).
// comparison_products rows are inserted in ONE batch per comparison — the
// deferred member-count trigger rejects single-row inserts (learned in
// fix-comparison-products.mjs). Max 4 members per comparison.
// Run: node scripts/draft-physical-comparisons.mjs [--publish]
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
const PUBLISH = process.argv.includes("--publish");
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();
const cat = async (slug) =>
  (await sb.from("categories").select("id").eq("slug", slug).single()).data.id;

const COMPARISONS = [
  {
    slug: "kong-classic-vs-west-paw-toppl",
    title: "KONG Classic vs West Paw Toppl: Which Treat Toy Wins?",
    summary: "The two most popular treat-dispensing toys compared head-to-head — engagement, durability, versatility and value for different kinds of dogs.",
    category_id: await cat("toys-enrichment"),
    products: [
      { slug: "kong-classic-dog-toy", note: "Best for powerful chewers and solo play" },
      { slug: "west-paw-toppl", note: "Best for puzzle-loving and food-motivated dogs" },
    ],
    criteria: [
      { key: "engagement", name: "Engagement & enrichment", weight_pct: 30, sort: 1 },
      { key: "durability", name: "Durability", weight_pct: 30, sort: 2 },
      { key: "versatility", name: "Versatility of use", weight_pct: 20, sort: 3 },
      { key: "value", name: "Price & value", weight_pct: 20, sort: 4 },
    ],
    results: {
      "kong-classic-dog-toy": [
        { c: "engagement", v: "recommended", s: 8, r: "Hollow design holds kibble or peanut butter; bounce adds unpredictability." },
        { c: "durability", v: "recommended", s: 8, r: "Natural rubber; size up for power chewers — XS sizes can be destroyed." },
        { c: "versatility", v: "recommended", s: 8, r: "Stuff, freeze, float — works solo or interactively." },
        { c: "value", v: "recommended", s: 9, r: "One of the cheapest durable toys per use." },
      ],
      "west-paw-toppl": [
        { c: "engagement", v: "recommended", s: 9, r: "Two-sided puzzle design with multiple difficulty levels." },
        { c: "durability", v: "recommended", s: 9, r: "Zogoflex — among the most durable toy materials made." },
        { c: "versatility", v: "recommended", s: 9, r: "Puzzle + slow feeder + floatable in one toy." },
        { c: "value", v: "neutral", s: 6, r: "Premium price, but longevity offsets cost per use." },
      ],
    },
  },
  {
    slug: "best-dog-harnesses-compared",
    title: "Best Dog Harnesses Compared: Ruffwear, Kurgo, PetSafe & Gentle Leader",
    summary: "Four harnesses across walking, car-safety and training use cases — front-clip vs back-clip vs headcollar trade-offs explained.",
    category_id: await cat("walking-travel"),
    products: [
      { slug: "ruffwear-front-range-harness", note: "Best all-around walking harness" },
      { slug: "kurgo-tru-fit-smart-harness", note: "Best for car travel and crash-tested use" },
      { slug: "petsafe-easy-walk-harness", note: "Best budget no-pull option" },
      { slug: "petsafe-gentle-leader-headcollar", note: "Best for strong pullers (with acclimation)" },
    ],
    criteria: [
      { key: "control", name: "Control & no-pull design", weight_pct: 30, sort: 1 },
      { key: "comfort", name: "Comfort & fit", weight_pct: 25, sort: 2 },
      { key: "durability", name: "Durability", weight_pct: 20, sort: 3 },
      { key: "value", name: "Price & value", weight_pct: 25, sort: 4 },
    ],
    results: {
      "ruffwear-front-range-harness": [
        { c: "control", v: "recommended", s: 8, r: "Front-clip chest ring gently redirects pulling." },
        { c: "comfort", v: "recommended", s: 9, r: "Padded, adjustable four-point fit." },
        { c: "durability", v: "recommended", s: 9, r: "Known for lifetime-quality construction." },
        { c: "value", v: "recommended", s: 8, r: "Premium price justified by longevity." },
      ],
      "kurgo-tru-fit-smart-harness": [
        { c: "control", v: "recommended", s: 7, r: "Back-clip design; better for calm walkers than pullers." },
        { c: "comfort", v: "recommended", s: 8, r: "Lightweight padded chest and belly straps." },
        { c: "durability", v: "recommended", s: 8, r: "Stainless hardware; car-safety rated versions exist." },
        { c: "value", v: "recommended", s: 8, r: "Strong value with crash-test credentials." },
      ],
      "petsafe-easy-walk-harness": [
        { c: "control", v: "recommended", s: 8, r: "Front-clip ring specifically designed for pullers." },
        { c: "comfort", v: "neutral", s: 6, r: "Functional padding; less refined fit than premium brands." },
        { c: "durability", v: "neutral", s: 6, r: "Adequate for everyday walks; check stitching over time." },
        { c: "value", v: "recommended", s: 9, r: "Among the cheapest effective no-pull harnesses." },
      ],
      "petsafe-gentle-leader-headcollar": [
        { c: "control", v: "recommended", s: 9, r: "Headcollar gives the most control for strong pullers — with proper acclimation." },
        { c: "comfort", v: "recommended_with_caveats", s: 6, r: "Requires careful fitting; improper use can cause rubbing." },
        { c: "durability", v: "recommended", s: 7, r: "Simple construction; nose loop is the wear point." },
        { c: "value", v: "recommended", s: 8, r: "Effective control at a modest price." },
      ],
    },
  },
  {
    slug: "best-puzzle-toys-for-dogs-compared",
    title: "Best Puzzle Toys for Dogs Compared: Nina Ottosson, KONG Wobbler & More",
    summary: "Four enrichment toys compared on difficulty, durability and which dogs each suits — from beginners to power chewers.",
    category_id: await cat("toys-enrichment"),
    products: [
      { slug: "nina-ottosson-dog-brick", note: "Best structured puzzle for beginners" },
      { slug: "outward-hound-hide-a-squirrel", note: "Best plush puzzle for moderate chewers" },
      { slug: "kong-wobbler", note: "Best wobble toy for solo play" },
      { slug: "lickimat", note: "Best lick mat for anxious or fast eaters" },
    ],
    criteria: [
      { key: "engagement", name: "Engagement & difficulty", weight_pct: 30, sort: 1 },
      { key: "durability", name: "Durability", weight_pct: 30, sort: 2 },
      { key: "versatility", name: "Versatility", weight_pct: 20, sort: 3 },
      { key: "value", name: "Price & value", weight_pct: 20, sort: 4 },
    ],
    results: {
      "nina-ottosson-dog-brick": [
        { c: "engagement", v: "recommended", s: 8, r: "Multiple compartments with sliding covers — scalable difficulty." },
        { c: "durability", v: "recommended", s: 7, r: "ABS plastic — tough but teeth marks show on hard chewers." },
        { c: "versatility", v: "recommended", s: 7, r: "Works with kibble or treats; easy to clean." },
        { c: "value", v: "recommended", s: 8, r: "Solid mid-range puzzle at a fair price." },
      ],
      "outward-hound-hide-a-squirrel": [
        { c: "engagement", v: "recommended", s: 9, r: "Hide-and-seek plush toy triggers natural foraging." },
        { c: "durability", v: "recommended_with_caveats", s: 5, r: "Plush — squeakers and fabric fail with power chewers." },
        { c: "versatility", v: "recommended", s: 8, r: "Multiple sizes and squirrel variants." },
        { c: "value", v: "recommended", s: 7, r: "Good value; replacements expected with heavy use." },
      ],
      "kong-wobbler": [
        { c: "engagement", v: "recommended", s: 8, r: "Unpredictable wobble dispensing keeps dogs engaged solo." },
        { c: "durability", v: "recommended", s: 8, r: "Natural rubber — durable for most chewers." },
        { c: "versatility", v: "neutral", s: 6, r: "Dispensing only; not a hide-and-seek puzzle." },
        { c: "value", v: "recommended", s: 8, r: "Durable wobble toy at a fair price." },
      ],
      "lickimat": [
        { c: "engagement", v: "recommended", s: 7, r: "Licking is calming — excellent for anxious dogs and fast eaters." },
        { c: "durability", v: "recommended", s: 7, r: "Silicone — durable but can be chewed by determined dogs." },
        { c: "versatility", v: "recommended", s: 8, r: "Freezeable, dishwasher-safe, multiple sizes and textures." },
        { c: "value", v: "recommended", s: 9, r: "Very affordable enrichment per use." },
      ],
    },
  },
];

let created = 0, skipped = 0, failed = 0;
for (const c of COMPARISONS) {
  try {
    const { data: ex } = await sb.from("comparisons").select("id,status").eq("slug", c.slug).maybeSingle();
    if (ex && ex.status === "published") { skipped++; continue; }
    let compId = ex?.id;
    if (!compId) {
      const { data: comp, error } = await sb.from("comparisons").insert({
        slug: c.slug, title: c.title, summary: c.summary,
        pet_type_id: dog.id, primary_category_id: c.category_id, status: "draft",
      }).select("id").single();
      if (error) throw new Error(`comparison insert: ${error.message}`);
      compId = comp.id;
    }

    // Idempotent member link: only insert if missing.
    const { data: existingLinks } = await sb.from("comparison_products")
      .select("product_id").eq("comparison_id", compId);
    const linked = new Set((existingLinks ?? []).map((l) => l.product_id));
    const memberRows = [];
    for (const [i, p] of c.products.entries()) {
      const { data: prod } = await sb.from("products").select("id").eq("slug", p.slug).single();
      if (!linked.has(prod.id)) {
        memberRows.push({ comparison_id: compId, product_id: prod.id, sort_order: i, note: p.note });
      }
    }
    if (memberRows.length) {
      const { error } = await sb.from("comparison_products").insert(memberRows);
      if (error) throw new Error(`comparison_products batch: ${error.message}`);
    }

    const critIds = {};
    for (const cr of c.criteria) {
      const { data: row } = await sb.from("comparison_criteria")
        .select("id").eq("comparison_id", compId).eq("criterion_key", cr.key).maybeSingle();
      critIds[cr.key] = row?.id ?? (await sb.from("comparison_criteria").insert({
        comparison_id: compId, criterion_key: cr.key, name: cr.name,
        weight_pct: cr.weight_pct, sort_order: cr.sort,
      }).select("id").single()).data.id;
    }
    for (const [slug, rows] of Object.entries(c.results)) {
      const { data: prod } = await sb.from("products").select("id").eq("slug", slug).single();
      for (const r of rows) {
        const { data: dup } = await sb.from("comparison_results")
          .select("id").eq("comparison_id", compId)
          .eq("product_id", prod.id).eq("criterion_id", critIds[r.c]).maybeSingle();
        if (dup) continue;
        await sb.from("comparison_results").insert({
          comparison_id: compId, product_id: prod.id, criterion_id: critIds[r.c],
          verdict: r.v, score: r.s, rationale: r.r,
        });
      }
    }

    if (PUBLISH) {
      const { error: upErr } = await sb.from("comparisons")
        .update({ status: "published", published_at: new Date().toISOString() })
        .eq("id", compId);
      if (upErr) throw new Error(`publish: ${upErr.message}`);
    }
    created++;
    console.log(`${PUBLISH ? "PUBLISHED" : "DRAFTED"} ${c.slug}`);
  } catch (e) {
    failed++;
    console.log(`FAILED ${c.slug}: ${e.message}`);
  }
}
console.log(`done: ${created} created/published, ${skipped} skipped, ${failed} failed`);
