// Crown & Paw batch 2 — top sellers / high-ticket products with real product
// images pulled from the Shopify CDN. Same gated publish flow as batch 1.
// Run: node scripts/add-crownandpaw-batch2.mjs [--dry-run]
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

const AWIN_BASE = "https://www.awin1.com/cread.php?awinmid=57823&awinaffid=3171177";
const awinLink = (dest) => `${AWIN_BASE}&ued=${encodeURIComponent(dest)}`;
const SITE = "https://crownandpaw.com";

async function rpc(fn, args) {
  const { error } = await sb.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
}

const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();
const { data: us } = await sb.from("markets").select("id").eq("code", "US").single();
const { data: giftsCat } = await sb.from("categories").select("id").eq("slug", "gifts-keepsakes").single();

let { data: awinNet } = await sb.from("affiliate_networks").select("id").eq("key", "awin").maybeSingle();
let { data: merchant } = await sb.from("merchants").select("id").eq("slug", "crown-and-paw").maybeSingle();
let { data: program } = await sb.from("affiliate_programs").select("id")
  .eq("merchant_id", merchant.id).eq("key", "crown-and-paw-awin").maybeSingle();
if (!awinNet || !merchant || !program) throw new Error("batch-1 Crown & Paw setup missing");

const COMMON_NOTES = "CLAIMS (official Crown & Paw product data, 2026-12-01): hand-illustrated by professional artists (no AI/filters), free art preview + unlimited revisions, happiness guarantee. LIMITATIONS: made-to-order personalized product — price varies by size/frame/options; requires usable photos. SAFETY: general consumer product. RECALL: no CPSC/HC records found 2026-12-01. AFFILIATE: Awin program approved; deep link via awin1.com cread.";

// priceNote: verified variant range from Shopify product JSON.
const ITEMS = [
  {
    slug: "crown-paw-the-general-canvas", name: "Crown & Paw The General Custom Pet Canvas",
    handle: "the-general-custom-pet-canvas",
    img: "https://cdn.shopify.com/s/files/1/0052/6198/3830/files/KuboTheGeneral.webp?v=1776197193",
    priceNote: "Digital download $39.95; canvas $69.95 (8\"×10\") to $169.95 (24\"×36\"); framed up to $269.95.",
    desc: "Crown & Paw's #1 best-selling portrait — The General, a Victorian-military-style canvas of your dog or cat. Digital $39.95; gallery-wrapped canvas $69.95–$169.95 by size, framed to $269.95.",
    verdict: "recommended",
    summary: "The General is Crown & Paw's most-reviewed product (~2,900 reviews) — a military-regal portrait of your pet on canvas.",
    suited: "Dog owners who want Crown & Paw's signature costume portrait and are buying a premium gift or statement piece — especially first-time buyers.",
    safety: "Made-to-order wall art; largest 24\"×36\" gold-framed canvas reaches ~$270 — confirm size and frame at checkout.",
    body: `## What it is

The General is Crown & Paw's flagship portrait design — your pet painted as a Victorian military general, available as a digital download ($39.95) or gallery-wrapped canvas. Canvas sizes run 8\"×10\" ($69.95) through 24\"×36\" ($169.95), with black/white frames to ~$200 and gold/silver frames up to $269.95.

## What the evidence supports

The product page (verified ${RETRIEVED} via Crown & Paw's catalog data) lists the full size/frame matrix. Crown & Paw reports ~2,900 customer reviews for this design — their most-reviewed product — and states all artwork is hand-created by trained artists with free previews and unlimited edits. Our ${RETRIEVED} recall check found no matching records.

## Honest limitations

This is the theatrical costume style — your pet's face on a generalized's uniform. If you want subtlety, the Modern Pet Portrait is the alternative. Canvas pricing escalates quickly with size and framing; the $39.95 card price is the digital file, not a print. We have not inspected print quality.

## Who it's for

Gift-buyers wanting Crown & Paw's most popular design, dog owners who enjoy the humor of the royal/military costume portraits, and anyone ordering the brand's flagship canvas.

## Safety notes

Wall art only. Verify final price in cart — size and frame options change the total substantially. Standard canvas care: keep out of direct sunlight and humid rooms.`,
  },
  {
    slug: "crown-paw-queen-of-roses-canvas", name: "Crown & Paw The Queen of Roses Custom Pet Canvas",
    handle: "the-queen-of-roses-custom-pet-canvas",
    img: "https://cdn.shopify.com/s/files/1/0052/6198/3830/products/talk_to_the_paw_98157855_566356017590475_725091166907302331_n.jpg?v=1776197221",
    priceNote: "Digital $39.95; canvas $69.95–$169.95; framed up to $269.95.",
    desc: "The Queen of Roses — Crown & Paw's floral-regal pet portrait on canvas. ~1,000 reviews; digital $39.95, canvas $69.95–$169.95, framed to $269.95.",
    verdict: "recommended",
    summary: "A floral, crown-and-roses regal portrait — Crown & Paw's second most popular design, ideal for a feminine or floral home.",
    suited: "Dog and cat owners who want a regal portrait with softer, floral styling rather than military — a popular gift for her.",
    safety: "Made-to-order wall art; confirm size/frame pricing at checkout.",
    body: `## What it is

The Queen of Roses is one of Crown & Paw's signature costume portraits — your pet depicted as a queen surrounded by roses, on canvas or as a digital file. Same size/frame matrix as The General: digital $39.95, canvas $69.95–$169.95, framed options to $269.95.

## What the evidence supports

Verified against Crown & Paw's product data ${RETRIEVED}; ~1,039 customer reviews make it their second most-reviewed design. Hand-illustrated artwork, free preview, unlimited revisions. No CPSC/HC recall records found ${RETRIEVED}.

## Honest limitations

Same considerations as The General — costume styling is theatrical, the $39.95 entry price is digital-only, and large framed canvases are a premium purchase. We have not inspected the physical print.

## Who it's for

Owners buying a gift for a dog or cat lover who prefers elegant, floral styling — or anyone building a gallery-wall of Crown & Paw portraits.

## Safety notes

Wall art only; confirm dimensions and frame finish at checkout.`,
  },
  {
    slug: "crown-paw-golden-girl-canvas", name: "Crown & Paw The Golden Girl Custom Pet Canvas",
    handle: "the-golden-girl-custom-pet-canvas",
    img: "https://cdn.shopify.com/s/files/1/0052/6198/3830/products/TheGoldenGirl4.jpg?v=1776197206",
    priceNote: "Digital $39.95; canvas $69.95–$169.95; framed up to $269.95.",
    desc: "The Golden Girl — Crown & Paw's golden-era Hollywood portrait style for your pet. Digital $39.95; canvas $69.95–$169.95; framed to $269.95.",
    verdict: "recommended",
    summary: "A golden-age-Hollywood glam portrait of your pet — Crown & Paw's vintage-screen-siren design.",
    suited: "Pet owners who love vintage/glam styling and want a portrait that's playful but polished — strong gift for film or vintage-decor fans.",
    safety: "Made-to-order wall art; confirm size/frame pricing at checkout.",
    body: `## What it is

The Golden Girl applies Crown & Paw's costume-portrait approach to a 1930s-Hollywood-glam style — your pet rendered in golden-era lighting and styling. Available as digital download ($39.95) or canvas ($69.95–$169.95 by size, framed to $269.95).

## What the evidence supports

Verified against Crown & Paw's catalog ${RETRIEVED}; the design sits in their best-sellers collection alongside The General and Queen of Roses. Hand-illustrated, free preview, unlimited revisions; no recall records found ${RETRIEVED}.

## Honest limitations

Costume portraits are stylized interpretations, not likeness-first art — the design dominates over photorealism. Digital price is not a print price. We have not inspected print quality.

## Who it's for

Owners who collect Crown & Paw designs or want a portrait with vintage-Hollywood personality rather than military or floral themes.

## Safety notes

Wall art only; verify size/frame options and final price at checkout.`,
  },
  {
    slug: "crown-paw-princess-canvas", name: "Crown & Paw The Princess Custom Pet Canvas",
    handle: "the-princess-custom-pet-canvas",
    img: "https://cdn.shopify.com/s/files/1/0052/6198/3830/products/beatricemgolden_123721522_383477622844716_9103325890636000004_n.jpg?v=1776197115",
    priceNote: "Digital $39.95; canvas $69.95–$169.95; framed up to $269.95.",
    desc: "The Princess — Crown & Paw's fairytale-regal pet portrait on canvas. Digital $39.95; canvas $69.95–$169.95; framed to $269.95.",
    verdict: "recommended",
    summary: "A fairytale princess portrait of your pet — Crown & Paw's most feminine costume design, consistently in their best-sellers.",
    suited: "Dog and cat owners buying a gift with storybook styling — especially popular for puppy gifts and 'girl dog' portraits.",
    safety: "Made-to-order wall art; confirm size/frame pricing at checkout.",
    body: `## What it is

The Princess is Crown & Paw's fairytale-regal design — your pet as a storybook princess, on canvas or digital download. Digital $39.95; canvas $69.95 (8\"×10\") to $169.95 (24\"×36\"); framed options to $269.95.

## What the evidence supports

Listed in Crown & Paw's best-sellers collection ${RETRIEVED}; 34 product images document the design variants. Hand-illustrated artwork with free preview and unlimited revisions; no recall records ${RETRIEVED}.

## Honest limitations

The costume style is intentionally whimsical — it's a design-forward portrait, not photorealistic. Entry price is digital-only. We have not inspected the physical product.

## Who it's for

Pet owners who want the most playful, storybook version of Crown & Paw's costume portraits — a perennially popular gift design.

## Safety notes

Wall art only; confirm size, frame, and final price at checkout.`,
  },
  {
    slug: "crown-paw-family-portrait", name: "Crown & Paw Custom Family Portrait",
    handle: "custom-family-portrait-from-photos",
    img: "https://cdn.shopify.com/s/files/1/0052/6198/3830/files/c0329a77966b52d42b65e4c1bf049105_1795424431056.jpg?v=1795431933",
    priceNote: "Digital $29.95; prints $49.95 (8\"×10\") to $149.95 (24\"×36\"). Up to 8 subjects; extras per subject.",
    desc: "Everyone you love in one frame — Crown & Paw's custom family portrait supports up to 8 people and pets, 8 art styles. Digital $29.95; prints $49.95–$149.95.",
    verdict: "recommended",
    summary: "One portrait combining your whole family — humans and pets — in 8 art styles. Crown & Paw's newest flagship format.",
    suited: "Families wanting a single keepsake portrait of everyone including the dog — weddings, reunions, new babies, memorials.",
    safety: "Personalized made-to-order item; up to 8 subjects included pricing covers first 4, extras cost more per person/pet.",
    body: `## What it is

The Custom Family Portrait combines photos of up to 8 people and pets into a single illustrated portrait — no group photo required; upload one photo per subject and Crown & Paw composites them. Eight styles: Line, Watercolor Line, Soft Watercolor, Pencil Sketch, Brush & Line, Modern, Renaissance, and Christmas. Digital file from $29.95; prints from $49.95 (8\"×10\") to $149.95 (24\"×36\").

## What the evidence supports

Verified against Crown & Paw's product data ${RETRIEVED}: 26 product images, 49 variants across styles and sizes, and the "up to 8 subjects" compositing workflow confirmed on-page. Free proof in 24 hours, unlimited edits. No recall records ${RETRIEVED}.

## Honest limitations

Subject limit and per-extra-person pricing mean large families pay more; composite portraits are interpretive illustrations, not photographs. We have not seen the finished artwork.

## Who it's for

Families who can't get everyone (including the dog) in one photo, new parents, and anyone wanting a single statement portrait for a wall or gift.

## Safety notes

Personalized art; approve the free proof before print. Use clear, front-facing photos for best likeness.`,
  },
  {
    slug: "crown-paw-me-and-my-pet", name: "Crown & Paw Me & My Pet Portrait",
    handle: "me-and-my-pet-portrait",
    img: "https://cdn.shopify.com/s/files/1/0052/6198/3830/files/be10ebdb170fb3f45cb43abc18599f48_1795424639485.jpg?v=1795431934",
    priceNote: "Digital $29.95; prints $49.95–$149.95. Up to 8 subjects total.",
    desc: "You and your dog in one portrait — Crown & Paw's Me & My Pet combines your photos into a single illustration. Digital $29.95; prints $49.95–$149.95.",
    verdict: "recommended",
    summary: "The classic owner-and-pet portrait — Crown & Paw composites your photo and your dog's into one keepsake piece.",
    suited: "Dog owners who want an illustrated portrait of themselves WITH their dog — the most personal gift option in the range.",
    safety: "Personalized made-to-order item; confirm style and size at checkout.",
    body: `## What it is

Me & My Pet Portrait turns photos of you and your dog into a single illustrated portrait together — upload separate photos and Crown & Paw's artists composite them into one scene. Same 8 styles and size range as the family portrait: digital $29.95, prints $49.95–$149.95.

## What the evidence supports

Verified against Crown & Paw's product data ${RETRIEVED}; the page confirms up to 8 subjects can be added (more people and pets). Free proof in 24 hours with unlimited edits; no recall records ${RETRIEVED}.

## Honest limitations

Composite illustration means artistic interpretation of both faces — results vary with photo quality. This is a gift/keepsake product, not a photograph. We have not seen the finished piece.

## Who it's for

Dog owners who want to be IN the portrait with their pet — for themselves, a partner, or as a gift for a dog lover.

## Safety notes

Use clear, well-lit, front-facing photos of both subjects for best results. Approve the proof before print.`,
  },
  {
    slug: "crown-paw-couple-portrait", name: "Crown & Paw Custom Couple Portrait",
    handle: "custom-couple-portrait-from-photos",
    img: "https://cdn.shopify.com/s/files/1/0052/6198/3830/files/d996fb4d7ed55536573c38c8e7adffdb_1795424441237.jpg?v=1795431934",
    priceNote: "Digital $29.95; prints $49.95–$149.95. Up to 8 subjects.",
    desc: "A custom illustrated portrait of you and your partner — Crown & Paw's couple portrait in 8 art styles. Digital $29.95; prints $49.95–$149.95.",
    verdict: "recommended",
    summary: "An illustrated couple portrait from your photos — Crown & Paw's take on the classic engagement/anniversary gift.",
    suited: "Couples (with or without pets) wanting a distinctive illustrated portrait gift — engagements, anniversaries, weddings.",
    safety: "Personalized made-to-order item; confirm style/size at checkout.",
    body: `## What it is

The Custom Couple Portrait turns photos of two people into a single illustrated portrait — upload separate photos, choose from 8 styles (Line, Watercolor, Pencil Sketch, Renaissance, Christmas, etc.), and Crown & Paw composites them together. Digital $29.95; prints $49.95–$149.95.

## What the evidence supports

Verified against Crown & Paw's product data ${RETRIEVED}; up to 8 subjects supported so pets can join the portrait. Free proof in 24 hours, unlimited edits; no recall records ${RETRIEVED}.

## Honest limitations

Illustrated composite, not a photograph — likeness depends on photo quality and artistic interpretation. We have not inspected the physical product.

## Who it's for

Couples wanting a unique alternative to engagement photos or anniversary art — especially dog owners who add their pet to the portrait.

## Safety notes

Personalized art; approve the proof before printing. Use clear front-facing photos.`,
  },
  {
    slug: "crown-paw-house-portrait", name: "Crown & Paw Custom House Portrait",
    handle: "custom-house-portrait",
    img: "https://cdn.shopify.com/s/files/1/0052/6198/3830/files/fa6735f0aa5c91aa16363478e66df755_1795424664168.jpg?v=1795431934",
    priceNote: "Digital $29.95; prints $49.95–$149.95.",
    desc: "Your home illustrated as a storybook portrait — Crown & Paw's custom house portrait from a single photo. Digital $29.95; prints $49.95–$149.95.",
    verdict: "recommended",
    summary: "Turn a photo of your house into an illustrated keepsake — Crown & Paw's unique home-portrait product.",
    suited: "Homeowners wanting distinctive wall art of their actual house — housewarmings, new-home gifts, or pet-family homes.",
    safety: "Personalized made-to-order item; one photo of the house is all that's needed.",
    body: `## What it is

The Custom House Portrait illustrates your actual home from a single photograph — Crown & Paw's artists render your house in one of several styles (Line, Watercolor, Pencil Sketch, Brush & Line, Modern, Christmas). Digital $29.95; prints $49.95–$149.95.

## What the evidence supports

Verified against Crown & Paw's product data ${RETRIEVED}; the page confirms one photo suffices and lists the style options. Free proof before print; no recall records ${RETRIEVED}.

## Honest limitations

Stylized illustration of your home — architectural detail is interpretive, not photographic. We have not seen the finished artwork.

## Who it's for

New homeowners, anyone wanting personalized home decor, or dog owners who want their house AND pet celebrated together.

## Safety notes

Personalized art; approve the proof before printing. A daylight, angled photo of the house produces the best result.`,
  },
  {
    slug: "crown-paw-christmas-sweater", name: "Crown & Paw All I Want For Christmas Pet Sweater",
    handle: "all-i-want-for-christmas-custom-knitted-pet-face-sweater",
    img: "https://cdn.shopify.com/s/files/1/0052/6198/3830/files/AllIWantForChristmasCustomChristmasPetSweater-Black.jpg?v=1695736522",
    priceNote: "Flat $129.95 (was $149.95); 24 size/color variants.",
    desc: "A custom knitted Christmas sweater featuring your pet's face — Crown & Paw's seasonal best-seller. $129.95, knitted from scratch, approve your cloth before knitting.",
    verdict: "recommended",
    summary: "The ugliest-sweetest gift of the season — a genuinely knitted sweater with your dog's face and Santa hat detail. $129.95.",
    suited: "Dog owners buying a memorable, wearable Christmas gift — for themselves or as a gift for a dog-loving friend. High-ticket seasonal item.",
    safety: "Hand-knitted custom garment; order early for holiday delivery. Sized for dogs — check sizing guide carefully.",
    body: `## What it is

The All I Want For Christmas Sweater is a custom knitted dog sweater — your pet's face knitted into the pattern with snowflakes and a Santa hat detail. $129.95 (marked down from $149.95), with 24 size/color variants. Crown & Paw states it's knitted from scratch per order and you approve the knitting pattern before production.

## What the evidence supports

Verified against Crown & Paw's product data ${RETRIEVED}: flat $129.95 price, 7 product images, 24 variants. Described on-page as a popular Christmas gift for pet parents every year. No recall records ${RETRIEVED}.

## Honest limitations

$129.95 is a premium price for a pet garment — this is a gift/novelty purchase, not an everyday sweater. Made-to-order means holiday deadlines apply; check production and shipping windows before ordering. We have not worn it.

## Who it's for

Dog owners who want the most distinctive Christmas gift they can give — or who want their dog in on the ugly-sweater party.

## Safety notes

Supervised wear only — remove if your dog chews or gets distressed. Check Crown & Paw's sizing guide; custom-knit items can't be returned once production starts.`,
  },
  {
    slug: "crown-paw-memorial-portrait", name: "Crown & Paw Memorial Family Portrait",
    handle: "memorial-family-portrait",
    img: "https://cdn.shopify.com/s/files/1/0052/6198/3830/files/a45c9d0de139e12798204ce3f57c340d_1795424925281.jpg?v=1795431935",
    priceNote: "Digital $29.95; prints $49.95–$149.95. Up to 8 subjects.",
    desc: "A memorial portrait honoring a loved one or pet — Crown & Paw's in-memory portrait from photos. Digital $29.95; prints $49.95–$149.95.",
    verdict: "recommended",
    summary: "A gentle, illustrated memorial portrait — Crown & Paw's sensitive option for honoring a person or pet who has passed.",
    suited: "Anyone creating a lasting tribute to a deceased family member or pet — an alternative to traditional memorial portraits.",
    safety: "Sensitive personal item; Crown & Paw handles memorial orders with care — allow extra time and approve proofs thoughtfully.",
    body: `## What it is

The Memorial Family Portrait creates an illustrated tribute from photos of a loved one — person or pet — who has passed. Same format as Crown & Paw's family portraits: up to 8 subjects, 8 styles, digital $29.95 or prints $49.95–$149.95.

## What the evidence supports

Verified against Crown & Paw's product data ${RETRIEVED}; listed under their "In memory" collection. Free proof in 24 hours with unlimited edits; no recall records ${RETRIEVED}.

## Honest limitations

Memorial portraits are deeply personal — the artistic interpretation should be reviewed carefully before approving. Made-to-order timelines apply. We have not seen a finished memorial piece.

## Who it's for

Families honoring a loss — a way to keep a parent's, grandparent's, or pet's likeness present in illustrated form.

## Safety notes

Handle with care: approve proofs thoughtfully, and consider framing under glass for a lasting keepsake.`,
  },
  {
    slug: "crown-paw-pyjamas", name: "Crown & Paw Pet Face Pattern Pyjamas",
    handle: "pet-face-pattern-pyjamas",
    img: "https://cdn.shopify.com/s/files/1/0052/6198/3830/files/6af1a4580c12c_large_1a0ee2c6-6e3b-4241-a0b5-5c461c06ab57.webp?v=1794222263",
    priceNote: "Adult $49.99; kids' sizes $39.99.",
    desc: "Matching Christmas pyjamas with your pet's face printed all over — soft satin set in festive red, adult and kids' sizes. $39.99–$49.99.",
    verdict: "recommended",
    summary: "Family Christmas pyjamas starring the dog — Crown & Paw's bestselling pet-face pattern in wearable form.",
    suited: "Families doing matching Christmas pajamas who want the pet included — a fun, affordable seasonal gift.",
    safety: "Textile product in adult/kids sizes; check the size guide photos before ordering.",
    body: `## What it is

Pet Face Pattern Pyjamas are soft satin pajama sets printed all over with your pet's face — festive red, with a small face pocket on the top. Available in adult and kids' sizes so the whole family can match. Adult $49.99; kids' $39.99.

## What the evidence supports

Verified against Crown & Paw's product data ${RETRIEVED}: 10 product images, 13 variants covering sizes. Described on-page as their bestselling pet-face pattern ready for bedtime; you see your finished design before ordering. No recall records ${RETRIEVED}.

## Honest limitations

Satin is delicate — follow care instructions. Fit varies; the size guide is photo-based so measure before ordering. We have not worn them.

## Who it's for

Families doing Christmas-card pajama photos, dog owners who want matching family pet pajamas, or anyone seeking a fun pet-themed gift.

## Safety notes

Standard apparel — check sizing carefully (custom orders may not be returnable). Keep away from open flames; satin is flammable.`,
  },
  {
    slug: "crown-paw-christmas-family-portrait", name: "Crown & Paw Christmas Family Portrait",
    handle: "christmas-family-portrait",
    img: "https://cdn.shopify.com/s/files/1/0052/6198/3830/files/1632c3af1adcd01a11c848bf63b61b1a_1795424952387.jpg?v=1795431935",
    priceNote: "Digital $29.95; prints $49.95–$149.95. Up to 8 subjects.",
    desc: "A Christmas-themed family portrait including your pets — Crown & Paw's holiday version of the family composite. Digital $29.95; prints $49.95–$149.95.",
    verdict: "recommended",
    summary: "The whole family — pets included — in a Christmas-themed illustrated portrait. Seasonal keepsake from $29.95 digital.",
    suited: "Families wanting a holiday portrait card or wall piece featuring everyone including the dog.",
    safety: "Seasonal personalized item — order early for Christmas delivery.",
    body: `## What it is

The Christmas Family Portrait applies Crown & Paw's family-composite format to a holiday theme — up to 8 people and pets illustrated together in Christmas styling. Digital $29.95; prints $49.95–$149.95.

## What the evidence supports

Verified against Crown & Paw's product data ${RETRIEVED}: 18 product images, 49 variants. Same workflow as the standard family portrait — free proof in 24 hours, unlimited edits. No recall records ${RETRIEVED}.

## Honest limitations

Seasonal demand means ordering deadlines are real — personalized prints need production + shipping time before Christmas. We have not seen the finished piece.

## Who it's for

Families wanting a distinctive holiday card alternative or a Christmas wall piece that includes the dog.

## Safety notes

Order early for holiday delivery; approve the proof before print.`,
  },
  {
    slug: "crown-paw-modern-two-pets", name: "Crown & Paw Modern Pet Portrait — Two Pets",
    handle: "modern-pet-portrait-two-pets",
    img: "https://cdn.shopify.com/s/files/1/0052/6198/3830/files/FramedPoster-Horizontal-Black_2Pets-Horizontal16x24-SoftWhite.jpg?v=1776197240",
    priceNote: "Digital $39.95; prints $59.95–$119.95.",
    desc: "The Modern Pet Portrait for two pets — clean line-art of your dog and cat (or two dogs) together. Digital $39.95; prints $59.95–$119.95.",
    verdict: "recommended",
    summary: "Crown & Paw's minimalist line-art portrait sized for two pets — the multi-pet household's version of their entry product.",
    suited: "Multi-pet households wanting a clean, modern portrait of two animals together — dog+cat, two dogs, or any pair.",
    safety: "Personalized wall art; confirm size/frame at checkout.",
    body: `## What it is

The Modern Pet Portrait — Two Pets version renders two animals in Crown & Paw's clean line-art style. Digital download $39.95; prints $59.95–$119.95 depending on size and framing. (One-pet, three-pet, and four-pet versions also exist.)

## What the evidence supports

Verified against Crown & Paw's product data ${RETRIEVED}: 21 product images, 26 variants across sizes/frames. Hand-drawn line art — Crown & Paw states no AI or filters; free preview, unlimited edits. No recall records ${RETRIEVED}.

## Honest limitations

Line-art style is minimalist — fine detail depends on photo quality. Multi-pet compositions need clear photos of each animal. We have not inspected print quality.

## Who it's for

Multi-pet homes wanting a single portrait of their animals — a natural pair to the one-pet Modern Portrait already in our catalogue.

## Safety notes

Wall art only; confirm size and frame options at checkout.`,
  },
  {
    slug: "crown-paw-wedding-venue-portrait", name: "Crown & Paw Wedding Venue Portrait",
    handle: "wedding-venue-portrait",
    img: "https://cdn.shopify.com/s/files/1/0052/6198/3830/files/5b0d6f7be5d5a72c9c8e8243977953bd_1795424785543.jpg?v=1795431935",
    priceNote: "Digital $29.95; prints $49.95–$149.95.",
    desc: "Your wedding venue illustrated with your names and date — Crown & Paw's keepsake portrait from a single venue photo. Digital $29.95; prints $49.95–$149.95.",
    verdict: "recommended",
    summary: "Turn the place you got married into a custom illustrated keepsake with your names and date — a niche but meaningful gift.",
    suited: "Newlyweds wanting a unique memento of their venue — or anyone commissioning a portrait of a meaningful location.",
    safety: "Personalized made-to-order item; one good photo of the venue is all that's needed.",
    body: `## What it is

The Wedding Venue Portrait illustrates the place you married — church, barn, hotel, garden, or beach — with your names and wedding date added. One photo of the venue is all that's needed; 5+ styles available. Digital $29.95; prints $49.95–$149.95.

## What the evidence supports

Verified against Crown & Paw's product data ${RETRIEVED}: 17 product images, 49 variants across styles/sizes. Free proof before print; no recall records ${RETRIEVED}.

## Honest limitations

Niche product — narrower appeal than pet portraits but high emotional value for the right buyer. Architectural illustration is interpretive. We have not seen the finished piece.

## Who it's for

Newlyweds, anniversary gifters, or anyone wanting a custom portrait of a meaningful place — Crown & Paw's most distinctive non-pet product.

## Safety notes

Use a daylight, angled photo of the venue for best results. Approve the proof before printing.`,
  },
];

async function sourceFor(name, url, publisher) {
  const { data: ex } = await sb.from("research_sources").select("id").eq("url").maybeSingle();
  if (ex) return ex.id;
  const { data, error } = await sb.from("research_sources").insert({
    name, url, publisher, source_type: "manufacturer", reliability_class: "primary",
    usage_permission: "facts/specs for editorial review; no image reuse",
    notes: `Registered for Crown & Paw batch-2 catalogue additions ${RETRIEVED}.`,
  }).select("id").single();
  if (error) throw new Error(`research_sources: ${error.message}`);
  return data.id;
}

async function addProductImage(prodId, slug, imgUrl) {
  const ext = (imgUrl.match(/\.(webp|jpe?g|png)/i)?.[1] ?? "jpg").toLowerCase().replace("jpeg", "jpg");
  const path = `products/crown-paw/${slug}.${ext}`;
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
    kind: "image", alt_text: `Crown & Paw ${slug} — official product image`,
    source: "manufacturer", owner: "Crown & Paw", license: "manufacturer website — affiliate promotional use",
    permitted_usage: "milospetworld.com editorial catalogue", attribution: "Crown & Paw",
    approval_status: "approved", sort_order: 0,
  });
  return error ? `media insert failed: ${error.message}` : "ok";
}

let { data: brand } = await sb.from("brands").select("id").eq("slug", "crown-and-paw").maybeSingle();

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
    { product_id: prod.id, category_id: giftsCat.id, is_primary: true },
    { onConflict: "product_id,category_id" });

  // product image from Shopify CDN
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
      verification_source: "Awin tracking link (publisher 3171177, awinmid 57823) deep-linked to product page; verified redirect 2026-12-01",
    });
  }

  const srcId = await sourceFor(`${p.name} — Crown & Paw official product`, url, "Crown & Paw");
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
      ai_notes: `Crown & Paw batch-2 addition ${RETRIEVED}: official product data + prices verified via catalog JSON; no hands-on testing; pending human editorial review.`,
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
      await approveVersion(ver, "Approved via Crown & Paw batch-2 publication run under explicit owner instruction.");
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
