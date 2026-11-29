// Applies staff-verified prices to product_offers (Sprint: price research).
// Only writes price facts — offer_status stays 'draft' until the owner
// activates offers with real affiliate links in /admin/affiliates.
// Run: node scripts/apply-verified-prices.mjs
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
const TODAY = new Date().toISOString();

// slug -> [price_usd, billing_note, source_url]
const PRICES = {
  // digital
  "brain-training-for-dogs": [67.0, "one-time", "https://braintraining4dogs.com/get-btfd/"],
  "dunbar-academy": [20.0, "monthly subscription (annual ~$150/yr; lifetime $197 option)", "https://www.dunbaracademy.com/"],
  "fenzi-dog-sports-academy": [65.0, "entry tier; courses $49-$260 depending on tier", "https://www.fenzidogsportsacademy.com/help-page"],
  "k9-of-mine-30-things": [49.99, "one-time (alternate page lists $99)", "https://k9ofmine.thinkific.com/courses/30-things-to-teach-your-dog-in-30-days"],
  "k9-training-institute": [297.0, "one-time Basic package (Premium $387 / Deluxe $687)", "https://k9ti.org/select-package/"],
  "pupford-academy": [9.99, "monthly subscription (lifetime promo $99.99)", "https://pupford.com/pages/pupford-academy"],
  "spiritdog-training": [9.0, "per-course one-time; range $9-$149", "https://spiritdogtraining.com/mastering-potty-training-course/"],
  "three-lost-dogs-academy": [24.0, "monthly membership (annual $147/yr)", "https://3lostdogsacademy.com/join-the-academy/"],
  // physical
  "chuckit-indoor-roller": [12.99, "one-time, medium", "https://www.petmate.com/products/chuckit-indoor-roller-dog-toy"],
  "chuckit-ultra-ball": [8.99, "one-time, 1-pack MSRP (varies by size/pack)", "https://www.petmatepartners.com/17030.html"],
  "chuckit-ultra-ball-launcher": [17.99, "one-time, 18in medium", "https://www.petmate.com/products/chuckit-ultra-launcher-with-tennis-ball-18m"],
  "four-paws-nail-clippers": [9.99, "one-time (Amazon listing)", "https://www.amazon.com/Four-Paws-Stainless-Steel-Trimmers/dp/B000NGQJY2"],
  "hertzko-self-cleaning-slicker-brush": [14.99, "one-time (Amazon listing)", "https://www.amazon.com/Hertzko-Self-Cleaning-Slicker-Brush/dp/B08PDPVJHF"],
  "k-and-h-cooling-pet-bed": [15.95, "one-time, 'from' price small size", "https://khpet.com/products/coolin-pet-pad"],
  "k-and-h-orthopedic-bolster-bed": [49.72, "one-time, small (Walmart; may be discontinued)", "https://www.walmart.com/ip/K-H-Ortho-Bolster-Sleeper/24904914"],
  "kong-classic-dog-toy": [7.96, "one-time, sale price XS (regular ~$10.60)", "https://www.kongcompany.com/kong-classic/"],
  "kong-flyer": [11.96, "one-time, sale price small (regular higher)", "https://www.kongcompany.com/kong-flyer/"],
  "kong-wobbler": [17.96, "one-time, sale price small (large $24.96)", "https://www.kongcompany.com/wobbler/"],
  "kong-wubba": [9.96, "one-time, small size", "https://www.kongcompany.com/wubba/"],
  "kurgo-tru-fit-smart-harness": [17.52, "one-time, base size (range $17.52-$20.21)", "https://www.kurgo.com/p/tru-fit-smart-dog-walking-harness/K00025"],
  "lickimat": [9.99, "one-time, US storefront (lickimat.us)", "https://lickimat.us/products/classic-soother"],
  "nina-ottosson-dog-brick": [16.99, "one-time, level 2 blue (MSRP $19.99)", "https://outwardhound.com/dog-brick.html"],
  "outward-hound-fun-feeder-slo-bowl": [3.5, "one-time, sale price small/medium", "https://outwardhound.com/fun-feeder-slo-bowl-slow-feeder-dog-bowl/"],
  "outward-hound-hide-a-squirrel": [7.5, "one-time, sale price", "https://outwardhound.com/hide-a-squirrel-plush-puzzle-toy/"],
  "petmate-replendish-gravity-feeder": [24.99, "one-time, 'from' price", "https://www.petmate.com/collections/gravity-dog-feeders-waterers"],
  "petsafe-clik-r-clicker": [2.99, "one-time", "https://www.petsafe.com/product/clik-r/?sku=CLKR-RTL"],
  "petsafe-easy-walk-harness": [20.69, "one-time, small (varies by size/color)", "https://www.petsafe.com/p/easy-walk-harness/EWH-HC-S-TEL/"],
  "petsafe-gentle-leader-headcollar": [19.99, "one-time, small (range $17.99-$19.99)", "https://www.petsafe.com/p/gentle-leader-headcollar/GL-Q-HC-S-APL/"],
  "petsafe-healthy-pet-simply-feed": [95.99, "one-time, 24-cup", "https://www.petsafe.com/p/healthy-pet-simply-feed/PFD00-14574/"],
  "ruffwear-front-range-harness": [59.99, "one-time, MSRP (sitewide sale $44.99)", "https://ruffwear.com/products/front-range-everyday-dog-harness"],
  "trixie-activity-flip-board": [10.59, "one-time (Walmart listing)", "https://www.walmart.com/ip/TRIXIE-Dog-Activity-Flip-Board-Strategy-Game-Level-2-Dog-Puzzle-Toy-Treat-Dispenser/44629551"],
  "west-paw-toppl": [20.95, "one-time, single", "https://www.westpaw.com/collections/zogoflex-dog-toys/products/toppl-treat-toy"],
};

const { data: products } = await sb.from("products").select("id,slug");
const bySlug = Object.fromEntries(products.map((p) => [p.slug, p.id]));

let ok = 0, miss = [];
for (const [slug, [usd, note, src]] of Object.entries(PRICES)) {
  const pid = bySlug[slug];
  if (!pid) { miss.push(slug); continue; }
  const { data: offers } = await sb.from("product_offers").select("id").eq("product_id", pid);
  if (!offers?.length) { miss.push(slug + " (no offer)"); continue; }
  const minor = Math.round(usd * 100);
  const { error } = await sb.from("product_offers").update({
    price_amount_minor: minor,
    price_currency: "USD",
    price_display_eligibility: "allowed",
    last_verified_at: TODAY,
    verification_source: `verified ${TODAY.slice(0, 10)} — ${src} — ${note}`,
  }).eq("product_id", pid);
  if (error) { console.log("ERR", slug, error.message); continue; }
  ok++;
  console.log("OK", slug, `$${usd}`, `(${note})`);
}
console.log(`done: ${ok} prices applied, missing: ${miss.join(", ") || "none"}`);
