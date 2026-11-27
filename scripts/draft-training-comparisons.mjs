// Drafts evidence-based product comparisons (comparisons schema, 0011).
// All status=draft — invisible until the authorized publish workflow runs.
// Idempotent via deterministic slugs. Run: node scripts/draft-training-comparisons.mjs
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

const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();
const { data: trainingCat } = await sb.from("categories").select("id").eq("slug", "training").single();
const { data: toysCat } = await sb.from("categories").select("id").eq("slug", "toys-enrichment").single();

const COMPARISONS = [
  {
    slug: "online-dog-training-programs-compared",
    title: "Online Dog Training Programs Compared: Brain Training, K9 of Mine, SpiritDog & K9TI",
    summary: "Four verified online dog-training programs compared on method, format, price, and who each suits best — all reward-based, all pending affiliate approval.",
    category_id: trainingCat.id,
    products: [
      { slug: "brain-training-for-dogs", note: "Best all-rounder for everyday obedience + brain games" },
      { slug: "k9-of-mine-30-things", note: "Best starter course for new dogs" },
      { slug: "spiritdog-training", note: "Best single-topic depth at lowest prices" },
      { slug: "k9-training-institute", note: "Best live-coaching experience at premium price" },
    ],
    criteria: [
      { key: "method", name: "Training method", weight_pct: 30, sort: 1 },
      { key: "format", name: "Format & support", weight_pct: 25, sort: 2 },
      { key: "value", name: "Price & value", weight_pct: 25, sort: 3 },
      { key: "scope", name: "Scope & target dog", weight_pct: 20, sort: 4 },
    ],
    results: {
      "brain-training-for-dogs": [
        { c: "method", v: "recommended", s: 9, r: "Force-free positive reinforcement throughout; CPDT-KA credentialed author." },
        { c: "format", v: "recommended", s: 7, r: "Self-paced video + ebooks; no instructor feedback." },
        { c: "value", v: "recommended", s: 8, r: "$67 one-time via ClickBank with 60-day guarantee." },
        { c: "scope", v: "recommended", s: 8, r: "Broad everyday-obedience + problem-behavior coverage." },
      ],
      "k9-of-mine-30-things": [
        { c: "method", v: "recommended", s: 8, r: "Reward-based methods from a reputable trainer resource." },
        { c: "format", v: "neutral", s: 6, r: "Self-paced video + quizzes; no feedback." },
        { c: "value", v: "recommended", s: 9, r: "One-time purchase, lifetime access — cheapest entry." },
        { c: "scope", v: "neutral", s: 6, r: "Narrow first-30-days scope only." },
      ],
      "spiritdog-training": [
        { c: "method", v: "recommended", s: 9, r: "Explicitly force-free; lifetime-access courses." },
        { c: "format", v: "recommended", s: 7, r: "Self-paced; broad topic catalog $9–$149." },
        { c: "value", v: "recommended", s: 8, r: "Modular pricing — buy only what you need." },
        { c: "scope", v: "recommended", s: 8, r: "Deep single-topic coverage across many issues." },
      ],
      "k9-training-institute": [
        { c: "method", v: "recommended", s: 7, r: "Positive methods claimed; less public detail on curriculum." },
        { c: "format", v: "recommended", s: 9, r: "10-week course + weekly live Q&A — closest to coaching." },
        { c: "value", v: "not_recommended", s: 4, r: "$297–$687 — premium pricing." },
        { c: "scope", v: "recommended", s: 8, r: "Comprehensive transformation program." },
      ],
    },
  },
  {
    slug: "positive-reinforcement-dog-academies",
    title: "Membership Dog Training Academies Compared: Dogmantics, 3 Lost Dogs, Fenzi & Pupford",
    summary: "Four membership/academy-style dog training programs compared — ongoing access vs one-time courses, live coaching vs self-paced, price tiers.",
    category_id: trainingCat.id,
    products: [
      { slug: "dogmantics-academy", note: "Best respected instructor, à-la-carte pricing" },
      { slug: "three-lost-dogs-academy", note: "Best value membership with live group coaching" },
      { slug: "fenzi-dog-sports-academy", note: "Best structured cohort classes for sports" },
      { slug: "pupford-academy", note: "Best mainstream membership for beginners" },
    ],
    criteria: [
      { key: "method", name: "Training method", weight_pct: 25, sort: 1 },
      { key: "support", name: "Ongoing support & coaching", weight_pct: 30, sort: 2 },
      { key: "value", name: "Price & value", weight_pct: 25, sort: 3 },
      { key: "variety", name: "Course variety", weight_pct: 20, sort: 4 },
    ],
    results: {
      "dogmantics-academy": [
        { c: "method", v: "recommended", s: 10, r: "Explicitly non-aversive progressive reinforcement; Kikopup pedigree." },
        { c: "support", v: "neutral", s: 5, r: "Self-paced courses; no live coaching." },
        { c: "value", v: "neutral", s: 6, r: "$15–$99 per course; adds up across topics." },
        { c: "variety", v: "neutral", s: 6, r: "Focused catalog — depth over breadth." },
      ],
      "three-lost-dogs-academy": [
        { c: "method", v: "recommended", s: 9, r: "Explicitly reward-based methods." },
        { c: "support", v: "recommended", s: 8, r: "Twice-monthly live group Q&A + private forums." },
        { c: "value", v: "recommended", s: 8, r: "$147/yr is competitive for a full library." },
        { c: "variety", v: "recommended", s: 8, r: "Full library incl. Puppy Survival School + workshops." },
      ],
      "fenzi-dog-sports-academy": [
        { c: "method", v: "recommended", s: 9, r: "Force-free, science-based sport curriculum." },
        { c: "support", v: "recommended", s: 9, r: "Cohort classes with instructor feedback (tiered)." },
        { c: "value", v: "not_recommended", s: 4, r: "$65–$260 per class — premium pricing." },
        { c: "variety", v: "recommended", s: 8, r: "30+ classes/term across sports + behavior." },
      ],
      "pupford-academy": [
        { c: "method", v: "recommended", s: 8, r: "Positive-reinforcement curriculum; mainstream appeal." },
        { c: "support", v: "recommended", s: 7, r: "Community + content; some live elements." },
        { c: "value", v: "recommended", s: 7, r: "Free tier + ~$9.99/mo or $99.99 lifetime." },
        { c: "variety", v: "recommended", s: 8, r: "Broad beginner-friendly catalog." },
      ],
    },
  },
  {
    slug: "durable-fetch-and-enrichment-toys",
    title: "Durable Fetch & Enrichment Toys Compared: KONG, Chuckit! & West Paw",
    summary: "Five durable enrichment toys compared on engagement, durability, and value — fetch discs, launchers, puzzle feeders, and treat dispensers.",
    category_id: toysCat.id,
    products: [
      { slug: "kong-flyer", note: "Best all-round fetch disc" },
      { slug: "kong-wubba", note: "Best squeaky fetch toy" },
      { slug: "chuckit-ultra-ball-launcher", note: "Best hands-free fetch for open spaces" },
      { slug: "chuckit-indoor-roller", note: "Best indoor fetch option" },
      { slug: "west-paw-toppl", note: "Most versatile treat dispenser" },
    ],
    criteria: [
      { key: "engagement", name: "Engagement & enrichment", weight_pct: 30, sort: 1 },
      { key: "durability", name: "Durability", weight_pct: 30, sort: 2 },
      { key: "versatility", name: "Versatility", weight_pct: 20, sort: 3 },
      { key: "value", name: "Price & value", weight_pct: 20, sort: 4 },
    ],
    results: {
      "kong-flyer": [
        { c: "engagement", v: "recommended", s: 8, r: "Aerodynamic flight + skip-and-float versatility." },
        { c: "durability", v: "recommended", s: 8, r: "Natural rubber; size up for power chewers." },
        { c: "versatility", v: "recommended", s: 9, r: "Land + water retrieves in one toy." },
        { c: "value", v: "recommended", s: 8, r: "Mid-range price for a durable disc." },
      ],
      "kong-wubba": [
        { c: "engagement", v: "recommended", s: 9, r: "Erratic bounce + squeaker keeps dogs guessing." },
        { c: "durability", v: "recommended_with_caveats", s: 6, r: "Squeaker is extractable — failure point." },
        { c: "versatility", v: "neutral", s: 6, r: "Fetch-focused; not a treat toy." },
        { c: "value", v: "recommended", s: 7, r: "Affordable durable fetch toy." },
      ],
      "chuckit-ultra-ball-launcher": [
        { c: "engagement", v: "recommended", s: 9, r: "Hands-free high-intensity fetch." },
        { c: "durability", v: "recommended_with_caveats", s: 7, r: "Launcher durable; ball chewable." },
        { c: "versatility", v: "neutral", s: 5, r: "Outdoor fetch only." },
        { c: "value", v: "recommended", s: 8, r: "Launcher + ball bundle is good value." },
      ],
      "chuckit-indoor-roller": [
        { c: "engagement", v: "recommended", s: 8, r: "Makes indoor fetch actually work." },
        { c: "durability", v: "recommended_with_caveats", s: 6, r: "Small ball chewable; needs supervision." },
        { c: "versatility", v: "recommended", s: 7, r: "Purpose-built for small spaces." },
        { c: "value", v: "recommended", s: 8, r: "Compact system at low price." },
      ],
      "west-paw-toppl": [
        { c: "engagement", v: "recommended", s: 8, r: "Treat-dispensing puzzle + slow feeder." },
        { c: "durability", v: "recommended", s: 9, r: "Zogoflex — most durable material here." },
        { c: "versatility", v: "recommended", s: 9, r: "Puzzle + feeder + floatable in one." },
        { c: "value", v: "neutral", s: 6, r: "Premium price for the material." },
      ],
    },
  },
];

let created = 0, skipped = 0;
for (const c of COMPARISONS) {
  const { data: ex } = await sb.from("comparisons").select("id").eq("slug", c.slug).maybeSingle();
  if (ex) { skipped++; continue; }
  const { data: comp, error } = await sb.from("comparisons").insert({
    slug: c.slug, title: c.title, summary: c.summary,
    pet_type_id: dog.id, primary_category_id: c.category_id, status: "draft",
  }).select("id").single();
  if (error) throw new Error(`comparison ${c.slug}: ${error.message}`);

  const prodIds = {};
  for (const [i, p] of c.products.entries()) {
    const { data: prod } = await sb.from("products").select("id").eq("slug", p.slug).single();
    prodIds[p.slug] = prod.id;
    await sb.from("comparison_products").insert({
      comparison_id: comp.id, product_id: prod.id, sort_order: i, note: p.note,
    });
  }
  const critIds = {};
  for (const cr of c.criteria) {
    const { data: row } = await sb.from("comparison_criteria").insert({
      comparison_id: comp.id, criterion_key: cr.key, name: cr.name,
      weight_pct: cr.weight_pct, sort_order: cr.sort,
    }).select("id").single();
    critIds[cr.key] = row.id;
  }
  for (const [slug, rows] of Object.entries(c.results)) {
    for (const r of rows) {
      await sb.from("comparison_results").insert({
        comparison_id: comp.id, product_id: prodIds[slug], criterion_id: critIds[r.c],
        verdict: r.v, score: r.s, rationale: r.r,
      });
    }
  }
  created++;
  console.log(`DONE ${c.slug}`);
}
console.log(`done: ${created} comparisons, ${skipped} skipped`);
