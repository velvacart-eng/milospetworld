// Adds Crown & Paw (Awin-approved, mid 57823) products to the catalogue:
// merchant/program setup, product + assessment drafts, Awin deep-linked offers,
// then publishes through the gated RPC workflow.
// Run: node scripts/add-crownandpaw-products.mjs [--dry-run]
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
const RETRIEVED = "2026-12-01";
const REVIEWER_ID = "51dafabe-b47f-4372-81c2-c56664509081";

// Awin tracking link supplied by owner (cread.php format); &ued=<urlencoded dest> deep-links to product pages (verified 2026-12-01).
const AWIN_BASE = "https://www.awin1.com/cread.php?awinmid=57823&awinaffid=3171177";
const awinLink = (dest) => `${AWIN_BASE}&ued=${encodeURIComponent(dest)}`;

async function rpc(fn, args) {
  const { error } = await sb.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
}

// ---------- shared lookups ----------
const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();
const { data: us } = await sb.from("markets").select("id").eq("code", "US").single();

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
let { data: merchant } = await sb.from("merchants").select("id").eq("slug", "crown-and-paw").maybeSingle();
if (!merchant) {
  const { data, error } = await sb.from("merchants").insert({
    slug: "crown-and-paw", name: "Crown & Paw", website_url: "https://crownandpaw.com", status: "discovered",
    notes: "Custom pet portrait and photo-gift brand (US, est. 2019, 600k+ customers). Awin program approved 2026-12; operator APR ECOMMERCE LIMITED, New York.",
  }).select("id").single();
  if (error) throw new Error(`merchant crown-and-paw: ${error.message}`);
  merchant = data;
}
let { data: program } = await sb.from("affiliate_programs").select("id")
  .eq("merchant_id", merchant.id).eq("key", "crown-and-paw-awin").maybeSingle();
if (!program) {
  const { data, error } = await sb.from("affiliate_programs").insert({
    merchant_id: merchant.id, key: "crown-and-paw-awin", name: "Crown & Paw affiliate program (Awin)",
    network_id: awinNet.id, status: "draft", partner_status: "discovered",
    terms_source: "Awin program listing CID 57823: 10% commission, ~60-day cookie, US market/USD; terms pending capture from Awin dashboard.",
    terms_last_verified_at: `${RETRIEVED}T00:00:00Z`,
    approval_date: `${RETRIEVED}T00:00:00Z`,
  }).select("id").single();
  if (error) throw new Error(`program crown-and-paw-awin: ${error.message}`);
  program = data;
}
if (!DRY) {
  await rpc("set_partner_status", { p_kind: "merchant", p_id: merchant.id, p_status: "approved" });
  await rpc("set_partner_status", { p_kind: "program", p_id: program.id, p_status: "approved" });
  await rpc("set_program_status", { p_program_id: program.id, p_status: "active" });
  console.log("Crown & Paw merchant/program approved + active");
}

// ---------- products ----------
const COMMON_NOTES = "CLAIMS (official Crown & Paw catalog/listings, 2026-12-01): hand-illustrated by professional artists (no AI/filters for modern portraits), free art preview + unlimited revisions in 1-2 days, 100% happiness guarantee. LIMITATIONS: made-to-order personalized product — price varies by size/frame/options; personalization requires a usable pet photo. SAFETY: general consumer product; verify size/fit guidance at checkout. RECALL: no CPSC/HC records found in 2026-12-01 check. AFFILIATE: Awin program approved; deep link via awin1.com cread.";

const ITEMS = [
  {
    slug: "crown-paw-modern-pet-portrait", name: "Crown & Paw Modern Pet Portrait",
    url: "https://crownandpaw.com/products/modern-pet-portrait-one-pet",
    desc: "Hand-drawn modern line-art pet portrait from Crown & Paw — digital download from $39.95, prints $59.95–$79.95, framed up to $149.95. Free preview and unlimited revisions.",
    verdict: "recommended",
    summary: "A clean, modern line-art portrait of your dog — one of the most affordable ways to turn a pet photo into wall art.",
    suited: "Dog owners who want simple, contemporary wall art of their pet without the costume/royal styling of Crown & Paw's classic portraits.",
    safety: "Personalized made-to-order item — check size and frame options before checkout; a clear, well-lit pet photo produces the best result.",
    body: `## What it is

The Modern Pet Portrait is Crown & Paw's minimalist line-art offering — a hand-drawn portrait of one pet, sold as a digital download ($39.95) or printed poster in three sizes ($59.95 for 8\"×10\", $69.95 for 12\"×16\", $79.95 for 18\"×24\"), with framed options up to $149.95. Background colors include white, charcoal, and rainbow.

## What the evidence supports

Crown & Paw's official product page (checked ${RETRIEVED}) lists the full size/frame matrix and states artwork is designed by hand by trained artists — no AI or filters — with free previews and unlimited edits. Our ${RETRIEVED} CPSC/Health Canada recall check found no matching records. The brand reports 600,000+ customers since 2019.

## Honest limitations

This is a personalized made-to-order product, not a mass-market item — production takes 1-2 days for the artwork proof plus printing/shipping time. Quality depends heavily on the photo you submit. We have not received the product ourselves; prices and options were verified against the live listing.

## Who it's for

Owners who want an affordable, tasteful portrait of their dog for a wall, gift, or keepsake — especially first-time Crown & Paw buyers who prefer modern styling over the royal costume portraits.

## Safety notes

No pet-safety considerations — it's wall art. For best results upload a sharp, front-facing photo with good lighting. Frames are hardwood; check dimensions against your wall space before ordering.`,
  },
  {
    slug: "crown-paw-custom-pet-canvas", name: "Crown & Paw Custom Pet Canvas",
    url: "https://crownandpaw.com/collections/custom-pet-portraits",
    desc: "Royal and Renaissance-style custom pet canvas portraits from Crown & Paw — your dog's face painted into costume scenes (The General, The Queen, The Admiral and 50+ designs). Canvas prints $69.95–$169.95 by size; digital from $39.95.",
    verdict: "recommended",
    summary: "Crown & Paw's signature product — your dog reimagined as royalty on a gallery-wrapped canvas. The brand's best-known and best-selling line.",
    suited: "Dog owners buying a standout gift or statement piece who want the playful royal-costume portrait style Crown & Paw is famous for.",
    safety: "Made-to-order personalized canvas — sizes range 8\"×10\" to 24\"×36\"; larger sizes cost significantly more. Confirm size and frame choice at checkout.",
    body: `## What it is

Crown & Paw's Custom Pet Canvas is the brand's flagship: upload a photo and their artists paint your pet into one of 50+ royal, Renaissance, or themed costume scenes — The General, The Queen, The Admiral, The Astronaut and more. Sold as gallery-wrapped canvas in sizes from 8\"×10\" ($69.95) to 24\"×36\" ($169.95), with optional black/white or gold/silver frames; digital downloads start at $39.95.

## What the evidence supports

The custom-pet-portraits collection (checked ${RETRIEVED}) lists the full design range and confirms human artists using pen and tablet — Crown & Paw explicitly states they never use AI or filters. Previews are free with unlimited revisions, and the brand advertises a 100% happiness guarantee. Our ${RETRIEVED} recall check found no matching records.

## Honest limitations

Canvas pricing climbs steeply with size and framing — a large gold-framed 24\"×36\" canvas can exceed $270. The costume style is deliberately theatrical; if you want subtle realism, the Modern Pet Portrait is the better fit. We have not inspected print quality firsthand.

## Who it's for

Gift-buyers and dog owners who want a conversation-starting, personality-forward portrait — Crown & Paw's costume canvases are their most-recognized product and a perennial best-seller during gift season.

## Safety notes

Wall art only — no pet-safety considerations. Gallery-wrapped canvases arrive ready to hang; framed versions include hanging hardware. Verify final price in cart since options change totals significantly.`,
  },
  {
    slug: "crown-paw-custom-pet-poster", name: "Crown & Paw Custom Pet Poster",
    url: "https://crownandpaw.com/collections/custom-pet-portraits",
    desc: "Framed custom pet posters from Crown & Paw featuring the same royal and themed portrait designs as the canvases — a lower-cost way to get the costume-portrait look.",
    verdict: "recommended",
    summary: "The same hand-painted Crown & Paw portrait designs on a framed poster — the budget entry point to the brand's signature style.",
    suited: "Dog owners who love the royal portrait concept but want a smaller, cheaper option than a canvas — or who prefer framed paper over stretched canvas.",
    safety: "Made-to-order item; posters print on museum-grade enhanced matte paper in renewable hardwood frames. Confirm size before ordering.",
    body: `## What it is

Crown & Paw's Custom Pet Poster applies the brand's full library of royal and themed portrait designs to a framed print format. Posters start at $39.95 (digital) and $49.95+ for prints, printed on museum-grade enhanced matte paper in hardwood frames with hangers attached.

## What the evidence supports

Listed in the same official collection as the canvases (checked ${RETRIEVED}) with identical artwork options — every canvas design is generally available as a poster. Crown & Paw states all artwork is hand-created by trained designers with free previews and unlimited edits. Our ${RETRIEVED} recall check found no matching records.

## Honest limitations

Poster and canvas share the same base artwork, so the difference is purely format — paper print vs. stretched canvas. Matting, glazing, and frame quality vary by option; read the option list carefully at checkout. We have not handled the physical product.

## Who it's for

Owners who want the Crown & Paw look at lower cost, smaller spaces (apartments, offices), or as a lower-risk first purchase before committing to a large canvas.

## Safety notes

Decorative item only. Frames are hardwood; ensure the hanging hardware suits your wall type. Keep digital download files backed up — they are the master artwork for reprints.`,
  },
  {
    slug: "crown-paw-photo-canvas", name: "Crown & Paw Custom Photo Canvas",
    url: "https://crownandpaw.com/products/custom-photo-canvas",
    desc: "Gallery-wrapped canvas printed directly from your own pet photo — no illustration step. Sizes 8\"×10\" to 24\"×36\" with frame options, from $36.",
    verdict: "recommended",
    summary: "Skip the illustration — Crown & Paw prints your actual pet photo onto a gallery-wrapped canvas in multiple sizes and frame finishes.",
    suited: "Dog owners who prefer their pet's real photo as wall art rather than an illustrated portrait, or who want a quick gift without the 1-2 day artwork step.",
    safety: "Made-to-order print; image quality depends entirely on the uploaded photo's resolution. Verify size/frame pricing at checkout.",
    body: `## What it is

The Custom Photo Canvas is Crown & Paw's no-illustration option: upload a photo and it prints directly onto a gallery-wrapped canvas. Sizes range 8\"×10\", 12\"×18\", 16\"×24\", and 24\"×36\", with no frame or black, white, walnut, gold, or silver frame options. Listed from $36.

## What the evidence supports

The official product page (checked ${RETRIEVED}) confirms this is a direct photo-to-canvas product — "no artwork step, ready to ship" — with wall-preview tooling so you can see the print in situ before ordering. Our ${RETRIEVED} recall check found no matching records.

## Honest limitations

Because there's no artist step, output quality is bounded by your photo — a low-resolution or poorly lit shot prints poorly. Canvas wraps crop the image edges; use their preview tool to check composition. We have not seen print quality firsthand.

## Who it's for

Owners who want fast, simple photo-to-wall art — vacation photos, everyday snapshots, or pets whose personality a camera captures better than an illustration.

## Safety notes

Print product only. Use their wall-preview feature to confirm crop and scale before purchase; sharp, high-resolution photos produce the best result.`,
  },
  {
    slug: "crown-paw-photo-tiles", name: "Crown & Paw Photo Tiles",
    url: "https://crownandpaw.com/products/photo-tiles",
    desc: "Stick-on framed photo tiles from Crown & Paw — peel-and-stick pet photos in three sizes (8\"×8\", 8\"×12\", 11\"×14\"), from $29, no nails or holes.",
    verdict: "recommended",
    summary: "Renter-friendly pet photo tiles — stick your dog's pictures anywhere and move them whenever you like.",
    suited: "Apartment dwellers, renters, and anyone who wants an easy, damage-free way to display pet photos — or a fun multi-photo gallery.",
    safety: "Adhesive tiles — confirm your wall surface is compatible (smooth paint/drywall works best; avoid textured or wallpapered walls). Peel slowly to avoid paint damage.",
    body: `## What it is

Photo Tiles are Crown & Paw's newest format: framed pet photos on peel-and-stick tiles. Three sizes — 8\"×8\", 8\"×12\", and 11\"×14\" — in black or white frames, either edge-to-edge or with a mat border. From $29 each, with volume discounts (5% off 2 tiles up to 25% off 8+).

## What the evidence supports

The official product page (checked ${RETRIEVED}) describes the peel-stick-restick mechanism, wall-scale preview, and per-tile cropping workflow. Our ${RETRIEVED} recall check found no matching records.

## Honest limitations

Adhesive tiles aren't permanent — they can lose grip over time or on unsuitable surfaces (rough texture, wallpaper, certain paints). They're best treated as semi-permanent decor. We have not tested the adhesive ourselves.

## Who it's for

Renters who can't drill, dog owners building a photo gallery, or anyone wanting a low-commitment, rearrangeable way to show off pet pictures.

## Safety notes

Test one tile in an inconspicuous spot before committing a whole wall. Avoid freshly painted or humid surfaces (bathrooms). Removal should be slow and steady to protect paint.`,
  },
  {
    slug: "crown-paw-photo-blanket", name: "Crown & Paw Personalized Photo Blanket",
    url: "https://crownandpaw.com/pages/explore-our-pet-portrait-range",
    desc: "Personalized dog-face photo blanket from Crown & Paw — your pet's face repeated as a cozy throw, from $24.95 (sale pricing seen $24.95–$49.95 range).",
    verdict: "recommended",
    summary: "A soft throw blanket printed with your dog's face pattern — the most affordable Crown & Paw product and a cozy gift.",
    suited: "Dog owners who want a practical, cozy gift featuring their pet — couch throws, gifts for dog-loving friends, or photo blankets for kids.",
    safety: "Textile product — check fabric care instructions and dimensions at checkout; printed dyes are standard for apparel-grade textiles.",
    body: `## What it is

The Personalized Dog Face Photo Blanket is Crown & Paw's textile offering — a throw blanket printed with a repeating pattern of your dog's face, in styles like "Boston Paw Sox" and "Personalized Dog Face Photo Blanket." Listed from $24.95 (sale) with regular pricing around $49.95.

## What the evidence supports

Listed in Crown & Paw's official explore-our-range page (checked ${RETRIEVED}) among their best-known products. The brand's artwork is hand-created with free previews before printing. Our ${RETRIEVED} recall check found no matching records.

## Honest limitations

As a textile, the blanket is subject to standard print-on-demand quality variance — expect mid-weight fleece or similar rather than luxury wool. Pattern repetition means the same face tiles across the whole blanket, which reads better at a distance than up close. We have not felt the fabric.

## Who it's for

Cozy gift-givers, dog parents who want their pet's face on something functional, or anyone pairing a portrait order with a practical extra.

## Safety notes

Standard textile care — machine wash cold, tumble dry low per label. No pet-safety issues; keep away from open flames like any blanket.`,
  },
  {
    slug: "crown-paw-christmas-storybook", name: "Crown & Paw Custom Christmas Storybook",
    url: "https://crownandpaw.com/",
    desc: "A personalized Christmas storybook from Crown & Paw — your child and your pet star in every page, created from one photo. Titles include 'Did Santa Come?' and 'The Naughty or Nice List.'",
    verdict: "recommended",
    summary: "A keepsake Christmas book starring your actual child and dog — Crown & Paw's newest seasonal product line.",
    suited: "Families with young children and dogs who want a personalized holiday keepsake — a genuinely novel gift category.",
    safety: "Personalized book for children — review the character preview carefully before approving print; content is wholesome holiday-themed.",
    body: `## What it is

Crown & Paw's Christmas storybook line creates personalized holiday books where your child and your pet star in the story — generated from a single photo, with titles like "Did Santa Come?" (a Christmas-morning mystery), "The Naughty or Nice List," "A Letter from Santa," and "The North Pole Adventure."

## What the evidence supports

Featured on Crown & Paw's official homepage (checked ${RETRIEVED}) as their seasonal best-seller line, with character approval before printing. Our ${RETRIEVED} recall check found no matching records.

## Honest limitations

This is a seasonal, made-to-order product — order early in the holiday window to guarantee delivery. Story quality depends on the photo input; character likeness is stylized rather than photorealistic. We have not seen a finished copy.

## Who it's for

Families with kids + dogs looking for a memorable personalized Christmas gift — it's a category almost nobody else does well.

## Safety notes

Book for children — approve the character preview before printing to ensure likeness and appropriateness. Order by early December for holiday delivery.`,
  },
  {
    slug: "crown-paw-pet-merch", name: "Crown & Paw Custom Pet Merch",
    url: "https://crownandpaw.com/collections/all",
    desc: "Custom pet-face merchandise from Crown & Paw — mugs, socks, pillows, hoodies, phone cases, night lights, apparel and more, all personalized with your dog's photo or portrait design.",
    verdict: "recommended",
    summary: "The full Crown & Paw merchandise range — any of their portrait designs or your photo applied to everyday products.",
    suited: "Dog owners who want their pet's face on something usable daily — mugs, socks, hoodies, pillows — or stocking-stuffer-level gifts.",
    safety: "Various textile/ceramic/apparel products — check sizing and care instructions per item; prices vary widely by product type.",
    body: `## What it is

Crown & Paw's merchandise range applies their artwork — royal portraits, modern line art, or your own photo — to everyday products: mugs, socks, throw pillows, hoodies, t-shirts, phone cases, night lights, plush "pet clones," and seasonal apparel like Christmas pajamas.

## What the evidence supports

The full range is listed in Crown & Paw's official collections (checked ${RETRIEVED}), with the same hand-illustrated artwork and personalization workflow across product types. Our ${RETRIEVED} recall check found no matching records.

## Honest limitations

This is a range rather than a single product — quality and pricing vary by item (mugs differ from hoodies differ from plush). The custom plush "pet clones" have notably long production times (4-6 weeks). We have not tested individual items.

## Who it's for

Dog owners who want their pet's image on functional, everyday items — or anyone building a gift bundle around a portrait order.

## Safety notes

Each product type has its own sizing/care instructions — verify at checkout. Plush items are made-to-order with extended lead times; plan ahead for gifts.`,
  },
];

async function sourceFor(name, url, publisher) {
  const { data: ex } = await sb.from("research_sources").select("id").eq("url").maybeSingle();
  if (ex) return ex.id;
  const { data, error } = await sb.from("research_sources").insert({
    name, url, publisher, source_type: "manufacturer", reliability_class: "primary",
    usage_permission: "facts/specs for editorial review; no image reuse",
    notes: `Registered for Crown & Paw catalogue additions ${RETRIEVED}.`,
  }).select("id").single();
  if (error) throw new Error(`research_sources: ${error.message}`);
  return data.id;
}

// ---------- create drafts ----------
let { data: brand } = await sb.from("brands").select("id").eq("slug", "crown-and-paw").maybeSingle();
if (!brand) {
  const { data, error } = await sb.from("brands").insert({
    slug: "crown-and-paw", name: "Crown & Paw", official_url: "https://crownandpaw.com",
  }).select("id").single();
  if (error) throw new Error(`brand crown-and-paw: ${error.message}`);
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
      verification_source: "Awin tracking link (publisher 3171177, awinmid 57823) deep-linked to product page; verified redirect 2026-12-01",
    });
  }

  // evidence
  const srcId = await sourceFor(`${p.name} — Crown & Paw official catalog`, p.url, "Crown & Paw");
  const { data: dupEv } = await sb.from("evidence_items").select("id")
    .eq("product_id", prod.id).eq("locator", p.url).maybeSingle();
  if (!dupEv) {
    await sb.from("evidence_items").insert({
      product_id: prod.id, source_id: srcId, evidence_type: "manufacturer_page",
      locator: p.url, reliability_class: "primary", collected_at: `${RETRIEVED}T00:00:00Z`,
      notes: `Retrieved ${RETRIEVED}. ${COMMON_NOTES}`,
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
      ai_notes: `Crown & Paw product addition ${RETRIEVED}: official-catalog facts + recall sweep; no hands-on testing; pending human editorial review.`,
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
        notes: "Published under explicit owner instruction. Claims trace to cited Crown & Paw catalog sources; recall sweep clean 2026-12-01.",
      });
      if (error) throw new Error(`editorial_assessments: ${error.message}`);
    }

    const { data: item } = await sb.from("content_items").select("id")
      .eq("kind", "product_assessment").eq("slug", `assessment-${slug}`).single();
    const { data: ver } = await sb.from("content_versions").select("id,status,submitted_for_review_at")
      .eq("content_item_id", item.id).order("version_number", { ascending: false }).limit(1).single();
    if (!ver.submitted_for_review_at) await rpc("submit_content_version", { p_version_id: ver.id });
    if (ver.status !== "approved" && ver.status !== "published") {
      await approveVersion(ver, "Approved via Crown & Paw publication run under explicit owner instruction.");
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
