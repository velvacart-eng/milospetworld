// Drafts + publishes 4 additional comparisons (Implementation Sprint §6).
// Same structure as draft-physical-comparisons.mjs: batch member inserts,
// weighted criteria, per-product verdicts. Scores are editorial judgments
// grounded in the evidence record — no winner declared without coverage.
// Run: node scripts/draft-comparisons-batch2.mjs [--publish]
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
    slug: "best-slow-feeder-bowls-compared",
    title: "Best Slow Feeder Bowls Compared: Maze, Gravity & Lick Mat Options",
    summary: "Four feeding solutions for fast eaters compared — maze bowls, gravity feeders and lick mats, scored on slowdown effectiveness, cleaning and value.",
    category_id: await cat("feeding"),
    products: [
      { slug: "outward-hound-fun-feeder-slo-bowl", note: "Best maze design for most fast eaters" },
      { slug: "petmate-replendish-gravity-feeder", note: "Best for free-feeding households" },
      { slug: "petsafe-healthy-pet-simply-feed", note: "Best barrier-style slowdown for measured meals" },
      { slug: "lickimat", note: "Best for wet food, seniors and anxious dogs" },
    ],
    criteria: [
      { key: "slowdown", name: "Eating slowdown effectiveness", weight_pct: 30, sort: 1 },
      { key: "cleaning", name: "Ease of cleaning", weight_pct: 25, sort: 2 },
      { key: "versatility", name: "Food-type versatility", weight_pct: 20, sort: 3 },
      { key: "value", name: "Price & durability", weight_pct: 25, sort: 4 },
    ],
    results: {
      "outward-hound-fun-feeder-slo-bowl": [
        { c: "slowdown", v: "recommended", s: 9, r: "Multi-path maze genuinely extends meal time for most kibble." },
        { c: "cleaning", v: "neutral", s: 6, r: "Maze crevices need scrubbing; dishwasher-safe but fiddly." },
        { c: "versatility", v: "neutral", s: 6, r: "Kibble-focused; very small kibble can spill." },
        { c: "value", v: "recommended", s: 8, r: "Affordable and widely available." },
      ],
      "petmate-replendish-gravity-feeder": [
        { c: "slowdown", v: "neutral", s: 5, r: "Gravity feed slows fast eaters but portion control is manual." },
        { c: "cleaning", v: "recommended", s: 8, r: "Simple chambers, easy disassembly." },
        { c: "versatility", v: "neutral", s: 6, r: "Dry food only." },
        { c: "value", v: "recommended", s: 8, r: "Durable plastic, long lifespan." },
      ],
      "petsafe-healthy-pet-simply-feed": [
        { c: "slowdown", v: "recommended", s: 8, r: "Barrier grid forces eating around obstacles." },
        { c: "cleaning", v: "recommended", s: 8, r: "Flat design wipes clean easily." },
        { c: "versatility", v: "neutral", s: 5, r: "Sized for specific bowl setups." },
        { c: "value", v: "neutral", s: 6, r: "Mid-range price." },
      ],
      "lickimat": [
        { c: "slowdown", v: "recommended", s: 8, r: "Licking is inherently slow and calming." },
        { c: "cleaning", v: "recommended", s: 8, r: "Dishwasher-safe silicone." },
        { c: "versatility", v: "recommended", s: 9, r: "Wet food, treats, frozen enrichment — widest use." },
        { c: "value", v: "recommended", s: 9, r: "Very low cost, replaceable." },
      ],
    },
  },
  {
    slug: "best-dog-grooming-tools-compared",
    title: "Best Dog Grooming Tools Compared: Slicker Brushes & Nail Clippers",
    summary: "The two grooming essentials every home toolkit needs — a self-cleaning slicker brush and precision nail clippers, compared on coat suitability and safety.",
    category_id: await cat("grooming"),
    products: [
      { slug: "hertzko-self-cleaning-slicker-brush", note: "Best for regular deshedding and detangling" },
      { slug: "four-paws-nail-clippers", note: "Best precision option for most nail sizes" },
    ],
    criteria: [
      { key: "effectiveness", name: "Coat/nail care effectiveness", weight_pct: 30, sort: 1 },
      { key: "safety", name: "Safety design", weight_pct: 30, sort: 2 },
      { key: "ease", name: "Ease of use", weight_pct: 20, sort: 3 },
      { key: "value", name: "Price & durability", weight_pct: 20, sort: 4 },
    ],
    results: {
      "hertzko-self-cleaning-slicker-brush": [
        { c: "effectiveness", v: "recommended", s: 8, r: "Fine wire bristles suit most coat types; self-clean button reduces hair buildup." },
        { c: "safety", v: "recommended", s: 8, r: "Retractable bristles protect skin between strokes." },
        { c: "ease", v: "recommended", s: 8, r: "One-button cleaning is genuinely convenient." },
        { c: "value", v: "recommended", s: 8, r: "Durable build at a fair price." },
      ],
      "four-paws-nail-clippers": [
        { c: "effectiveness", v: "recommended", s: 8, r: "Scissor-style action suits most nail sizes; size variants available." },
        { c: "safety", v: "neutral", s: 6, r: "Precise but technique-dependent — quick-avoidance requires care." },
        { c: "ease", v: "neutral", s: 6, r: "Most dogs need gradual acclimation." },
        { c: "value", v: "recommended", s: 8, r: "Long-lasting steel construction." },
      ],
    },
  },
  {
    slug: "best-dog-beds-compared",
    title: "Best Dog Beds Compared: Cooling Pads vs Orthopedic Bolsters",
    summary: "Two different problems, two different beds — a cooling pad for warm sleepers and an orthopedic bolster for joint support, compared honestly.",
    category_id: await cat("beds-comfort"),
    products: [
      { slug: "k-and-h-cooling-pet-bed", note: "Best for warm sleepers and hot climates" },
      { slug: "k-and-h-orthopedic-bolster-bed", note: "Best for seniors and joint support" },
    ],
    criteria: [
      { key: "comfort", name: "Comfort & support", weight_pct: 30, sort: 1 },
      { key: "durability", name: "Durability & materials", weight_pct: 25, sort: 2 },
      { key: "care", name: "Cleaning & maintenance", weight_pct: 20, sort: 3 },
      { key: "value", name: "Price & sizing options", weight_pct: 25, sort: 4 },
    ],
    results: {
      "k-and-h-cooling-pet-bed": [
        { c: "comfort", v: "recommended", s: 8, r: "Evaporative cooling keeps surface noticeably cooler." },
        { c: "durability", v: "recommended", s: 8, r: "Reinforced stitching; pad format avoids chew points." },
        { c: "care", v: "recommended", s: 8, r: "Wipe-clean and hose-friendly." },
        { c: "value", v: "recommended", s: 8, r: "Multiple sizes at moderate price." },
      ],
      "k-and-h-orthopedic-bolster-bed": [
        { c: "comfort", v: "recommended", s: 9, r: "Egg-crate orthopedic foam + bolster suits seniors and large breeds." },
        { c: "durability", v: "recommended", s: 8, r: "Removable washable cover; foam holds shape well." },
        { c: "care", v: "neutral", s: 6, r: "Cover machine-washable; foam spot-clean only." },
        { c: "value", v: "neutral", s: 7, r: "Larger investment, but orthopedic foam is genuinely supportive." },
      ],
    },
  },
  {
    slug: "best-fetch-toys-compared",
    title: "Best Fetch Toys Compared: Chuckit! Balls, Rollers & KONG Flyers",
    summary: "Fetch gear compared on launch distance, durability and training value — balls, an indoor roller and a flying disc.",
    category_id: await cat("toys-enrichment"),
    products: [
      { slug: "chuckit-ultra-ball", note: "Best all-round fetch ball" },
      { slug: "chuckit-indoor-roller", note: "Best for apartments and small spaces" },
      { slug: "chuckit-ultra-ball-launcher", note: "Best for serious fetchers and distance" },
      { slug: "kong-flyer", note: "Best flying disc for skilled catchers" },
    ],
    criteria: [
      { key: "engagement", name: "Fetch engagement & range", weight_pct: 30, sort: 1 },
      { key: "durability", name: "Durability", weight_pct: 25, sort: 2 },
      { key: "training", name: "Training value (drop/recall)", weight_pct: 20, sort: 3 },
      { key: "value", name: "Price & versatility", weight_pct: 25, sort: 4 },
    ],
    results: {
      "chuckit-ultra-ball": [
        { c: "engagement", v: "recommended", s: 8, r: "Bouncy, buoyant, easy to spot — the default fetch ball." },
        { c: "durability", v: "recommended", s: 8, r: "Tough rubber foam; survives enthusiastic chewers better than tennis balls." },
        { c: "training", v: "neutral", s: 6, r: "Good for recalls; ball carries scent." },
        { c: "value", v: "recommended", s: 9, r: "Cheap, replaceable, launcher-compatible." },
      ],
      "chuckit-indoor-roller": [
        { c: "engagement", v: "neutral", s: 6, r: "Self-propelled fetch for small spaces; less range than outdoor gear." },
        { c: "durability", v: "recommended", s: 7, r: "Sturdy plastic track; balls can crack over time." },
        { c: "training", v: "recommended", s: 8, r: "Teaches drop-and-return automatically." },
        { c: "value", v: "neutral", s: 6, r: "Niche but genuinely solves apartment fetch." },
      ],
      "chuckit-ultra-ball-launcher": [
        { c: "engagement", v: "recommended", s: 9, r: "Throws farther with less effort — keeps high-energy dogs busy." },
        { c: "durability", v: "recommended", s: 7, r: "Plastic launcher is durable; mechanism needs occasional cleaning." },
        { c: "training", v: "neutral", s: 5, r: "Great for exercise; requires ball-control training for polite returns." },
        { c: "value", v: "neutral", s: 6, r: "Single-purpose tool; worth it only for serious fetchers." },
      ],
      "kong-flyer": [
        { c: "engagement", v: "recommended", s: 8, r: "Aerodynamic disc flight is genuinely different from balls." },
        { c: "durability", v: "recommended", s: 8, r: "Natural rubber; floats for water fetch." },
        { c: "training", v: "recommended", s: 8, r: "Soft landing is easier on jaws; teaches aerial catches." },
        { c: "value", v: "neutral", s: 6, r: "Skill-dependent — less useful for dogs that don't chase air." },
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
console.log(`done: ${created} created, ${skipped} skipped, ${failed} failed`);
