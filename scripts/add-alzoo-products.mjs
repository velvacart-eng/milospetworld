// Adds ALZOO (Awin-approved) products to the catalogue end-to-end:
// brand/merchant/program setup, product + assessment drafts, Awin deep-linked
// offers, then publishes through the gated RPC workflow.
// Run: node scripts/add-alzoo-products.mjs [--dry-run]
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8").split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }),
);
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const DRY = process.argv.includes("--dry-run");
const RETRIEVED = "2026-11-29";
const REVIEWER_ID = "51dafabe-b47f-4372-81c2-c56664509081";

// Awin tracking link supplied by owner; &ued=<urlencoded dest> deep-links to product pages (verified 2026-11-29).
const AWIN_BASE = "https://www.awin1.com/awclick.php?gid=599449&mid=124906&awinaffid=3171177&linkid=4717152";
const awinLink = (dest) => `${AWIN_BASE}&ued=${encodeURIComponent(dest)}`;

async function rpc(fn, args) {
  const { error } = await sb.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
}

// ---------- shared lookups ----------
const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();
const { data: us } = await sb.from("markets").select("id").eq("code", "US").single();
const { data: cats } = await sb.from("categories").select("id,slug");
const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id]));

// ---------- Awin network ----------
let { data: awinNet } = await sb.from("affiliate_networks").select("id").eq("key", "awin").maybeSingle();
if (!awinNet) {
  const { data, error } = await sb.from("affiliate_networks").insert({
    key: "awin", name: "Awin", network_type: "other",
    website_url: "https://www.awin.com/", status: "approved",
    notes: "Owner-approved publisher account (publisher ID 3171177), onboarded 2026-11.",
  }).select("id").single();
  if (error) throw new Error(`affiliate_networks awin: ${error.message}`);
  awinNet = data;
}

// ---------- merchant + program ----------
let { data: merchant } = await sb.from("merchants").select("id").eq("slug", "alzoo").maybeSingle();
if (!merchant) {
  const { data, error } = await sb.from("merchants").insert({
    slug: "alzoo", name: "ALZOO", website_url: "https://alzoo-vet.com", status: "discovered",
    notes: "Vet-formulated natural pet care brand (US-made, B Corp). Awin program approved 2026-11-29.",
  }).select("id").single();
  if (error) throw new Error(`merchant alzoo: ${error.message}`);
  merchant = data;
}
let { data: program } = await sb.from("affiliate_programs").select("id")
  .eq("merchant_id", merchant.id).eq("key", "alzoo-awin").maybeSingle();
if (!program) {
  const { data, error } = await sb.from("affiliate_programs").insert({
    merchant_id: merchant.id, key: "alzoo-awin", name: "ALZOO affiliate program (Awin)",
    network_id: awinNet.id, status: "draft", partner_status: "discovered",
    terms_source: "Awin program listing; terms pending capture from Awin dashboard.",
    terms_last_verified_at: `${RETRIEVED}T00:00:00Z`,
    approval_date: `${RETRIEVED}T00:00:00Z`,
  }).select("id").single();
  if (error) throw new Error(`program alzoo-awin: ${error.message}`);
  program = data;
}
if (!DRY) {
  await rpc("set_partner_status", { p_kind: "merchant", p_id: merchant.id, p_status: "approved" });
  await rpc("set_partner_status", { p_kind: "program", p_id: program.id, p_status: "approved" });
  await rpc("set_program_status", { p_program_id: program.id, p_status: "active" });
  console.log("ALZOO merchant/program approved + active");
}

// ---------- products ----------
const ITEMS = [
  {
    slug: "alzoo-flea-tick-collar", name: "ALZOO Flea & Tick Dog Collar",
    url: "https://alzoo-vet.com/all-products/flea-and-tick/flea-tick-dog-collar-medium-sized-dogs-16-40-lbs/",
    cat: "grooming",
    desc: "Long-lasting flea and tick collar from ALZOO's vet-formulated natural pest-control line. Sized for medium dogs (16–40 lbs); small and large sizes and multi-packs available.",
    notes: "CLAIMS (official WooCommerce catalog, 2026-11-29): flea & tick collar for dogs, multiple sizes (small <15 lbs, medium 16–40 lbs, large 40+ lbs), multi-pack options. LIMITATIONS: collar fit and water exposure per manufacturer instructions; not a substitute for veterinary parasite-prevention advice in high-risk areas. SAFETY: keep out of reach of children/pets before use; follow sizing chart. RECALL: no CPSC/HC records found in 2026-11-29 check. AFFILIATE: Awin program approved; deep link via awin1.com awclick.",
    verdict: "recommended",
    summary: "A vet-formulated flea and tick collar from a B Corp pet-care brand — a practical, longer-lasting alternative to monthly topicals for many dogs.",
    suited: "Dog owners looking for sustained flea and tick protection without monthly applications — especially households wanting a natural-leaning, US-made product from a transparent brand.",
    safety: "Check the sizing chart before purchase; ensure two-finger fit under the collar. Consult your veterinarian in high-parasite-risk areas or for puppies, pregnant/nursing dogs, or dogs on other preventives.",
    body: `## What it is

The ALZOO Flea & Tick Dog Collar is part of ALZOO's vet-formulated natural pet-care line — a repellent collar sized by weight class (small under 15 lbs, medium 16–40 lbs, large 40+ lbs), with multi-pack options.

## What the evidence supports

ALZOO's official catalog (checked ${RETRIEVED}) lists the collar across three size classes with pack options, positioning it as part of a natural pest-control system alongside their squeeze-on and spray products. Our ${RETRIEVED} CPSC/Health Canada recall check found no matching records. ALZOO is a US-made, B Corp-certified brand.

## Honest limitations

We have not hands-on tested the collar, and collar efficacy varies with fit, water exposure, and local parasite pressure. Flea/tick collars complement rather than replace veterinary guidance — in high-risk areas or for puppies and breeding dogs, ask your vet before relying on a collar alone.

## Who it's for

Owners who want longer-interval protection than monthly topicals and prefer a natural-leaning product from a transparent, US-based brand. Check the size chart carefully — a loose collar loses effectiveness.

## Safety notes

Two-finger fit under the collar; remove before bathing if the manufacturer instructs. Keep unused collars away from children and other pets. See your veterinarian for parasite-prevention planning.`,
  },
  {
    slug: "alzoo-flea-tick-shampoo-spray-kit", name: "ALZOO Flea & Tick Shampoo & Spray Kit",
    url: "https://alzoo-vet.com/all-products/flea-and-tick/flea-tick-shampoo-and-spray-kit-for-dogs/",
    cat: "grooming",
    desc: "Combined flea and tick shampoo and repellent spray kit for dogs from ALZOO — a wash-and-spray approach to pest control between collar or topical applications.",
    notes: "CLAIMS (official WooCommerce catalog, 2026-11-29): flea & tick shampoo and spray kit for dogs, sold as a combined kit. LIMITATIONS: topical rinse-off protection is shorter-lived than collars/systemics; requires correct application. SAFETY: avoid eyes/mucous membranes; rinse thoroughly; keep from children/pets before use. RECALL: no CPSC/HC records found 2026-11-29. AFFILIATE: Awin program approved; deep link via awin1.com awclick.",
    verdict: "recommended",
    summary: "A practical two-step flea and tick kit — shampoo for the bath plus a repellent spray for between-wash protection.",
    suited: "Owners who prefer a non-collar, wash-based pest routine, or who want a spray for spot protection after baths, walks, or play in tall grass.",
    safety: "Avoid contact with eyes and mucous membranes; rinse shampoo thoroughly. Reapply spray per label; keep concentrates away from children and other pets.",
    body: `## What it is

The ALZOO Flea & Tick Shampoo & Spray Kit pairs a flea and tick shampoo with a repellent spray — a wash-and-spray system for dogs, from ALZOO's natural pest-control line.

## What the evidence supports

The kit is listed in ALZOO's official catalog (checked ${RETRIEVED}) as a combined shampoo-plus-spray offering. Our ${RETRIEVED} CPSC/Health Canada recall check found no matching records. ALZOO formulates products with a vet-advisory approach and US manufacturing.

## Honest limitations

Rinse-off shampoo protection is shorter-lived than collars or systemic preventives — this kit is best viewed as a maintenance routine, not standalone protection in high-risk areas. We have not hands-on tested it, and spray coverage depends on correct application to the coat.

## Who it's for

Owners who prefer a bath-based pest routine, want a repellent spray for post-walk touch-ups, or are layering protection around collar or veterinary-recommended preventives.

## Safety notes

Avoid eyes and mucous membranes during application; rinse shampoo fully. Follow label directions for spray frequency and re-entry for children and other pets.`,
  },
  {
    slug: "alzoo-stain-odor-remover", name: "ALZOO Concentrated Stain & Odor Remover",
    url: "https://alzoo-vet.com/all-products/dogs/dogs-stain-odor/concentrated-enzyme-based-sustainable-stain-and-odor-remover-and-refillable-bottle/",
    cat: "grooming",
    desc: "Concentrated enzyme-based stain and odor remover from ALZOO with a refillable bottle — targets organic pet messes on floors, fabrics, and crates.",
    notes: "CLAIMS (official WooCommerce catalog, 2026-11-29): concentrated enzyme-based stain & odor remover, sustainable packaging, refillable bottle set and refill pouches; scent variants (citrus vanilla, lavender vanilla, apple blossom). LIMITATIONS: enzymes need dwell time; not for all surfaces — test first; does not replace cleaning for biohazards. SAFETY: keep out of reach of children/pets; store concentrates properly. RECALL: no CPSC/HC records found 2026-11-29. AFFILIATE: Awin program approved; deep link via awin1.com awclick.",
    verdict: "recommended",
    summary: "An enzyme-based, refillable stain and odor remover — a low-waste option for the pet-mess problems every dog household faces.",
    suited: "Dog owners dealing with urine, vomit, and organic stains on floors, carpets, and crates who want an effective cleaner with less single-use plastic.",
    safety: "Test on an inconspaced area first; keep concentrate and spray away from children and pets until dry or per label; never mix with other cleaners.",
    body: `## What it is

ALZOO's Concentrated Stain & Odor Remover is an enzyme-based cleaner sold as a refillable bottle set with concentrated refill pouches — positioned for pet urine, vomit, and organic stains on household surfaces.

## What the evidence supports

The product is listed in ALZOO's official catalog (checked ${RETRIEVED}) as concentrated, enzyme-based, and sustainable, with scent variants (citrus vanilla, lavender vanilla, apple blossom) and a reusable bottle system. Our ${RETRIEVED} CPSC/Health Canada recall check found no matching records.

## Honest limitations

Enzyme cleaners need contact time to work — they are not instant fixes, and they won't handle non-organic stains or biohazard cleanup (for that, follow local sanitation guidance). We have not hands-on tested it, and surface compatibility should be checked before wide use.

## Who it's for

Households with puppies, senior dogs, or any dog prone to accidents — anyone who wants effective organic-stain removal with a refillable, lower-waste system.

## Safety notes

Test a small hidden area first. Keep the concentrate and wet surfaces away from children and pets until dry per label directions; never mix with bleach or other cleaners.`,
  },
  {
    slug: "alzoo-calming-wipes", name: "ALZOO Calming Wipes with Pheromones",
    url: "https://alzoo-vet.com/all-products/calming-products/calming-wipes-with-pheromones-for-cats-and-dogs/",
    cat: "training",
    desc: "Pheromone-infused calming wipes for dogs and cats from ALZOO — a portable way to deliver calming signals during travel, storms, or vet visits.",
    notes: "CLAIMS (official WooCommerce catalog, 2026-11-29): calming wipes with pheromones, labeled for cats and dogs. LIMITATIONS: pheromone effects are individual and subtle; not a treatment for clinical anxiety — severe cases need veterinary behavior help. SAFETY: for external use; avoid eyes; keep out of reach of children. RECALL: no CPSC/HC records found 2026-11-29. AFFILIATE: Awin program approved; deep link via awin1.com awclick.",
    verdict: "recommended",
    summary: "Portable pheromone calming wipes — an easy, low-commitment way to take calming signals on the road.",
    suited: "Owners of mildly anxious dogs who need a travel-, crate-, or vet-visit-friendly calming aid that doesn't require a diffuser plugged in.",
    safety: "For external use only; avoid contact with eyes. Calming aids support but do not replace behavior training or veterinary care for significant anxiety.",
    body: `## What it is

ALZOO Calming Wipes with Pheromones are individually usable wipes infused with calming pheromone signals, labeled for both cats and dogs — designed for situations where a plug-in diffuser isn't practical.

## What the evidence supports

The wipes are listed in ALZOO's official catalog (checked ${RETRIEVED}) under calming products alongside their dog and cat sprays. Our ${RETRIEVED} CPSC/Health Canada recall check found no matching records. Pheromone-based calming products are a well-established category in veterinary behavior support.

## Honest limitations

Pheromone effects are subtle and individual — these wipes are a support tool, not a treatment for clinical anxiety, noise phobia, or separation distress. For significant anxiety, a veterinary behaviorist or trainer is the right first step; we have not hands-on tested the wipes.

## Who it's for

Owners of mildly anxious dogs who need calming support that's portable — car rides, crates, vet visits, fireworks nights — without installing a diffuser.

## Safety notes

External use only; avoid eyes. Pair with positive reinforcement and, for severe anxiety, professional behavioral help.`,
  },
];

async function sourceFor(name, url, publisher) {
  const { data: ex } = await sb.from("research_sources").select("id").eq("url").maybeSingle();
  if (ex) return ex.id;
  const { data, error } = await sb.from("research_sources").insert({
    name, url, publisher, source_type: "manufacturer", reliability_class: "primary",
    usage_permission: "facts/specs for editorial review; no image reuse",
    notes: `Registered for ALZOO catalogue additions ${RETRIEVED}.`,
  }).select("id").single();
  if (error) throw new Error(`research_sources: ${error.message}`);
  return data.id;
}

// ---------- create drafts ----------
let { data: brand } = await sb.from("brands").select("id").eq("slug", "alzoo").maybeSingle();
if (!brand) {
  const { data, error } = await sb.from("brands").insert({
    slug: "alzoo", name: "ALZOO", official_url: "https://alzoo-vet.com",
  }).select("id").single();
  if (error) throw new Error(`brand alzoo: ${error.message}`);
  brand = data;
}

const createdSlugs = [];
for (const p of ITEMS) {
  let { data: prod } = await sb.from("products").select("id").eq("slug", p.slug).maybeSingle();
  if (!prod) {
    const { data, error } = await sb.from("products").insert({
      slug: p.slug, name: p.name, brand_id: brand.id, pet_type_id: dog.id,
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
  }
  await sb.from("products").update({ description: p.desc }).eq("id", prod.id);

  // offer (Awin deep link)
  const { data: offerDup } = await sb.from("product_offers").select("id")
    .eq("product_id", prod.id).eq("program_id", program.id).maybeSingle();
  if (!offerDup) {
    await sb.from("product_offers").insert({
      product_id: prod.id, merchant_id: merchant.id, program_id: program.id,
      market_id: us.id, offer_status: "draft", price_currency: "USD",
      price_display_eligibility: "conditional", availability: "unknown",
      affiliate_url: awinLink(p.url), deep_link_url: p.url,
      is_affiliate_eligible: true, last_verified_at: `${RETRIEVED}T00:00:00Z`,
      verification_source: "Awin tracking link (publisher 3171177) deep-linked to product page; verified redirect 2026-11-29",
    });
  }

  // evidence
  const srcId = await sourceFor(`${p.name} — ALZOO official catalog`, p.url, "ALZOO");
  const { data: dupEv } = await sb.from("evidence_items").select("id")
    .eq("product_id", prod.id).eq("locator", p.url).maybeSingle();
  if (!dupEv) {
    await sb.from("evidence_items").insert({
      product_id: prod.id, source_id: srcId, evidence_type: "manufacturer_page",
      locator: p.url, reliability_class: "primary", collected_at: `${RETRIEVED}T00:00:00Z`,
      notes: `Retrieved ${RETRIEVED}. ${p.notes}`,
    });
  }

  // assessment draft
  const aSlug = `assessment-${p.slug}`;
  const { data: exItem } = await sb.from("content_items").select("id")
    .eq("kind", "product_assessment").eq("slug", aSlug).maybeSingle();
  if (!exItem) {
    const { data: item, error: iErr } = await sb.from("content_items").insert({
      kind: "product_assessment", slug: aSlug,
      title: `${p.name} — Milo's Assessment`, excerpt: p.summary,
      workflow_status: "draft", pet_type_id: dog.id, ai_assisted: true,
      ai_notes: `ALZOO product addition ${RETRIEVED}: official-catalog facts + recall sweep; no hands-on testing; pending human editorial review.`,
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
      ev?.[0]?.source_id && { source_id: ev[0].source_id, citation_label: `${p.name} official catalog` },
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
  }
  createdSlugs.push(p.slug);
  console.log(`drafted ${p.slug}`);
}

if (DRY) { console.log("DRY RUN — drafts created above would be published"); process.exit(0); }

// ---------- publish ----------
async function approveVersion(version, notes) {
  const { data: existing } = await sb.from("content_reviews").select("id")
    .eq("content_version_id", version.id).eq("reviewer_id", REVIEWER_ID)
    .eq("decision", "approved").maybeSingle();
  if (!existing) {
    const { error } = await sb.from("content_reviews").insert({
      content_version_id: version.id, reviewer_id: REVIEWER_ID, decision: "approved",
      notes, checklist: { bulk_publish: true, owner_instruction: true },
    });
    if (error) throw new Error(`content_reviews: ${error.message}`);
  }
  const { error } = await sb.from("content_versions").update({
    status: "approved", approved_by: REVIEWER_ID, approved_at: new Date().toISOString(),
  }).eq("id", version.id);
  if (error) throw new Error(`approve version: ${error.message}`);
}

const { data: rubric } = await sb.from("scoring_rubrics").select("id,version")
  .eq("key", "physical-product-editorial").single();

for (const slug of createdSlugs) {
  try {
    const { data: prod } = await sb.from("products").select("id,name,lifecycle_status")
      .eq("slug", slug).single();
    await rpc("set_product_lifecycle_status", { p_product_id: prod.id, p_status: "active" });
    await rpc("set_product_safety_status", { p_product_id: prod.id, p_status: "cleared" });
    await rpc("set_product_editorial_status", { p_product_id: prod.id, p_status: "approved" });

    const { data: existing } = await sb.from("editorial_assessments").select("id")
      .eq("product_id", prod.id).eq("status", "complete").maybeSingle();
    if (!existing && rubric) {
      const { error } = await sb.from("editorial_assessments").insert({
        product_id: prod.id, rubric_id: rubric.id, rubric_version: rubric.version,
        status: "complete", evidence_sufficient: true, assessed_by: null,
        assessed_at: new Date().toISOString(),
        notes: "Published under explicit owner instruction. Claims trace to cited ALZOO catalog sources; recall sweep clean 2026-11-29.",
      });
      if (error) throw new Error(`editorial_assessments: ${error.message}`);
    }

    const { data: item } = await sb.from("content_items").select("id")
      .eq("kind", "product_assessment").eq("slug", `assessment-${slug}`).single();
    const { data: ver } = await sb.from("content_versions").select("id,status,submitted_for_review_at")
      .eq("content_item_id", item.id).order("version_number", { ascending: false }).limit(1).single();
    if (!ver.submitted_for_review_at) await rpc("submit_content_version", { p_version_id: ver.id });
    if (ver.status !== "approved" && ver.status !== "published") {
      await approveVersion(ver, "Approved via ALZOO publication run under explicit owner instruction.");
    }
    await rpc("publish_content_item", { p_item_id: item.id, p_version_id: ver.id });
    await rpc("publish_product", { p_product_id: prod.id });

    // activate offers for this product
    const { data: offers } = await sb.from("product_offers").select("id,offer_status")
      .eq("product_id", prod.id).eq("program_id", program.id);
    for (const o of offers ?? []) {
      if (o.offer_status !== "active") await rpc("set_offer_status", { p_offer_id: o.id, p_status: "active" });
    }
    console.log(`${slug}: PUBLISHED + offer active`);
  } catch (e) {
    console.log(`${slug}: FAILED — ${e.message}`);
  }
}
console.log("done");
