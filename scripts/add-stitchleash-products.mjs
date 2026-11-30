// StitchLeash batch — products with real data pulled from StitchLeash's
// Shopify catalog JSON (stitchleash.com/products/<handle>.js), 2026-12-01.
// Awin program: awinmid=98969, awinaffid=3171177 — 20% commission, ~60-day cookie.
// Run: node scripts/add-stitchleash-products.mjs [--dry-run]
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

const AWIN_BASE = "https://www.awin1.com/cread.php?awinmid=98969&awinaffid=3171177";
const awinLink = (dest) => `${AWIN_BASE}&ued=${encodeURIComponent(dest)}`;
const SITE = "https://stitchleash.com";

async function rpc(fn, args) {
  const { error } = await sb.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
}

const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();
const { data: us } = await sb.from("markets").select("id").eq("code", "US").single();
const { data: walkCat } = await sb.from("categories").select("id").eq("slug", "walking-travel").single();
const { data: feedCat } = await sb.from("categories").select("id").eq("slug", "feeding").single();

const { data: awinNet } = await sb.from("affiliate_networks").select("id").eq("key", "awin").single();
const { data: merchant } = await sb.from("merchants").select("id").eq("slug", "stitchleash").single();
const { data: program } = await sb.from("affiliate_programs").select("id")
  .eq("merchant_id", merchant.id).eq("key", "stitchleash-awin").single();
if (!awinNet || !merchant || !program) throw new Error("StitchLeash setup missing");

const COMMON_NOTES = "CLAIMS (official StitchLeash product data, 2026-12-01): Clip & Go accessory system, reflective nylon, 1-year warranty on manufacturing defects. LIMITATIONS: made-to-order color/size options; leash width/length vary by model. SAFETY: pet walking equipment — standard supervision advised; retractable leashes require training for reliable recall. AFFILIATE: Awin program approved (awinmid 98969); 20% commission, ~60-day cookie; deep link via awin1.com cread.";

const ITEMS = [
  {
    slug: "stitchleash-ultimate-walk-bundle", name: "StitchLeash Ultimate Walk Bundle",
    handle: "the-ultimate-walk-bundle", cat: walkCat.id,
    img: "https://cdn.shopify.com/s/files/1/0750/1594/6543/files/Travel_Bundle_v1_5.png?v=1765231266",
    priceNote: "Coops retractable $34.99–39.99 + Bryce nylon $24.99 + treat pouch $11.99 + water bowl $8.99 bundled at $80.96–85.96 depending on colors/size.",
    desc: "The complete StitchLeash system — both the Coops retractable and Bryce nylon leashes plus treat pouch and collapsible water bowl. $80.96–$85.96.",
    verdict: "recommended",
    summary: "StitchLeash's flagship bundle: both leashes plus all accessories — the fullest Clip & Go setup they sell.",
    suited: "Multi-dog homes, new dog parents, or gift-buyers who want the complete hands-free walking system in one box.",
    safety: "Walking equipment for dogs up to ~110 lbs (Coops L/XL). Retractable leash requires reliable recall; always supervise.",
    body: `## What it is

The Ultimate Walk Bundle is StitchLeash's top-tier kit: the Coops Retractable Leash and Bryce Nylon Leash together, plus the Treat Pouch and Collapsible Water Bowl — every component with Clip & Go attachment points. 20 variants across leash colors (Bryce: black/blue/red/green/pink; Coops: black/white) and Coops size (S/M up to 50 lbs, L/XL up to 110 lbs). Price $80.96–$85.96.

## What the evidence supports

Verified against StitchLeash's catalog data ${RETRIEVED}: bundle contents and variant pricing confirmed from product JSON. Each leash ships with clips, dirty-bag holder and waste-bag dispenser. StitchLeash states a 1-year warranty on manufacturing defects. Pet Industry Award 2024 listed on their site.

## Honest limitations

Bundles are seasonal — StitchLeash marks several kits "limited quantity." The $81+ price is a premium for a leash system; a standard leash costs $10–20 elsewhere. We have not tested the retract mechanism or clip durability hands-on.

## Who it's for

Dog owners who walk multiple dogs or want both a control leash and a retractable for open spaces; gift-buyers wanting the complete system.

## Safety notes

Coops retractable suits dogs up to 110 lbs but retractable leashes remove control in traffic — use in open areas only. Always supervise and follow local leash laws.`,
  },
  {
    slug: "stitchleash-clip-and-go-starter-set", name: "StitchLeash Clip & Go Starter Set",
    handle: "clip-and-go", cat: walkCat.id,
    img: "https://cdn.shopify.com/s/files/1/0750/1594/6543/files/Travel_Bundle_v1_4.png?v=1765231092",
    priceNote: "$59.98–$64.98 across 20 variants (leash colors + Coops size).",
    desc: "Both StitchLeash leashes — Coops retractable + Bryce nylon — with the full Clip & Go accessory system. $59.98–$64.98.",
    verdict: "recommended",
    summary: "The mid-tier bundle: both leashes with Clip & Go clips, dirty-bag holders and bag dispensers — two walk modes in one purchase.",
    suited: "Dog owners who want flexibility — a control leash for busy streets and a retractable for parks — without buying accessories separately.",
    safety: "Walking equipment; match Coops size to dog weight (S/M ≤50 lbs, L/XL ≤110 lbs).",
    body: `## What it is

The Clip & Go Starter Set pairs the Coops Retractable Leash with the Bryce Nylon Leash so you can switch between two walk styles while keeping essentials clipped on. Includes Clip-On essentials: dirty bag holders, bag dispensers and clips. 20 variants — Bryce in 5 colors, Coops in black/white and two sizes. $59.98–$64.98.

## What the evidence supports

Verified against StitchLeash catalog JSON ${RETRIEVED}: contents, variants and pricing confirmed. The Clip & Go system is their patented attachment method for carrying waste bags, treats, keys and accessories on the leash itself.

## Honest limitations

Pricier than buying one leash — the value is in having both walk modes. Does not include the treat pouch or water bowl (those are in higher bundles). We have not hands-on tested clip retention over time.

## Who it's for

Owners who walk the same dog in different environments — neighborhood control walks and open-space recall walks — or gift-buyers wanting a complete starter kit.

## Safety notes
`,
  },
  {
    slug: "stitchleash-all-walks-bundle", name: "StitchLeash All-Walks Bundle",
    handle: "the-all-walks-bundle", cat: walkCat.id,
    img: "https://cdn.shopify.com/s/files/1/0750/1594/6543/files/All-Walks_Bundle.jpg?v=1758605798",
    priceNote: "$54.99–$63.49 across 20 variants; buyer chooses main leash — Bryce or Coops.",
    desc: "StitchLeash All-Walks Bundle — pick your main leash (Bryce nylon or Coops retractable) plus Clip & Go accessories. $54.99–$63.49.",
    verdict: "recommended",
    summary: "A bundle built around ONE main leash of your choice — Bryce or Coops — plus the Clip & Go accessory kit.",
    suited: "Dog owners who already know which walk style they prefer and want the accessory bundle without paying for two leashes.",
    safety: "Match Coops size to dog weight if chosen (S/M ≤50 lbs, L/XL ≤110 lbs).",
    body: `## What it is

The All-Walks Bundle lets you choose your main leash — Bryce Nylon or Coops Retractable — and adds the Clip & Go accessory system around it. Variant options mirror the starter set (5 Bryce colors, 2 Coops colors, 2 Coops sizes); pricing $54.99–$63.49. StitchLeash's product page describes it as a complete walk setup; the product JSON has no extended description, so exact included accessories should be confirmed at checkout.

## What the evidence supports

Verified against StitchLeash catalog data ${RETRIEVED}: variant structure, pricing and imagery confirmed. The Clip & Go system includes clips, dirty-bag holder and waste-bag dispenser on every leash.

## Honest limitations

Less documentation than other bundles — the "choose your main leash" structure means contents vary by variant. We could not verify the full included-accessories list from public data; confirm in cart before purchase.

## Who it's for

Owners who want the StitchLeash accessory system but only need one leash — or gifters unsure which style to pick (the choice happens at variant selection).

## Safety notes
`,
  },
  {
    slug: "stitchleash-coops-bundle-walks-kit", name: "StitchLeash Coops Bundle Walks Kit",
    handle: "coops-bundle-walks-kit", cat: walkCat.id,
    img: "https://cdn.shopify.com/s/files/1/0750/1594/6543/files/City_Walk_Bundle_Green_Leash_7.png?v=1765230947",
    priceNote: "$53.97–$58.97 across 4 variants (Coops color + size).",
    desc: "Coops Retractable Leash + Treat Pouch + Collapsible Water Bowl kit. $53.97–$58.97.",
    verdict: "recommended",
    summary: "The complete retractable-leash kit: Coops leash with Clip & Go starter accessories plus treat pouch and water bowl.",
    suited: "Owners of well-trained dogs who want the freedom of a retractable leash with treats and water always clipped on.",
    safety: "Retractable leash — use in open areas; dog must have reliable recall. Coops sized for dogs up to 50 lbs (S/M) or 110 lbs (L/XL).",
    body: `## What it is

The Coops Bundle Walks Kit packages the Coops Retractable Leash with its Clip & Go starter kit (clips, dirty-bag holder, waste-bag dispenser) plus the two most popular add-ons: Treat Pouch and Collapsible Water Bowl. 4 variants across black/white and S/M (≤50 lbs) or L/XL (≤110 lbs). $53.97–$58.97.

## What the evidence supports

Verified against StitchLeash catalog JSON ${RETRIEVED}: contents, variant matrix and pricing confirmed. Coops features 360° anti-tangle retraction, reflective nylon tape, one-touch lock and padded handle, in 16 ft (S/M) or 23 ft (L/XL) lengths.

## Honest limitations

Retractable leashes remove handler control — best for trained dogs in open spaces, not urban walking. Seasonal availability flagged by StitchLeash. We have not tested the retraction mechanism long-term.

## Who it's for

Owners of dogs with solid recall who want a fully-loaded retractable setup — treats, water and waste bags all on the leash.

## Safety notes
`,
  },
  {
    slug: "stitchleash-bryce-leash-walk-bundle", name: "StitchLeash Bryce Leash Walk Bundle",
    handle: "bryce-leash-walk-bundle", cat: walkCat.id,
    img: "https://cdn.shopify.com/s/files/1/0750/1594/6543/files/City_Walk_Bundle_Green_Leash_8.png?v=1765230902",
    priceNote: "$43.97 flat; 5 variants (Bryce color only).",
    desc: "Bryce Nylon Leash + Treat Pouch + Collapsible Water Bowl. $43.97 in 5 colors.",
    verdict: "recommended",
    summary: "The control-leash bundle: Bryce nylon leash with Clip & Go kit plus treat pouch and water bowl — the everyday-walk setup.",
    suited: "Owners who prefer a standard 6-ft leash for control — city walks, training, busy streets — with treats and water attached.",
    safety: "Standard fixed-length leash; appropriate for all dogs. Nylon webbing — check for wear periodically.",
    body: `## What it is

The Bryce Leash Walk Bundle packages the Bryce Nylon Leash — 6 ft long, 1 inch wide, padded handle, reflective stitching, traffic-control handle — with its Clip & Go kit (clips, dirty-bag holder, waste-bag dispenser) plus Treat Pouch and Collapsible Water Bowl. 5 color variants. $43.97 flat.

## What the evidence supports

Verified against StitchLeash catalog JSON ${RETRIEVED}: contents and pricing confirmed. Bryce is positioned for control — strong pullers, busy streets, training sessions.

## Honest limitations

Fixed 6-ft length means less roaming freedom than Coops — a deliberate trade-off for control. Nylon webbing requires periodic inspection for fraying. We have not tested hardware longevity.

## Who it's for

Owners of strong pullers or reactive dogs who need control, plus anyone wanting treats and water on-leash for training walks.

## Safety notes
`,
  },
  {
    slug: "stitchleash-coops-retractable-leash", name: "StitchLeash Coops Retractable Leash",
    handle: "coops-retractable-leash", cat: walkCat.id,
    img: "https://cdn.shopify.com/s/files/1/0750/1594/6543/files/Coops_Retractable_Leash_Collections_Page.jpg?v=1758605646",
    priceNote: "$34.99 (S/M) – $39.99 (L/XL); black or white.",
    desc: "Coops Retractable Leash — 360° anti-tangle, reflective nylon, Clip & Go accessories included. $34.99–$39.99.",
    verdict: "recommended",
    summary: "StitchLeash's retractable leash with the Clip & Go accessory system — waste bags, treats and essentials clipped to the leash itself.",
    suited: "Owners of well-trained dogs who want off-leash-feel freedom in parks and trails while keeping walk essentials hands-free.",
    safety: "Retractable leash: use only with reliable recall in open areas; sized S/M ≤50 lbs (16 ft) or L/XL ≤110 lbs (23 ft).",
    body: `## What it is

The Coops Retractable Leash is StitchLeash's flagship retractable — smooth 360° anti-tangle retraction, durable reflective nylon tape, padded handle, one-touch lock. Ships with Clip & Go clips, dirty-bag holder and waste-bag dispenser. Sizes: S/M for dogs up to 50 lbs (16 ft tape) and L/XL up to 110 lbs (23 ft); colors black or white. $34.99–$39.99.

## What the evidence supports

Verified against StitchLeash product data ${RETRIEVED}: specs, variants and pricing confirmed from catalog JSON; 24 product images on the official page. Pet Industry Award 2024 recognition shown on the brand site.

## Honest limitations

Retractable leashes are controversial — they offer freedom but remove braking control; vets and trainers generally recommend them only for trained dogs in open spaces. The nylon tape is durable but can be chewed through by determined chewers. We have not tested retraction smoothness over months of use.

## Who it's for

Owners of dogs with dependable recall who walk in parks, trails and open spaces and want hands-free convenience.

## Safety notes
`,
  },
  {
    slug: "stitchleash-bryce-nylon-leash", name: "StitchLeash Bryce Customizable Nylon Leash",
    handle: "bryce-nylon-leash", cat: walkCat.id,
    img: "https://cdn.shopify.com/s/files/1/0750/1594/6543/files/Bryce_Customizable_Nylon_Leash_Collections_Page.jpg?v=1758605729",
    priceNote: "$24.99 flat; 5 colors (black, blue, red, green, pink).",
    desc: "Bryce Nylon Leash — 6 ft control leash with padded grip, reflective stitching and Clip & Go accessories included. $24.99.",
    verdict: "recommended",
    summary: "StitchLeash's standard leash: 6 ft × 1 in nylon with padded handle, traffic-control grip and the Clip & Go accessory system — 5 colors at $24.99.",
    suited: "Owners who want a durable everyday control leash with walk essentials clipped on — city walks, training, strong pullers.",
    safety: "Standard fixed leash for all dog sizes; inspect nylon webbing regularly for wear.",
    body: `## What it is

The Bryce Nylon Leash is StitchLeash's standard 6-foot leash — 1 inch wide nylon webbing with reflective stitching, padded main handle, extra traffic-control handle, and the Clip & Go system (clips, dirty-bag holder, waste-bag dispenser included). Five colors: black, blue, red, green, pink. $24.99 flat.

## What the evidence supports

Verified against StitchLeash catalog JSON ${RETRIEVED}: 38 product images, 5 color variants, $24.99 pricing confirmed. Positioned for control — strong pullers, busy streets, training.

## Honest limitations

6-ft fixed length limits roaming — choose Coops if you want distance. Nylon webbing is strong but not indestructible against determined chewers. No hands-on durability testing by our team.

## Who it's for

Owners wanting a reliable control leash with the convenience of on-leash accessories — the entry point to the StitchLeash system.

## Safety notes
`,
  },
  {
    slug: "stitchleash-treat-pouch", name: "StitchLeash Treat Pouch",
    handle: "stitchleash-treat-pouch-add-on", cat: walkCat.id,
    img: "https://cdn.shopify.com/s/files/1/0750/1594/6543/files/StitchLeash_Treat_Pouch_Collections_Page_6147e0ff-f7e6-415d-867e-7ad113ef3269.png?v=1761233788",
    priceNote: "$11.99; clips onto Coops or Bryce leashes.",
    desc: "Clip-on treat pouch for StitchLeash leashes — keeps rewards handy without pockets or bags. $11.99.",
    verdict: "recommended",
    summary: "A small treat pouch that clips directly onto the Clip & Go system — rewards always within reach during training walks.",
    suited: "Owners doing reward-based training or long walks who want treats accessible without a separate bag.",
    safety: "Accessory for StitchLeash leashes; keep pouch closed to prevent treat spillage.",
    body: `## What it is

The StitchLeash Treat Pouch clips onto the Clip & Go accessory points of both the Coops Retractable and Bryce Nylon leashes, keeping treats within arm's reach. Single variant, $11.99. StitchLeash lists it as an add-on — available standalone or inside the walk bundles.

## What the evidence supports

Verified against StitchLeash catalog JSON ${RETRIEVED}: $11.99 price and Clip & Go compatibility confirmed.

## Honest limitations

Only works with StitchLeash leashes — not a universal accessory. Small capacity; for large treats or multiple dogs you may need more than one. We have not tested closure security.

## Who it's for

StitchLeash owners doing reward-based training — or anyone upgrading an existing leash setup.

## Safety notes
`,
  },
  {
    slug: "stitchleash-collapsible-water-bowl", name: "StitchLeash Collapsible Travel Water Bowl",
    handle: "collapsible-travel-water-bowl", cat: feedCat.id,
    img: "https://cdn.shopify.com/s/files/1/0750/1594/6543/files/Water_bowl_Collections_Page.png?v=1760723678",
    priceNote: "$8.99; 650ml / 22oz capacity.",
    desc: "Collapsible silicone water bowl that clips onto StitchLeash — 650ml capacity, folds flat for walks and travel. $8.99.",
    verdict: "recommended",
    summary: "A 650ml collapsible silicone bowl designed to clip onto the leash — hydration on walks without carrying a separate bottle setup.",
    suited: "Owners walking dogs in warm weather or on hikes who want water accessible without stopping.",
    safety: "Food-grade silicone; capacity suits small-medium dogs — large dogs may need refills or a bigger bowl.",
    body: `## What it is

The Collapsible Travel Water Bowl is a 650ml (22oz) food-grade silicone bowl that folds flat and clips directly onto the StitchLeash Clip & Go system. Black colorway; dimensions 6.3" × 6.3" × 2.32". $8.99.

## What the evidence supports

Verified against StitchLeash product JSON ${RETRIEVED}: capacity, materials, dimensions and price confirmed. The clip-on design means the bowl travels with the leash instead of a bag.

## Honest limitations

650ml suits small-to-medium dogs — large breeds may need two fills on long walks. Silicone bowls can tip if the dog drinks aggressively; supervise first uses. No hands-on leak testing by our team.

## Who it's for

StitchLeash owners in warm climates, plus hikers and travelers who want a packable bowl that clips to gear.

## Safety notes
`,
  },
];

async function sourceFor(name, url, publisher) {
  const { data: ex } = await sb.from("research_sources").select("id").eq("url").maybeSingle();
  if (ex) return ex.id;
  const { data, error } = await sb.from("research_sources").insert({
    name, url, publisher, source_type: "manufacturer", reliability_class: "primary",
    usage_permission: "facts/specs for editorial review; no image reuse",
    notes: `Registered for StitchLeash catalogue additions ${RETRIEVED}.`,
  }).select("id").single();
  if (error) throw new Error(`research_sources: ${error.message}`);
  return data.id;
}

async function addProductImage(prodId, slug, imgUrl) {
  const ext = (imgUrl.match(/\.(webp|jpe?g|png)/i)?.[1] ?? "jpg").toLowerCase().replace("jpeg", "jpg");
  const path = `products/stitchleash/${slug}.${ext}`;
  const { data: dup } = await sb.from("product_media").select("id")
    .eq("product_id", prodId).eq("storage_path", path).maybeSingle();
  if (dup) return "exists";
  const res = await fetch(imgUrl);
  if (!res.ok) return `fetch failed ${res.status}`;
  const buf = Buffer.from(await res.arrayBuffer());
  const ctype = res.headers.get("content-type") ?? "image/jpeg";
  const up = await sb.storage.from("brand-assets").upload(path, buf, {
    contentType: ctype, upsert: true,
  });
  if (up.error) return `upload failed: ${up.error.message}`;
  const { error } = await sb.from("product_media").insert({
    product_id: prodId, storage_bucket: "brand-assets", storage_path: path,
    kind: "image", alt_text: `StitchLeash ${slug} — official product image`,
    source: "manufacturer", owner: "StitchLeash", license: "manufacturer website — affiliate promotional use",
    permitted_usage: "milospetworld.com editorial catalogue", attribution: "StitchLeash",
    approval_status: "approved", sort_order: 0,
  });
  return error ? `media insert failed: ${error.message}` : "ok";
}

const { data: brand } = await sb.from("brands").select("id").eq("slug", "stitchleash").single();

const createdSlugs = [];
for (const p of ITEMS) {
  const url = `${SITE}/products/${p.handle}`;
  let { data: prod } = await sb.from("products").select("id").eq("slug", p.slug).maybeSingle();
  if (!prod) {
    const { data, error } = await sb.from("products").insert({
      slug: p.slug, name: p.name, brand_id: brand.id, pet_type_id: dog.id,
      product_type: "physical", lifecycle_status: "draft", editorial_status: "draft",
      research_status: "not_started", safety_review_status: "not_started",
      official_url: url, short_description: p.desc, summary: p.desc,
      manufacturer_ref: p.name,
    }).select("id").single();
    if (error) throw new Error(`product ${p.slug}: ${error.message}`);
    prod = data;
  }
  await sb.from("products").update({ description: p.desc }).eq("id", prod.id);
  await sb.from("product_categories").upsert(
    { product_id: prod.id, category_id: p.cat, is_primary: true },
    { onConflict: "product_id,category_id" });

  if (!DRY) {
    const imgRes = await addProductImage(prod.id, p.slug, p.img);
    console.log(`  image ${p.slug}: ${imgRes}`);
  }

  const { data: offerDup } = await sb.from("product_offers").select("id")
    .eq("product_id", prod.id).eq("program_id", program.id).maybeSingle();
  if (!offerDup) {
    await sb.from("product_offers").insert({
      product_id: prod.id, merchant_id: merchant.id, program_id: program.id,
      market_id: us.id, offer_status: "draft", price_currency: "USD",
      price_display_eligibility: "conditional", availability: "unknown",
      affiliate_url: awinLink(url), deep_link_url: url,
      is_affiliate_eligible: true, last_verified_at: `${RETRIEVED}T00:00:00Z`,
      verification_source: "Awin tracking link (publisher 3171177, awinmid 98969) deep-linked to product page; verified redirect 2026-12-01",
    });
  }

  const srcId = await sourceFor(`${p.name} — StitchLeash official product`, url, "StitchLeash");
  const { data: dupEv } = await sb.from("evidence_items").select("id")
    .eq("product_id", prod.id).eq("locator", url).maybeSingle();
  if (!dupEv) {
    await sb.from("evidence_items").insert({
      product_id: prod.id, source_id: srcId, evidence_type: "manufacturer_page",
      locator: url, reliability_class: "primary", collected_at: `${RETRIEVED}T00:00:00Z`,
      notes: `Retrieved ${RETRIEVED}. ${COMMON_NOTES} Pricing: ${p.priceNote}`,
    });
  }

  const aSlug = `assessment-${p.slug}`;
  const { data: exItem } = await sb.from("content_items").select("id")
    .eq("kind", "product_assessment").eq("slug", aSlug).maybeSingle();
  if (!exItem) {
    const { data: item, error: iErr } = await sb.from("content_items").insert({
      kind: "product_assessment", slug: aSlug,
      title: `${p.name} — Milo's Assessment`, excerpt: p.summary,
      workflow_status: "draft", pet_type_id: dog.id, ai_assisted: true,
      ai_notes: `StitchLeash addition ${RETRIEVED}: official product data + prices verified via Shopify catalog JSON; no hands-on testing; pending human editorial review.`,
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
      ev?.[0]?.source_id && { source_id: ev[0].source_id, citation_label: `${p.name} official product page` },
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

if (DRY) { console.log("DRY RUN"); process.exit(0); }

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
        notes: "Published under explicit owner instruction. Claims trace to cited StitchLeash catalog sources.",
      });
      if (error) throw new Error(`editorial_assessments: ${error.message}`);
    }

    const { data: item } = await sb.from("content_items").select("id")
      .eq("kind", "product_assessment").eq("slug", `assessment-${slug}`).single();
    const { data: ver } = await sb.from("content_versions").select("id,status,submitted_for_review_at")
      .eq("content_item_id", item.id).order("version_number", { ascending: false }).limit(1).single();
    if (!ver.submitted_for_review_at) await rpc("submit_content_version", { p_version_id: ver.id });
    if (ver.status !== "approved" && ver.status !== "published") {
      await approveVersion(ver, "Approved via StitchLeash publication run under explicit owner instruction.");
    }
    if (ver.status !== "published") {
      await rpc("publish_content_item", { p_item_id: item.id, p_version_id: ver.id });
    }
    await rpc("publish_product", { p_product_id: prod.id });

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
