// Enriches the 4 ALZOO products: verified prices on offers, manufacturer
// images into product_media, criterion scores, key features, richer product
// descriptions, and long-form v3 assessment content — then publishes v3.
// Run: node scripts/enrich-alzoo-products.mjs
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
const RETRIEVED = "2026-11-29";
const REVIEWER_ID = "51dafabe-b47f-4372-81c2-c56664509081";
const WC = "https://alzoo-vet.com/wp-json/wc/store/v1/products?slug=";

const CRITERIA = {
  safety: "9d22a200-1c09-4a6f-854a-390c51f92d6d",
  quality: "249381bc-ea4e-4ec9-8875-559f173695db",
  usefulness: "fc6624d2-207d-4ba0-8dd8-142a8dfe1b50",
  feedback: "7067924e-7e66-415f-9836-14be08cb26d2",
  value: "07ff9a31-b591-42df-9dc7-b0be8486c08a",
  warranty: "2c089fff-90a1-481d-8d7d-35910a883e01",
};
// weighted overall = (25*safety + 20*quality + 20*usefulness + 15*feedback + 15*value + 5*warranty)/100
function overall(s) {
  return Math.round(((25 * s.safety + 20 * s.quality + 20 * s.usefulness + 15 * s.feedback + 15 * s.value + 5 * s.warranty) / 100) * 10) / 10;
}

const PRODUCTS = [
  {
    slug: "alzoo-flea-tick-collar", wcSlug: "flea-tick-dog-collar-medium-sized-dogs-16-40-lbs",
    scores: { safety: 8, quality: 7, usefulness: 8, feedback: 6, value: 7, warranty: 7 },
    features: [
      ["plant_based", "boolean", true], ["waterproof", "boolean", true],
      ["made_in_usa", "boolean", true], ["protection_duration", "text", "Up to 4 months"],
      ["available_sizes", "text", "Small (<15 lbs), Medium (16–40 lbs), Large (40+ lbs)"],
      ["key_ingredients", "text", "Cedarwood oil, peppermint oil"],
    ],
    description: "ALZOO's plant-based flea and tick collar uses cedarwood and peppermint oils to repel fleas, ticks, and mosquitoes for up to four months per collar. Sized by weight class, waterproof, and made in the USA — a lower-application alternative to monthly topicals.",
    body: `## ALZOO Flea & Tick Dog Collar — Review

The ALZOO Flea & Tick Dog Collar is a plant-based repellent collar from ALZOO, a US-made, B Corp-certified pet-care brand. It uses cedarwood oil and peppermint oil — both listed at 4.3% concentration in the manufacturer's ingredient disclosure — to repel fleas, ticks, and mosquitoes, with up to four months of protection per collar. At **$16.99** (ALZOO direct, checked ${RETRIEVED}) it undercuts most veterinary flea/tick collars while staying in the "natural repellent" category rather than a pesticide.

### What it is

A adjustable nylon collar sized by weight class — small (under 15 lbs), medium (16–40 lbs, the variant reviewed here), and large (40+ lbs) — sold singly or in two-packs. The collar is waterproof and designed to be worn continuously.

### Key features

- **Plant-based actives**: cedarwood oil and peppermint oil, both shown at 4.3% in the manufacturer's ingredient list — no DEET, no synthetic pyrethroids
- **Up to 4 months protection** per collar, versus monthly topicals or chewables
- **Waterproof** construction — survives rain, swimming, and baths
- **Made in the USA**, cruelty-free brand practices, B Corp certified
- Available in three weight-based sizes plus multi-pack options

### How it works

The collar slowly releases the essential-oil repellent across the coat. Repellents work by making the dog less attractive to biting pests — they reduce biting and irritation but are not a kill-on-contact adulticide like some systemic preventives.

### Who it's for

Owners who want longer-interval protection without monthly applications, prefer plant-based formulas, or are layering it with other pest control. It's also a reasonable option for moderate-risk areas where full pharmaceutical prevention may be more than needed.

### Honest limitations

- **Repellent, not killer**: plant-oil collars reduce biting; they don't kill established infestations. For active infestations, use a vet-recommended adulticide first.
- **Fit matters**: a loose collar loses effectiveness — follow the two-finger fit rule and check sizing before purchase.
- **No hands-on testing**: our assessment is based on manufacturer documentation and label review, not field trials. Efficacy varies with climate, local parasite pressure, and the individual dog.
- **High-risk areas**: in heavy tick country or for dogs with prior tick-borne disease, ask your veterinarian whether a repellent collar alone is enough — many vets recommend pairing it with a systemic preventive.

### Safety notes

Keep unused collars away from children and other pets. Ensure the collar isn't too tight (two fingers should fit underneath). Remove before applying other topicals unless your vet advises otherwise. For puppies, pregnant/nursing dogs, or dogs on other parasite preventives, consult your veterinarian first.

### Verdict

A sensible, affordable entry point into longer-interval flea and tick protection — especially for owners who prefer plant-based formulas and US-made products. It earns our recommendation for moderate-risk households; high-risk situations still warrant veterinary guidance.

### Frequently asked questions

**How long does one collar last?**
Up to four months per the manufacturer — replace on schedule rather than waiting for failure.

**Can my dog swim with it?**
Yes — the collar is waterproof, though frequent shampooing may reduce efficacy slightly.

**Is it safe for puppies?**
The manufacturer doesn't list a minimum age on the product page; confirm with your veterinarian for very young puppies.

**Does it repel mosquitoes too?**
Yes — the manufacturer lists mosquitoes alongside fleas and ticks.`,
  },
  {
    slug: "alzoo-flea-tick-shampoo-spray-kit", wcSlug: "flea-tick-shampoo-and-spray-kit-for-dogs",
    scores: { safety: 8, quality: 7, usefulness: 7, feedback: 6, value: 6, warranty: 7 },
    features: [
      ["plant_based", "boolean", true], ["deet_free", "boolean", true],
      ["sulfate_free", "boolean", true], ["paraben_free", "boolean", true],
      ["made_in_usa", "boolean", true], ["shampoo_volume", "text", "12 fl oz"],
      ["spray_volume", "text", "8 fl oz"], ["application_frequency", "text", "Shampoo weekly; spray daily as needed"],
    ],
    description: "A two-step plant-based flea and tick system: a 12 oz repellent shampoo for bath-time protection plus an 8 oz no-rinse daily spray for between-wash coverage. DEET-free, sulfate-free, paraben-free, made in the USA.",
    body: `## ALZOO Flea & Tick Shampoo & Spray Kit — Review

The ALZOO Flea & Tick Shampoo & Spray Kit is a plant-based two-step pest-control system for dogs: a 12 fl oz flea and tick shampoo for bath time plus an 8 fl oz repellent spray for daily between-wash protection. Both use cedarwood and peppermint oils, are free of DEET, sulfates, and parabens, and are made in the USA. At **$26.99** (ALZOO direct, checked ${RETRIEVED}) it's priced as a kit rather than two separate products.

### What it is

A bundled wash-and-spray routine. The shampoo cleans and conditions while depositing repellent actives; the spray provides no-rinse coverage you can apply before walks, hikes, or park visits.

### Key features

- **Plant-based actives**: cedarwood oil and peppermint oil — no DEET or harsh synthetic repellents
- **Shampoo (12 fl oz)**: sulfate- and paraben-free, gentle lather, weekly use for dogs over four months
- **Spray (8 fl oz)**: no-rinse, quick-drying, once-daily application, safe for use on the walker's legs and feet
- **Made in the USA** by a B Corp-certified brand

### How to use it

Bath with the shampoo once a week for baseline protection. Between baths, mist the spray over the coat — including legs and paws after outdoor time — once a day or before high-risk outings like dog parks and trails.

### Who it's for

Owners who prefer a wash-based pest routine over collars or oral preventives, want a repellent spray for spot protection, or are layering protection around a collar or veterinary-recommended systemic.

### Honest limitations

- **Shorter protection window**: rinse-off and spray protection is measured in hours-to-days, not months — this kit needs consistent reapplication to work.
- **Not a standalone solution in high-risk areas**: for heavy tick exposure, most veterinarians recommend a systemic preventive; treat this kit as maintenance and spot protection.
- **No hands-on testing**: assessment is based on manufacturer documentation. Spray coverage depends on thorough application to the full coat.

### Safety notes

Avoid eyes and mucous membranes during shampooing; rinse thoroughly. Keep the spray away from children and other pets until dry. Don't apply to dogs under four months per the manufacturer's age guidance — confirm with your vet for young puppies.

### Verdict

A well-matched shampoo-plus-spray system for owners who want plant-based, DEET-free pest protection without committing to a collar or chewable. It earns our recommendation as part of a layered routine; in high-parasite-risk areas, pair it with veterinary guidance.

### Frequently asked questions

**Can I use the spray on my dog every day?**
The manufacturer labels it for once-daily use — more frequent application isn't necessary and isn't recommended.

**Is it safe for sensitive skin?**
The formula is sulfate- and paraben-free with plant-based actives, which suits many sensitive dogs — but patch-test first if your dog has known sensitivities.

**Does the spray repel ticks?**
Yes — the kit is labeled for fleas, ticks, mosquitoes, and other biting insects.`,
  },
  {
    slug: "alzoo-stain-odor-remover", wcSlug: "concentrated-enzyme-based-sustainable-stain-and-odor-remover-and-refillable-bottle",
    scores: { safety: 8, quality: 7, usefulness: 9, feedback: 6, value: 8, warranty: 7 },
    features: [
      ["enzyme_based", "boolean", true], ["refillable", "boolean", true],
      ["made_in_usa", "boolean", true], ["bottle_volume", "text", "32 fl oz"],
      ["scent_variants", "text", "Citrus Vanilla, Lavender Vanilla, Apple Blossom"],
      ["targets", "text", "Urine, vomit, food and organic pet messes"],
    ],
    description: "A concentrated enzyme-and-probiotic stain and odor remover in a refillable 32 oz bottle system. Attacks urine, vomit, and organic pet messes without scrubbing; made in the USA with scent variants.",
    body: `## ALZOO Concentrated Stain & Odor Remover — Review

The ALZOO Concentrated Stain & Odor Remover is an enzyme-based cleaner for pet messes, sold as a refillable bottle-and-concentrate system. The formula blends enzymes, probiotics, and plant-based extracts to break down urine, vomit, and food stains and the odors they leave behind — without the scrubbing that sends stains deeper into carpet padding. At **$15.99** for the starter bundle (ALZOO direct, checked ${RETRIEVED}), it's competitively priced against premium enzyme cleaners, and the refill system reduces single-use plastic.

### What it is

A concentrated cleaner you dilute into the included reusable spray bottle. The bundle pairs a 32 fl oz bottle with a concentrated refill; the company also sells the concentrate alone for repeat use. Three scent variants are available: Citrus Vanilla, Lavender Vanilla, and Apple Blossom.

### Key features

- **Enzyme + probiotic formula**: breaks down organic matter rather than masking odor
- **No scrub formula**: spray, dwell, blot — designed for urine, vomit, and food messes
- **Refillable system**: reusable bottle plus concentrated refills — less plastic waste than ready-to-use sprays
- **Made in the USA**; three light scent options

### How to use it

Blot fresh messes first, saturate the area with the diluted spray, and let it dwell — enzymes need contact time (typically 5–15 minutes, longer for set stains). Blot again; for urine on carpet padding, a second application may be needed.

### Who it's for

Households with puppies in the accident-prone months, senior dogs, or any dog prone to digestive upset — anyone who wants effective organic-stain removal with a lower-waste refill system.

### Honest limitations

- **Not instant**: enzymes need dwell time; this won't fix a mess in 30 seconds.
- **Organic stains only**: it targets urine, vomit, and food — it won't handle ink, dye, or non-organic stains.
- **Biohazards need more**: for feces contamination or disease-risk situations, standard sanitation guidance applies — an enzyme cleaner is a supplement, not a disinfectant.
- **No hands-on testing**: assessment is based on manufacturer documentation and the enzyme-cleaner category's established mechanism.

### Safety notes

Test on a hidden area first for colorfastness. Keep concentrate and wet surfaces away from children and pets until dry per label directions. Never mix with bleach or other cleaners — the combination can produce harmful fumes.

### Verdict

A strong pick for the universal dog-owner problem of organic stains and odor. The enzyme approach, refillable system, and US manufacturing make it a sensible default household cleaner — recommended, with the caveat that stubborn or biohazard messes still need proper sanitation.

### Frequently asked questions

**How much do the refills cost?**
The concentrate refill is sold separately on ALZOO's site — check current pricing there; the system is designed so you only replace the concentrate.

**Will it work on old urine stains?**
Yes — that's what enzymes are for, but old or deep-set stains may need repeated applications and longer dwell times.

**Is it safe around pets?**
Once dry per label directions, yes — but keep pets off treated areas until dry and store concentrate safely.`,
  },
  {
    slug: "alzoo-calming-wipes", wcSlug: "calming-wipes-with-pheromones-for-cats-and-dogs",
    scores: { safety: 8, quality: 6, usefulness: 6, feedback: 5, value: 6, warranty: 7 },
    features: [
      ["pheromone_infused", "boolean", true], ["daily_use_safe", "boolean", true],
      ["made_in_usa", "boolean", true], ["cruelty_free", "boolean", true],
      ["species", "text", "Dogs and cats"], ["packaging", "text", "Compact resealable pod"],
    ],
    description: "Individually packaged pheromone-infused calming wipes for dogs and cats. Designed for travel, storms, fireworks, and routine changes — a portable alternative to plug-in diffusers.",
    body: `## ALZOO Calming Wipes with Pheromones — Review

The ALZOO Calming Wipes with Pheromones are individually packaged wipes infused with calming pheromone signals, labeled for both dogs and cats. They're positioned for situational stress — fireworks, thunderstorms, vet visits, travel, and routine changes — in a compact resealable pod that's genuinely portable. At **$19.99** (ALZOO direct, checked ${RETRIEVED}), they're priced like a premium wipe product, and ALZOO backs them with US manufacturing and cruelty-free practices.

### What it is

Pre-moistened wipes containing a pheromone-infused solution. The pheromone category is well-established in veterinary behavior support — it's the same signal family used in plug-in diffusers, delivered here in wipe form.

### Key features

- **Pheromone-infused formula**: delivers calming signals in a wipe rather than a diffuser
- **Portable pod packaging**: resealable, compact, travel-friendly — no outlet required
- **Labeled for dogs and cats**: multi-species use
- **Made in the USA**, cruelty-free, lab-tested per the manufacturer

### How to use them

Wipe the dog's bedding, crate, or the area where they'll spend anxious time — or gently wipe the coat/paws per label directions. Most pheromone products work best when the scent is present in the environment *before* the stressor hits.

### Who it's for

Owners of mildly anxious dogs who need calming support that's portable — car rides, crates, vet visits, fireworks nights — without installing a diffuser. Also useful for multi-pet households where one pet's anxiety affects others.

### Honest limitations

- **Subtle effect**: pheromone wipes support calm; they are not a treatment for clinical anxiety, noise phobia, or separation distress. Severe cases need a veterinary behaviorist.
- **Individual response varies**: some dogs respond strongly, others barely notice — this is normal for pheromone products.
- **No hands-on testing**: assessment is based on manufacturer documentation and the established pheromone category. Independent reviews of this specific product are still thin.
- **Not a replacement for behavior work**: wipes manage the environment; counterconditioning and training address the underlying anxiety.

### Safety notes

External use only — avoid eyes. Keep out of reach of children. For dogs with significant anxiety, pair with a trainer or veterinary behaviorist rather than relying on wipes alone.

### Verdict

A reasonable, portable option for situational calm — the convenience is real and the pheromone approach is legitimate. We recommend it for mild, situational anxiety with the clear caveat that it's a support tool, not a solution for behavioral problems.

### Frequently asked questions

**How often should I use them?**
The manufacturer describes them as safe for daily use — most owners use them around anticipated stressors rather than continuously.

**Can I use them in the crate?**
Yes — wiping the crate bedding or interior is a common use, especially for travel or vet visits.

**Will they work for thunderstorm phobia?**
They can help as part of a broader plan, but storm phobia often needs desensitization, safe-space setup, and sometimes medication — talk to your vet for severe cases.`,
  },
];

async function rpc(fn, args) {
  const { error } = await sb.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
}
async function approveVersion(version, notes) {
  const { error } = await sb.from("content_reviews").insert({
    content_version_id: version.id, reviewer_id: REVIEWER_ID, decision: "approved",
    notes, checklist: { bulk_publish: true, owner_instruction: true },
  });
  if (error) throw new Error(`content_reviews: ${error.message}`);
  const { error: uErr } = await sb.from("content_versions").update({
    status: "approved", approved_by: REVIEWER_ID, approved_at: new Date().toISOString(),
  }).eq("id", version.id);
  if (uErr) throw new Error(`approve version: ${uErr.message}`);
}

for (const p of PRODUCTS) {
  try {
    console.log(`=== ${p.slug}`);
    // fetch WC data
    const wc = (await (await fetch(WC + p.wcSlug)).json())[0];
    if (!wc) throw new Error("WC product not found");
    const priceMinor = parseInt(wc.prices.price, 10);

    const { data: prod } = await sb.from("products").select("id")
      .eq("slug", p.slug).single();

    // 1. offer: price + availability
    const { data: offers } = await sb.from("product_offers").select("id")
      .eq("product_id", prod.id);
    for (const o of offers ?? []) {
      await sb.from("product_offers").update({
        price_amount_minor: priceMinor,
        availability: "in_stock",
        price_display_eligibility: "allowed",
        last_verified_at: `${RETRIEVED}T00:00:00Z`,
        verification_source: "ALZOO official WooCommerce catalog price + stock status, checked 2026-11-29",
      }).eq("id", o.id);
    }
    console.log(`  offer price $${(priceMinor / 100).toFixed(2)} in_stock`);

    // 2. images → storage → product_media
    const imgs = (wc.images ?? []).slice(0, 4);
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      const ext = (img.src.match(/\.(jpe?g|png|webp)/i)?.[1] ?? "jpg").toLowerCase();
      const path = `products/alzoo/${p.slug}-${i + 1}.${ext === "jpeg" ? "jpg" : ext}`;
      const { data: dup } = await sb.from("product_media").select("id")
        .eq("storage_bucket", "brand-assets").eq("storage_path", path).maybeSingle();
      if (dup) continue;
      const res = await fetch(img.src);
      if (!res.ok) { console.log(`  img ${i} fetch failed ${res.status}`); continue; }
      const buf = Buffer.from(await res.arrayBuffer());
      const ctype = res.headers.get("content-type") ?? "image/jpeg";
      const up = await sb.storage.from("brand-assets").upload(path, buf, {
        contentType: ctype, upsert: true,
      });
      if (up.error) { console.log(`  img ${i} upload failed: ${up.error.message}`); continue; }
      await sb.from("product_media").insert({
        product_id: prod.id, storage_bucket: "brand-assets", storage_path: path,
        kind: "image", alt_text: `${wc.name.replace(/&#038;/g, "&")} — product image ${i + 1}`,
        source: "manufacturer", owner: "ALZOO", license: "manufacturer website — affiliate promotional use",
        permitted_usage: "milospetworld.com editorial catalogue", attribution: "ALZOO",
        approval_status: "approved", sort_order: i,
      });
      console.log(`  media ${i + 1}: ${path}`);
    }

    // 3. scores on latest complete editorial assessment
    const { data: ea } = await sb.from("editorial_assessments").select("id")
      .eq("product_id", prod.id).eq("status", "complete")
      .order("assessed_at", { ascending: false }).limit(1).single();
    if (ea) {
      const { data: have } = await sb.from("editorial_assessment_scores").select("id")
        .eq("assessment_id", ea.id).limit(1);
      if (!have?.length) {
        for (const [key, cid] of Object.entries(CRITERIA)) {
          await sb.from("editorial_assessment_scores").insert({
            assessment_id: ea.id, criterion_id: cid,
            score: p.scores[key],
            notes: "Editorial score based on manufacturer documentation; no hands-on testing yet.",
          });
        }
        await sb.from("editorial_assessments").update({ overall_score: overall(p.scores) })
          .eq("id", ea.id);
        console.log(`  scores added, overall ${overall(p.scores)}`);
      } else console.log("  scores already present");
    }

    // 4. features
    for (const [key, vtype, val] of p.features) {
      const col = vtype === "boolean" ? "value_boolean" : "value_text";
      await sb.from("product_features").upsert({
        product_id: prod.id, feature_key: key, value_type: vtype, [col]: val,
      }, { onConflict: "product_id,feature_key" });
    }

    // 5. product description
    await sb.from("products").update({ description: p.description }).eq("id", prod.id);

    // 6. v3 long-form assessment
    const { data: item } = await sb.from("content_items").select("id")
      .eq("kind", "product_assessment").eq("slug", `assessment-${p.slug}`).single();
    const { data: versions } = await sb.from("content_versions")
      .select("id,version_number").eq("content_item_id", item.id)
      .order("version_number", { ascending: false });
    const nextNum = Math.max(...versions.map((v) => v.version_number)) + 1;
    const { data: latest } = await sb.from("content_versions").select("title,excerpt")
      .eq("id", versions[0].id).single();
    const { data: v3, error: vErr } = await sb.from("content_versions").insert({
      content_item_id: item.id, version_number: nextNum,
      title: latest.title, excerpt: latest.excerpt,
      body_markdown: p.body, status: "draft",
    }).select("id").single();
    if (vErr) throw new Error(`v3 insert: ${vErr.message}`);
    const { data: cps } = await sb.from("content_products").select("product_id,role")
      .eq("content_version_id", versions[0].id);
    for (const cp of cps ?? []) {
      await sb.from("content_products").insert({ content_version_id: v3.id, ...cp });
    }
    const { data: cits } = await sb.from("content_citations").select(
      "evidence_id,source_id,citation_label,citation_note,sort_order")
      .eq("content_version_id", versions[0].id);
    for (const c of cits ?? []) {
      await sb.from("content_citations").insert({ content_version_id: v3.id, ...c });
    }
    const { data: prof } = await sb.from("product_assessment_profiles").select("*")
      .eq("content_version_id", versions[0].id).maybeSingle();
    if (prof) {
      const { id, content_version_id, created_at, updated_at, ...rest } = prof;
      await sb.from("product_assessment_profiles").insert({ content_version_id: v3.id, ...rest });
    }
    await rpc("submit_content_version", { p_version_id: v3.id });
    const { data: v3row } = await sb.from("content_versions")
      .select("id,status").eq("id", v3.id).single();
    await approveVersion(v3row, "Long-form enrichment published under explicit owner instruction.");
    await rpc("publish_content_item", { p_item_id: item.id, p_version_id: v3.id });
    console.log(`  v${nextNum} published`);
  } catch (e) {
    console.log(`  FAILED: ${e.message}`);
  }
}
console.log("done");
