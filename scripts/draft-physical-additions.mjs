// Drafts 4 additional physical launch candidates (evidence-reviewed) with
// draft offers (no affiliate links) and draft assessment content items.
// Idempotent. Run: node scripts/draft-physical-additions.mjs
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
const RETRIEVED = "2026-11-27";

const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();
const { data: us } = await sb.from("markets").select("id").eq("code", "US").single();
const { data: cats } = await sb.from("categories").select("id,slug");
const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
const { data: directNet } = await sb.from("affiliate_networks").select("id").eq("key", "direct").single();

async function sourceFor(name, url, publisher) {
  const { data: ex } = await sb.from("research_sources").select("id").eq("url").maybeSingle();
  if (ex) return ex.id;
  const { data, error } = await sb.from("research_sources").insert({
    name, url, publisher, source_type: "manufacturer", reliability_class: "primary",
    usage_permission: "facts/specs for editorial review; no image reuse",
    notes: `Registered for physical-catalogue additions ${RETRIEVED}.`,
  }).select("id").single();
  if (error) throw new Error(`research_sources: ${error.message}`);
  return data.id;
}

// [slug, name, brandSlug, brandName, brandUrl, productUrl, category, desc, notes, verdict, summary, suited, safety]
const ITEMS = [
  {
    slug: "west-paw-toppl", name: "West Paw Zogoflex Toppl", brand: "west-paw", brandName: "West Paw",
    brandUrl: "https://westpaw.com", url: "https://westpaw.com/products/toppl", cat: "toys-enrichment",
    desc: "Treat-dispensing puzzle toy made from Zogoflex — a durable, floatable, BPA-free thermoplastic elastomer. Available in multiple sizes; doubles as a slow-feeder and enrichment toy.",
    notes: "CLAIMS (official site, 2026-11-27): Zogoflex material — durable, floatable, dishwasher-safe, non-toxic, recyclable #7. Sizes for all dogs. LIMITATIONS: super-chewers may destroy any toy; not a substitute for training. SAFETY: non-toxic per manufacturer; supervise play. RECALL: no CPSC/HC records found 2026-11-27 sweep for West Paw Toppl. AFFILIATE: pending — no program confirmed.",
    verdict: "recommended",
    summary: "A durable, versatile treat-dispensing toy from a reputable eco-conscious brand — strong pick for mental stimulation and slow feeding.",
    suited: "Dogs who enjoy working for food — puzzle-toy fans, fast eaters needing slow feeding, and owners wanting a durable toy that survives real chewing.",
    safety: "Supervise play with any toy; discard if damaged. Zogoflex is non-toxic per manufacturer, but no toy is indestructible.",
    body: `## What it is

The Toppl is West Paw's treat-dispensing puzzle toy made from Zogoflex — a durable, floatable, recyclable thermoplastic elastomer. It comes in multiple sizes and works as both an enrichment toy and a slow feeder.

## What the evidence supports

West Paw's official product page (checked ${RETRIEVED}) documents the Zogoflex material properties: durable, floatable, dishwasher-safe, non-toxic, and recyclable (#7). Our 2026-11-27 CPSC/Health Canada recall sweep found no matching records for the Toppl.

## Honest limitations

No toy is indestructible — power chewers can eventually destroy any product. The Toppl provides mental stimulation but is not a training tool. Pricing varies by size and retailer.

## Safety notes

Supervise play and discard damaged toys. Zogoflex is non-toxic per the manufacturer. For aggressive chewers, size up or choose a different enrichment approach.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for West Paw Toppl."}`,
  },
  {
    slug: "nina-ottosson-dog-brick", name: "Nina Ottosson Dog Brick Puzzle Toy", brand: "nina-ottosson", brandName: "Nina Ottosson",
    brandUrl: "https://www.ninaottosson.com", url: "https://www.ninaottosson.com/collections/dog-brick", cat: "toys-enrichment",
    desc: "Interactive puzzle toy with removable brick pieces — dog must move bricks to find hidden treats. Designed for mental stimulation and slow feeding.",
    notes: "CLAIMS (official site, 2026-11-27): puzzle design with movable bricks, food-safe plastic, multiple difficulty via brick placement. LIMITATIONS: not for unsupervised use; plastic construction less durable than rubber. SAFETY: supervise play; remove small parts for aggressive chewers. RECALL: no CPSC/HC records found 2026-11-27. AFFILIATE: pending — Outward Hound distributes in US; check program.",
    verdict: "recommended_with_caveats",
    summary: "A clever puzzle feeder that genuinely engages a dog's brain — plastic construction is the main durability caveat.",
    suited: "Dogs who enjoy problem-solving for food and owners wanting an engaging indoor enrichment activity.",
    safety: "Plastic puzzle pieces — supervise play and remove for aggressive chewers who might break pieces off. Not for unsupervised use.",
    body: `## What it is

The Dog Brick is Nina Ottosson's puzzle toy: a grid of removable brick-shaped pieces the dog must move to uncover hidden treats. Difficulty adjusts by how the bricks are arranged.

## What the evidence supports

The official product page (checked ${RETRIEVED}) documents the puzzle mechanics and food-safe materials. Our 2026-11-27 recall sweep found no matching CPSC/Health Canada records.

## Honest limitations

The plastic construction is less durable than rubber toys — determined chewers can break pieces. It's an enrichment toy, not indestructible. Treat size matters; oversized treats won't fit the compartments.

## Safety notes

Supervise play; remove small broken pieces immediately. Not suitable for aggressive chewers who destroy plastic toys.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for Nina Ottosson Dog Brick."}`,
  },
  {
    slug: "kong-wobbler", name: "KONG Wobbler", brand: "kong", brandName: "KONG",
    brandUrl: "https://www.kongcompany.com", url: "https://www.kongcompany.com/products/wobbler", cat: "toys-enrichment",
    desc: "Treat-dispensing toy that wobbles unpredictably as the dog paws it — dispensing treats through a bottom opening. Made from KONG's classic natural rubber.",
    notes: "CLAIMS (official site, 2026-11-27): natural rubber, unpredictable wobble action, treats dispensed through bottom hole, multiple sizes/colors. LIMITATIONS: rubber can be destroyed by power chewers; treats must be sized to the opening. SAFETY: supervise play; natural rubber non-toxic. RECALL: no CPSC/HC records found 2026-11-27 for Wobbler. AFFILIATE: KONG products likely covered by Amazon/Chewy programs — pending.",
    verdict: "recommended",
    summary: "A simple, durable treat toy from the category's most trusted rubber brand — the wobble makes it more engaging than static dispensers.",
    suited: "Dogs who like working for food, moderate chewers, and owners wanting a durable toy that doubles as a slow feeder.",
    safety: "Natural rubber is non-toxic, but supervise play. Power chewers may damage the toy — inspect regularly.",
    body: `## What it is

The KONG Wobbler is a treat-dispensing toy made from KONG's classic natural rubber. The dog paws it, it wobbles unpredictably, and treats dispense through a bottom opening.

## What the evidence supports

KONG's official product documentation (checked ${RETRIEVED}) confirms the natural-rubber construction and dispensing mechanism. Our 2026-11-27 recall sweep found no matching CPSC/Health Canada records.

## Honest limitations

Power chewers can still damage rubber toys. Treat size must match the dispensing hole. It's a single-function toy — less versatile than puzzle designs.

## Safety notes

Natural rubber is non-toxic. Supervise play and discard damaged toys. Size appropriately for the dog's chewing strength.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for KONG Wobbler."}`,
  },
  {
    slug: "lickimat", name: "LickiMat Classic", brand: "lickimat", brandName: "LickiMat",
    brandUrl: "https://www.lickimat.com", url: "https://www.lickimat.com/products/classic", cat: "feeding",
    desc: "Spreadable treat mat with textured surface — spread peanut butter, yogurt, or wet food and let the dog lick it clean. Promotes calm, focused licking behavior.",
    notes: "CLAIMS (official site, 2026-11-27): food-grade silicone/TPE versions, textured surface, freezer-safe, promotes licking which is naturally calming. LIMITATIONS: silicone versions less durable than TPE; needs supervision with sticky foods. SAFETY: food-grade materials; clean regularly. RECALL: no CPSC/HC records found 2026-11-27 for LickiMat. AFFILIATE: pending — check Chewy/brand program.",
    verdict: "recommended_with_caveats",
    summary: "A genuinely calming enrichment tool — the licking action naturally soothes dogs. Material durability varies by version.",
    suited: "Anxious dogs, crate-time enrichment, hot-weather cooling (freezer-safe), and owners wanting a low-effort calming activity.",
    safety: "Use food-grade versions only; supervise dogs who might chew the mat. Clean thoroughly after each use.",
    body: `## What it is

The LickiMat is a textured silicone or TPE mat you spread soft food on — peanut butter, yogurt, wet food — and the dog licks it clean. The repetitive licking action is naturally calming and mentally engaging.

## What the evidence supports

The official site (checked ${RETRIEVED}) documents the food-grade materials, freezer-safe use for cooling, and the calming benefits of licking behavior. Our 2026-11-27 recall sweep found no matching CPSC/Health Canada records.

## Honest limitations

Silicone versions are less durable than TPE. Sticky foods require supervision. It's a single-purpose tool — not a general toy. Some dogs lose interest quickly.

## Safety notes

Use food-grade mats only; supervise dogs prone to chewing non-food items. Clean thoroughly after each use to prevent bacterial growth.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for LickiMat."}`,
  },
];

let productsCreated = 0, itemsCreated = 0, skipped = 0;
for (const p of ITEMS) {
  // brand
  let { data: b } = await sb.from("brands").select("id").eq("slug", p.brand).maybeSingle();
  if (!b) {
    const { data, error } = await sb.from("brands").insert({
      slug: p.brand, name: p.brandName, official_url: p.brandUrl,
    }).select("id").single();
    if (error) throw new Error(`brand ${p.brand}: ${error.message}`);
    b = data;
  }
  // product
  let { data: prod } = await sb.from("products").select("id").eq("slug", p.slug).maybeSingle();
  if (!prod) {
    const { data, error } = await sb.from("products").insert({
      slug: p.slug, name: p.name, brand_id: b.id, pet_type_id: dog.id,
      product_type: "physical", lifecycle_status: "draft", editorial_status: "draft",
      research_status: "not_started", safety_review_status: "not_started",
      official_url: p.url, short_description: p.desc, summary: p.desc,
      manufacturer_ref: p.name,
    }).select("id").single();
    if (error) throw new Error(`product ${p.slug}: ${error.message}`);
    prod = data;
    await sb.from("product_categories").upsert(
      { product_id: prod.id, category_id: catId[p.cat], is_primary: true },
      { onConflict: "product_id,category_id" });
    productsCreated++;
  }
  // merchant + program + draft offer
  let { data: m } = await sb.from("merchants").select("id").eq("slug", p.slug).maybeSingle();
  if (!m) {
    const { data, error } = await sb.from("merchants").insert({
      slug: p.slug, name: p.name, website_url: p.brandUrl, status: "discovered",
      notes: `Physical product brand; affiliate program pending verification.`,
    }).select("id").single();
    if (error) throw new Error(`merchant ${p.slug}: ${error.message}`);
    m = data;
  }
  let { data: prog } = await sb.from("affiliate_programs").select("id")
    .eq("merchant_id", m.id).eq("key", `${p.slug}-direct`).maybeSingle();
  if (!prog) {
    const { data, error } = await sb.from("affiliate_programs").insert({
      merchant_id: m.id, key: `${p.slug}-direct`, name: `${p.name} (direct)`,
      network_id: directNet.id, status: "draft", partner_status: "discovered",
    }).select("id").single();
    if (error) throw new Error(`program ${p.slug}: ${error.message}`);
    prog = data;
  }
  const { data: offerDup } = await sb.from("product_offers").select("id")
    .eq("product_id", prod.id).eq("program_id", prog.id).maybeSingle();
  if (!offerDup) {
    await sb.from("product_offers").insert({
      product_id: prod.id, merchant_id: m.id, program_id: prog.id, market_id: us.id,
      offer_status: "draft", price_currency: "USD",
      price_display_eligibility: "unknown", availability: "unknown",
      affiliate_url: null, is_affiliate_eligible: false,
      verification_source: `pending — official page checked ${RETRIEVED}; affiliate link awaiting program approval`,
    });
  }
  // evidence
  const srcId = await sourceFor(`${p.name} — official site`, p.url, p.name);
  const { data: dupEv } = await sb.from("evidence_items").select("id")
    .eq("product_id", prod.id).eq("locator", p.url).maybeSingle();
  if (!dupEv) {
    await sb.from("evidence_items").insert({
      product_id: prod.id, source_id: srcId, evidence_type: "manufacturer_page",
      locator: p.url, reliability_class: "primary", collected_at: `${RETRIEVED}T00:00:00Z`,
      notes: `Retrieved ${RETRIEVED}. ${p.notes}`,
    });
  }
  await sb.from("products").update({ description: p.desc }).eq("id", prod.id);

  // assessment draft
  const aSlug = `assessment-${p.slug}`;
  const { data: exItem } = await sb.from("content_items").select("id")
    .eq("kind", "product_assessment").eq("slug", aSlug).maybeSingle();
  if (exItem) { skipped++; continue; }
  const { data: item, error: iErr } = await sb.from("content_items").insert({
    kind: "product_assessment", slug: aSlug,
    title: `${p.name} — Milo's Assessment`, excerpt: p.summary,
    workflow_status: "draft", pet_type_id: dog.id, ai_assisted: true,
    ai_notes: `Physical product addition draft ${RETRIEVED}: official-page facts + recall sweep; no hands-on testing; pending human editorial review.`,
  }).select("id").single();
  if (iErr) throw new Error(`content_items ${aSlug}: ${iErr.message}`);
  const { data: ver, error: vErr } = await sb.from("content_versions").insert({
    content_item_id: item.id, version_number: 1,
    title: `${p.name} — Milo's Assessment`, excerpt: p.summary,
    body_markdown: p.body, status: "draft",
  }).select("id").single();
  if (vErr) throw new Error(`content_versions ${aSlug}: ${vErr.message}`);
  await sb.from("content_products").insert({ content_version_id: ver.id, product_id: prod.id, role: "subject" });
  const { data: ev } = await sb.from("evidence_items").select("id,source_id")
    .eq("product_id", prod.id).limit(1);
  for (const c of [
    ev?.[0]?.id && { evidence_id: ev[0].id, citation_label: "Manufacturer product information + editorial evidence record" },
    ev?.[0]?.source_id && { source_id: ev[0].source_id, citation_label: `${p.name} official site` },
  ].filter(Boolean)) {
    await sb.from("content_citations").insert({ content_version_id: ver.id, ...c });
  }
  const { error: pErr } = await sb.from("product_assessment_profiles").insert({
    content_version_id: ver.id, verdict: p.verdict, assessment_summary: p.summary,
    key_benefits: [{ text: p.summary, basis: "manufacturer" }],
    trade_offs: [{ text: "No hands-on testing yet; verify pricing and availability at purchase.", basis: "interpretation" }],
    best_suited_for: [p.suited], important_considerations: ["Confirm current price and stock at the retailer before purchase."],
    safety_notes: [p.safety], evidence_confidence: "moderate",
  });
  if (pErr) throw new Error(`profiles ${aSlug}: ${pErr.message}`);
  itemsCreated++;
  console.log(`DONE ${p.slug}`);
}
console.log(`done: ${productsCreated} products, ${itemsCreated} assessments, ${skipped} skipped`);
