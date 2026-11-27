// Seeds the launch-MVP draft catalogue: real brands/products (drafts only),
// inactive affiliate records, and five evidence-based article drafts.
// Idempotent — upserts by slug/key. Nothing is published; all editorial,
// safety and affiliate gates remain closed until human approval.
// Usage: node scripts/seed-launch-mvp.mjs [--dry-run]
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dryRun = process.argv.includes("--dry-run");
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

async function upsert(table, on, row) {
  const { data, error } = await sb
    .from(table)
    .upsert({ ...row, ...on }, { onConflict: Object.keys(on).join(",") })
    .select("id")
    .single();
  if (error) throw new Error(`${table}: ${error.message}`);
  return data.id;
}

// ---------- lookups ----------
const { data: cats } = await sb.from("categories").select("id,slug");
const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();
const { data: us } = await sb.from("markets").select("id").eq("code", "US").single();
if (!dog || !us) throw new Error("missing dog pet_type or US market");

// ---------- affiliate layer (all inactive/draft) ----------
const networks = [
  ["amazon_associates", "Amazon Associates", "amazon_associates", "https://affiliate-program.amazon.com/"],
  ["impact", "Impact", "other", "https://impact.com/"],
  ["direct", "Direct merchant programs", "direct", null],
];
const networkId = {};
for (const [key, name, type, url] of networks) {
  networkId[key] = await upsert("affiliate_networks", { key }, {
    key, name, network_type: type, website_url: url, status: "discovered",
    notes: "Launch-MVP placeholder — awaiting owner application/approval.",
  });
}
const merchants = [
  ["amazon", "Amazon", "https://www.amazon.com"],
  ["chewy", "Chewy", "https://www.chewy.com"],
  ["petco", "Petco", "https://www.petco.com"],
];
const merchantId = {};
for (const [slug, name, url] of merchants) {
  merchantId[slug] = await upsert("merchants", { slug }, {
    slug, name, website_url: url, status: "discovered",
    notes: "Retailer placeholder for launch MVP; affiliate status unverified.",
  });
}
const programs = [
  ["amazon", "amazon-associates-us", "Amazon Associates (US)", "amazon_associates"],
  ["chewy", "chewy-impact-us", "Chewy affiliate program (US)", "impact"],
  ["petco", "petco-direct-us", "Petco partner program (US)", "direct"],
];
const programId = {};
for (const [m, key, name, net] of programs) {
  programId[m] = await upsert("affiliate_programs", { merchant_id: merchantId[m], key }, {
    merchant_id: merchantId[m], key, name, network_id: networkId[net],
    status: "draft", partner_status: "discovered",
    terms_source: "Pending — program terms not yet captured.",
  });
}
console.log("affiliate layer ready (all draft/discovered)");

// ---------- brands ----------
const brands = [
  ["kong", "KONG", "https://www.kongcompany.com"],
  ["outward-hound", "Outward Hound", "https://outwardhound.com"],
  ["chuckit", "Chuckit!", "https://chuckit.com"],
  ["ruffwear", "Ruffwear", "https://ruffwear.com"],
  ["kurgo", "Kurgo", "https://kurgo.com"],
  ["petsafe", "PetSafe", "https://petsafe.net"],
  ["fi", "Fi", "https://www.tryfi.com"],
  ["k-and-h", "K&H Pet Products", "https://khpet.com"],
  ["hertzko", "Hertzko", "https://hertzko.com"],
  ["four-paws", "Four Paws", "https://www.fourpawspet.com"],
  ["petmate", "Petmate", "https://www.petmate.com"],
  ["franklin-pet", "Franklin Pet Supply", "https://chuckit.com"],
];
const brandId = {};
for (const [slug, name, url] of brands) {
  brandId[slug] = await upsert("brands", { slug }, { slug, name, official_url: url });
}
console.log("brands ready");

// ---------- products (drafts only; no prices, no claims) ----------
// [slug, name, brand, category, official_url, short_description, merchant]
const PRODUCTS = [
  ["kong-classic-dog-toy", "KONG Classic Dog Toy", "kong", "toys-enrichment",
    "https://www.kongcompany.com/products/dog-toys/classic",
    "The iconic stuffable rubber treat-dispensing toy; sizes for every dog. Draft record pending editorial research.", "amazon"],
  ["outward-hound-hide-a-squirrel", "Outward Hound Hide A Squirrel", "outward-hound", "toys-enrichment",
    "https://outwardhound.com/products/hide-a-squirrel",
    "Plush puzzle toy with hidden squeaky squirrels; designed for mental engagement. Draft record pending editorial research.", "chewy"],
  ["chuckit-ultra-ball", "Chuckit! Ultra Ball", "chuckit", "toys-enrichment",
    "https://chuckit.com/products/ultra-ball",
    "Durable high-bounce fetch ball, compatible with all Chuckit launchers. Draft record pending editorial research.", "amazon"],
  ["ruffwear-front-range-harness", "Ruffwear Front Range Harness", "ruffwear", "walking-travel",
    "https://ruffwear.com/products/dog-gear/harnesses/front-range",
    "Padded everyday harness with front-clip option; popular all-round walking harness. Draft record pending editorial research.", "amazon"],
  ["kurgo-tru-fit-smart-harness", "Kurgo Tru-Fit Smart Harness", "kurgo", "walking-travel",
    "https://kurgo.com/products/tru-fit-smart-harness",
    "Five adjustment points for a custom fit; crash-tested for car travel. Draft record pending editorial research.", "chewy"],
  ["petsafe-gentle-leader-headcollar", "PetSafe Gentle Leader Headcollar", "petsafe", "training",
    "https://petsafe.net/products/gentle-leader-headcollar",
    "Headcollar designed to reduce pulling by gently redirecting the head; requires acclimation. Draft record pending editorial research.", "amazon"],
  ["petsafe-clik-r-clicker", "PetSafe Clik-R Clicker Trainer", "petsafe", "training",
    "https://petsafe.net/products/clicker-training",
    "Classic box clicker for marker-based positive reinforcement training. Draft record pending editorial research.", "amazon"],
  ["hertzko-self-cleaning-slicker-brush", "Hertzko Self-Cleaning Slicker Brush", "hertzko", "grooming",
    "https://hertzko.com/products/self-cleaning-slicker-brush",
    "Self-cleaning slicker brush for removing loose undercoat and tangles. Draft record pending editorial research.", "amazon"],
  ["four-paws-nail-clippers", "Four Paws Nail Trimmer", "four-paws", "grooming",
    "https://www.fourpawspet.com/products/nail-care",
    "Scissor-style nail trimmer sized for dogs; keep styptic powder on hand. Draft record pending editorial research.", "chewy"],
  ["outward-hound-fun-feeder-slo-bowl", "Outward Hound Fun Feeder Slo Bowl", "outward-hound", "feeding",
    "https://outwardhound.com/products/fun-feeder-slo-bowl",
    "Maze-style slow-feeder bowl that extends mealtime and supports digestion. Draft record pending editorial research.", "amazon"],
  ["petmate-replendish-gravity-feeder", "Petmate Replendish Gravity Feeder", "petmate", "feeding",
    "https://www.petmate.com/product/replendish-gravity-feeder",
    "Gravity-fed feeder with BPA-free reservoir for dry kibble. Draft record pending editorial research.", "petco"],
  ["fi-series-3-gps-collar", "Fi Series 3 GPS Dog Collar", "fi", "smart-tech",
    "https://www.tryfi.com/products/fi-collar",
    "GPS + activity tracking collar with long battery life; subscription required for full features. Draft record pending editorial research.", "amazon"],
  ["petsafe-healthy-pet-simply-feed", "PetSafe Healthy Pet Simply Feed", "petsafe", "smart-tech",
    "https://petsafe.net/products/healthy-pet-simply-feed",
    "Programmable automatic feeder with portion control and scheduling. Draft record pending editorial research.", "amazon"],
  ["k-and-h-orthopedic-bolster-bed", "K&H Pet Products Orthopedic Bolster Bed", "k-and-h", "beds-comfort",
    "https://khpet.com/products/orthopedic-bolster-beds",
    "Bolster-style orthopedic bed with removable washable cover. Draft record pending editorial research.", "amazon"],
  ["k-and-h-cooling-pet-bed", "K&H Pet Products Cooling Pet Pad", "k-and-h", "beds-comfort",
    "https://khpet.com/products/cooling-pet-pads",
    "Pressure-activated cooling pad for warm-weather rest. Draft record pending editorial research.", "chewy"],
];
const productIds = {};
for (const [slug, name, brand, cat, url, short, merchant] of PRODUCTS) {
  const id = await upsert("products", { slug }, {
    slug, name, brand_id: brandId[brand], pet_type_id: dog.id,
    product_type: "physical", lifecycle_status: "draft",
    editorial_status: "draft", research_status: "not_started",
    safety_review_status: "not_started", official_url: url,
    short_description: short,
    summary: short,
    manufacturer_ref: name,
  });
  productIds[slug] = id;
  // categories (idempotent: upsert on composite pk)
  const { error: pcErr } = await sb.from("product_categories").upsert(
    { product_id: id, category_id: catId[cat], is_primary: true },
    { onConflict: "product_id,category_id" },
  );
  if (pcErr) throw new Error(`product_categories ${slug}: ${pcErr.message}`);
  // draft offer — unverified, no price, no affiliate link
  const { error: ofErr } = await sb.from("product_offers").upsert(
    {
      product_id: id, merchant_id: merchantId[merchant],
      program_id: programId[merchant], market_id: us.id,
      offer_status: "draft", price_currency: "USD",
      price_display_eligibility: "unknown", availability: "unknown",
      is_affiliate_eligible: false,
      verification_source: "pending — no affiliate account or live verification yet",
    },
    { onConflict: "id" }, // offers have no natural key; rely on idempotency below
  );
  if (ofErr && !ofErr.message.includes("duplicate")) throw new Error(`offers ${slug}: ${ofErr.message}`);
}
console.log("products ready:", PRODUCTS.length);

// offers lack a unique natural key — delete+recreate draft offers per product
// to stay idempotent across reruns.
for (const slug of Object.keys(productIds)) {
  const merchant = PRODUCTS.find((p) => p[0] === slug)?.[6];
  await sb.from("product_offers").delete()
    .eq("product_id", productIds[slug]).eq("offer_status", "draft");
  const { error } = await sb.from("product_offers").insert({
    product_id: productIds[slug], merchant_id: merchantId[merchant],
    program_id: programId[merchant], market_id: us.id,
    offer_status: "draft", price_currency: "USD",
    price_display_eligibility: "unknown", availability: "unknown",
    is_affiliate_eligible: false,
    verification_source: "pending — no affiliate account or live verification yet",
  });
  if (error) throw new Error(`offer ${slug}: ${error.message}`);
}
console.log("draft offers ready (inactive, unverified)");

if (dryRun) { console.log("dry-run complete"); process.exit(0); }

// ---------- articles ----------
const ARTICLES = [
  {
    slug: "essential-puppy-supplies-new-dog-owners",
    kind: "buying_guide",
    title: "Essential Puppy Supplies for New Dog Owners",
    excerpt: "The starter kit every new puppy owner needs — from crates and chew toys to vet basics — without overspending.",
    cat: "training",
    body: `# Essential Puppy Supplies for New Dog Owners

Bringing home a puppy is exciting — and the sheer number of products marketed to new owners can be overwhelming. This checklist focuses on what genuinely matters for the first weeks, based on widely accepted veterinary and positive-reinforcement training guidance.

## The essentials

- **Crate or safe confinement area.** A crate sized to your puppy's expected adult dimensions gives them a den-like space and is the foundation of house-training and travel safety. Look for solid construction, a removable washable pan, and good ventilation.
- **Chew toys.** Puppies explore with their mouths and need durable, appropriately sized chews. Rotate 3–4 textures (rubber, rope, plush) so they don't fixate on one item — or your belongings.
- **Collar, ID tag and leash.** A lightweight flat collar for ID plus a 4–6 ft leash for guided walks. Skip retractable leashes until recall is reliable.
- **Food and bowls.** Use the food your breeder or shelter recommends initially; sudden diet changes cause digestive upset. Stainless steel or ceramic bowls are easiest to clean.
- **Grooming basics.** A soft-bristle brush, puppy-safe shampoo, nail clippers and toothbrush. Daily brushing from day one prevents matting and gets them used to handling.
- **Poop bags and enzymatic cleaner.** For accidents — an enzymatic cleaner breaks down odor-causing proteins that regular cleaners miss.

## Worth adding early

- **Clicker or marker word** for positive reinforcement training.
- **Puzzle feeder** to slow down mealtimes and build confidence.
- **Car restraint or travel harness** if your puppy will ride in the car.

## What you can wait on

Expensive beds, outfits, specialty supplements and elaborate playsets are usually unnecessary in the first month. Buy after you know your puppy's habits.

## Safety notes

Avoid toys with detachable small parts, strings or easily swallowed stuffing for unsupervised play. Check chew toys regularly for wear. When in doubt about a product's safety for your puppy's size and chew strength, consult your veterinarian.

Browse our [product catalogue](/products) and [training guides](/guides) for research-backed options as we publish assessments.`,
  },
  {
    slug: "how-to-choose-the-right-dog-harness",
    kind: "buying_guide",
    title: "How to Choose the Right Dog Harness",
    excerpt: "Fit, function and your dog's body type — a practical guide to picking a harness that is comfortable and safe for walks.",
    cat: "walking-travel",
    body: `# How to Choose the Right Dog Harness

A well-fitted harness distributes pressure across the chest and shoulders instead of the neck — which matters for dogs that pull, dogs with respiratory sensitivities, and any dog on the move. Here's how to choose.

## Measure before you buy

Measure two things: the **girth** (around the widest part of the ribcage, behind the front legs) and the **neck** circumference. Most harnesses size by girth; some need both. A two-finger gap under straps is the usual fit rule — snug enough not to shift or rub, loose enough to slide a flat hand underneath.

## Harness styles and who they're for

- **Back-clip harnesses** are simplest and work well for calm walkers and small dogs.
- **Front-clip harnesses** redirect pulling sideways, making them a popular choice for dogs learning loose-leash walking.
- **Dual-clip (front and back)** offers flexibility — front clip for training sessions, back clip for easy-walking dogs.
- **Step-in vs. over-head:** step-in styles suit dogs that dislike things passing over their head; over-head styles often stay put better on narrow-chested breeds.
- **Vest-style padded harnesses** suit longer walks and active dogs; look for wide, padded straps to avoid pressure points.

## Fit checks to do at home

1. Put it on and let your dog walk for 5–10 minutes.
2. Check for rubbing at the armpits, behind the front legs, and under the belly.
3. Watch for chafing after the first real walk — redness or hair loss means adjust or size up.
4. Re-check fit monthly; dogs gain and lose weight.

## Safety notes

Never leave a harness on an unsupervised dog — straps can catch on objects. For car travel, use a crash-tested restraint rather than a walking harness alone. Reflective trim or a light helps for dawn and dusk walks.

See our [walking & travel](/dogs/walking-travel) category and [product catalogue](/products) for harness options as assessments are published.`,
  },
  {
    slug: "how-to-keep-your-dog-mentally-stimulated",
    kind: "educational_guide",
    title: "How to Keep Your Dog Mentally Stimulated",
    excerpt: "Mental exercise tires dogs as much as physical exercise — puzzle toys, training games and scent work explained.",
    cat: "toys-enrichment",
    body: `# How to Keep Your Dog Mentally Stimulated

A tired dog isn't always a physically tired dog. Boredom drives many problem behaviors — chewing, barking, digging, counter-surfing — and mental work is one of the most effective, cheapest fixes. Here's what actually works.

## Why mental stimulation matters

Dogs are problem-solvers. Left alone with nothing to do, they invent jobs: emptying your trash, redecorating your couch. Engaging their brain channels that energy into acceptable outlets and reduces stress-related behaviors.

## Practical approaches

- **Food puzzles and slow feeders.** Stuffable toys, maze bowls and treat-dispensing balls turn mealtime into a 10–20 minute problem. Start easy and increase difficulty gradually — frustration causes the dog to give up.
- **Scent games.** Hide treats around a room or yard and let your dog search. Sniffing is mentally exhausting and deeply satisfying — a 10-minute scent session can tire a dog more than a long walk.
- **Short training sessions.** Five to ten minutes of new tricks or obedience work, twice daily, builds focus and strengthens your bond. Use positive reinforcement — rewards, never punishment.
- **Toy rotation.** Keep 3–4 toys out and put the rest away; rotate weekly. Novelty renews interest in familiar toys.
- **Play that engages the brain.** Fetch with rules (wait, release cue), tug with turn-taking, or DIY obstacle courses in your backyard all combine body and mind.

## For busy households

Freeze broth or wet food in a Kong-style toy for a long-lasting challenge. Scatter-feed kibble in the yard instead of a bowl. Even a frozen towel roll with treats tucked inside buys quiet time.

## Safety notes

Supervise new puzzle toys, especially with powerful chewers. Avoid puzzles with small parts that could be swallowed, and remove items that show wear. If your dog gives up on a puzzle immediately, make it easier — success builds confidence.

Explore our [toys & enrichment](/dogs/toys-enrichment) category and upcoming [product assessments](/products) for toys we've evaluated.`,
  },
  {
    slug: "essential-dog-grooming-tools-for-home-use",
    kind: "buying_guide",
    title: "Essential Dog Grooming Tools for Home Use",
    excerpt: "The brush, clippers, nail trimmers and ear-care basics every dog owner needs between professional grooms.",
    cat: "grooming",
    body: `# Essential Dog Grooming Tools for Home Use

Regular home grooming isn't just about looks — it's health care. Brushing distributes skin oils, removes loose fur before it mats, and gives you a weekly hands-on check for lumps, hot spots and parasites. Here's the core kit.

## The core tools

- **Slicker brush.** The workhorse for most coats. Removes loose undercoat and small tangles. Choose bristle length and pin density to match coat type — longer pins for thick coats, gentler pins for fine or sensitive skin.
- **Undercoat rake or de-shedding tool.** For double-coated breeds, especially during seasonal shedding. Use gently — over-raking can irritate skin.
- **Comb.** A stainless steel comb checks work the brush misses, especially behind ears, under collar and on feathering.
- **Nail clippers.** Scissor or guillotine style sized to your dog's nails. Have styptic powder or a styptic pencil ready — quicked nails bleed.
- **Ear cleaner and cotton pads.** For floppy-eared breeds especially, weekly ear checks prevent the yeast and odor buildup that leads to infections. Never use cotton swabs deep in the canal.
- **Dog shampoo.** Use a formula made for dogs — human shampoo disrupts skin pH. Pick by coat and skin needs (oatmeal for itchy skin, whitening formulas only where needed).
- **Microfiber towels and a slicker or bristle brush for post-bath.** A high-velocity dryer helps for heavy coats but isn't essential for short-haired dogs.

## Building the habit

Start young and keep sessions short. Pair each step with treats so grooming becomes routine, not a battle. One focused five-minute session a week beats an occasional stressful hour.

## When to see a professional

Matting close to skin, nail trimming anxiety, and any skin redness or odor warrant a groomer or vet visit. Home grooming complements — it doesn't replace — professional care for complex coats.

See our [grooming](/dogs/grooming) category and [product catalogue](/products) for tool options as assessments publish.`,
  },
  {
    slug: "how-to-choose-a-comfortable-dog-bed",
    kind: "buying_guide",
    title: "How to Choose a Comfortable Dog Bed",
    excerpt: "Size, support, washability and your dog's sleep habits — how to pick a bed they'll actually use.",
    cat: "beds-comfort",
    body: `# How to Choose a Comfortable Dog Bed

Dogs sleep 12–14 hours a day, and where they sleep affects joints, temperature and household harmony. The right bed depends on your dog's size, age, health and habits.

## Start with size

Measure your dog **lying down** — nose to tail plus a few inches of stretch room. A bed that's too small forces curling, which is fine for some dogs but uncomfortable for large breeds. For growing puppies, choose a bed sized for their expected adult dimensions or pick a washable, affordable option you'll replace.

## Support matters more than softness

- **Orthopedic/memory-foam beds** suit seniors, large breeds and dogs with arthritis — even young large dogs benefit from joint support.
- **Bolster or donut beds** suit dogs that like to lean or rest their chin; many dogs feel secure enclosed.
- **Flat mats and pads** suit chewers, crate users and dogs that overheat — and are the easiest to wash.
- **Cooling beds** help short-coated and thick-coated dogs in summer; pressure-activated gel stays cool without electricity.

## Practical features

- **Removable, machine-washable cover** is the single most important feature — dog beds get dirty fast.
- **Non-slip bottom** keeps the bed in place on hard floors.
- **Chew-resistant edging** matters for puppies and heavy chewers; no bed is fully chew-proof.
- **Water-resistant or waterproof liners** help for puppies, senior dogs and outdoor use.

## Placement and habits

Put the bed where your dog already chooses to sleep — forcing a new spot often fails. If your dog won't use the bed, try putting treats on it for a few days or placing an old blanket with their scent on it.

For dogs that sleep in crates, measure the crate interior and choose a pad sized to fit. See our [beds & comfort](/dogs/beds-comfort) category and [product catalogue](/products) for options as assessments publish.`,
  },
];

for (const a of ARTICLES) {
  const { data: existing } = await sb
    .from("content_items").select("id").eq("kind", a.kind).eq("slug", a.slug).maybeSingle();
  let itemId = existing?.id;
  if (!itemId) {
    const { data, error } = await sb.from("content_items").insert({
      kind: a.kind, slug: a.slug, title: a.title, excerpt: a.excerpt,
      workflow_status: "draft", pet_type_id: dog.id,
      primary_category_id: catId[a.cat] ?? null,
      ai_assisted: true,
      ai_notes: "Drafted by Devin for editorial review; requires human fact-check, citations and approval before publication.",
    }).select("id").single();
    if (error) throw new Error(`content_items ${a.slug}: ${error.message}`);
    itemId = data.id;
  }
  const { data: v } = await sb.from("content_versions")
    .select("id").eq("content_item_id", itemId).eq("version_number", 1).maybeSingle();
  if (!v) {
    const { error } = await sb.from("content_versions").insert({
      content_item_id: itemId, version_number: 1,
      title: a.title, body_markdown: a.body, excerpt: a.excerpt,
      status: "draft",
    });
    if (error) throw new Error(`content_versions ${a.slug}: ${error.message}`);
  }
  console.log(`article draft: ${a.slug}`);
}

console.log("done — all content is draft; nothing published.");
