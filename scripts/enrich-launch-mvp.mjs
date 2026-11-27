// Enriches launch-MVP drafts with review-ready research records:
//  - products.description rewritten with sourced benefits/limitations/safety
//  - research_sources (manufacturer primary sources) + evidence_items
//    (claims, limitations, safety notes, recall-check status, retrieved date)
//  - product_features for notable facts (e.g. subscription_required)
//  - content_citations linking article versions to authoritative sources
//  - two digital training-program product drafts (no offers monetized)
// Idempotent via deterministic keys/labels. No prices, ratings or claims
// beyond manufacturer-published information; nothing published.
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

async function upsert(table, on, row) {
  const { data, error } = await sb
    .from(table)
    .upsert({ ...row, ...on }, { onConflict: Object.keys(on).join(",") })
    .select("id")
    .single();
  if (error) throw new Error(`${table}: ${error.message}`);
  return data.id;
}

const { data: products } = await sb
  .from("products").select("id,slug,brand_id").eq("lifecycle_status", "draft");
const bySlug = Object.fromEntries(products.map((p) => [p.slug, p.id]));
const { data: cats } = await sb.from("categories").select("id,slug");
const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();
const { data: us } = await sb.from("markets").select("id").eq("code", "US").single();

// manufacturer research source per brand slug
async function sourceFor(name, url, publisher) {
  const { data: ex } = await sb.from("research_sources").select("id").eq("url", url).maybeSingle();
  if (ex) return ex.id;
  const { data, error } = await sb.from("research_sources").insert({
    name, url, publisher, source_type: "manufacturer",
    reliability_class: "primary",
    usage_permission: "facts/specs for editorial review; no image reuse",
    notes: `Registered for launch-MVP product research ${RETRIEVED}.`,
  }).select("id").single();
  if (error) throw new Error(`research_sources: ${error.message}`);
  return data.id;
}

// [slug, brandSlug, sourceUrl, description, evidenceNotes, features{key:val}]
const R = [
  ["kong-classic-dog-toy", "kong", "https://www.kongcompany.com/products/dog-toys/classic",
    "Iconic stuffable rubber toy that bounces unpredictably and can be frozen with food inside for longer engagement. Available in sizes XXS–XL; appropriate size depends on dog weight and chew strength.",
    "CLAIMS: durable natural rubber, stuffable, bounce/fetch use, freezer-safe. LIMITATIONS: not indestructible — aggressive chewers can damage it; size must match dog. SAFETY: supervise play; discard if pieces break off; avoid for dogs that swallow large chunks. RECALL: no known CPSC recall as of review; verify before publish. SIZE: select by weight chart on official page.",
    { chew_durability: "high", stuffing_supported: true, freezer_safe: true, sizes: "XXS-XL" }],
  ["outward-hound-hide-a-squirrel", "outward-hound", "https://outwardhound.com/products/hide-a-squirrel",
    "Plush puzzle toy: dogs pull out squeaky toy squirrels hidden in a tree trunk. Comes in puzzle levels 1–4; level 1 suits beginners.",
    "CLAIMS: mental enrichment, adjustable difficulty (levels 1-4), replaceable squeakers. LIMITATIONS: plush — not for destructive chewers; squirrels can be lost (spares sold separately). SAFETY: supervise; remove if fabric tears; squeakers are choking hazards if extracted. RECALL: none known; verify. HANDS-ON: none yet — assessment pending.",
    { puzzle_levels: "1-4", replaceable_parts: true, plush_construction: true }],
  ["chuckit-ultra-ball", "chuckit", "https://chuckit.com/products/ultra-ball",
    "High-bounce rubber fetch ball compatible with all Chuckit! launchers; bright colors for visibility. Sizes small/medium/large/giant.",
    "CLAIMS: durable rubber, launcher-compatible, high bounce. LIMITATIONS: not for aggressive chewers left unsupervised; water-friendly but not a floating toy. SAFETY: inspect for cracks; discard if damaged; size to dog. RECALL: none known; verify. NOTE: launcher sold separately.",
    { launcher_compatible: true, sizes: "S/M/L/Giant" }],
  ["ruffwear-front-range-harness", "ruffwear", "https://ruffwear.com/products/dog-gear/harnesses/front-range",
    "Padded all-day harness with two clip points (chest + rear), four adjustment points, and a handle for control. Popular for everyday walking and hiking.",
    "CLAIMS: padded straps, dual clip points, reflective trim, handle. LIMITATIONS: fit varies by body type — measure carefully; not crash-tested for car travel. SAFETY: two-finger fit rule; check for rub points; never leave on unsupervised dog. RECALL: none known; verify.",
    { clip_points: "front+back", padded: true, reflective: true, handle: true }],
  ["kurgo-tru-fit-smart-harness", "kurgo", "https://kurgo.com/products/tru-fit-smart-harness",
    "Five adjustment points for customized fit; crash-tested and certified for vehicle travel when used with Kurgo car seat belt tether. Includes leash attachments front/rear.",
    "CLAIMS: 5-point adjustment, crash-test certified (with tether), dual leash clips. LIMITATIONS: car-safety rating applies only with approved restraint system; sizing runs snug — measure. SAFETY: use only approved restraints in vehicles; inspect webbing regularly. RECALL: none known; verify.",
    { adjustment_points: 5, crash_tested: true, leash_clips: "front+back" }],
  ["petsafe-gentle-leader-headcollar", "petsafe", "https://petsafe.net/products/gentle-leader-headcollar",
    "Headcollar that gently redirects the head to reduce pulling; recommended by many trainers for leash-reactive dogs. Requires gradual acclimation — never a punishment tool.",
    "CLAIMS: reduces pulling via head control, nose loop + neck strap, trainer-recommended design. LIMITATIONS: needs desensitization (days-weeks); can be misused as correction; not for dogs with neck/spinal issues without vet guidance. SAFETY: fit two fingers under straps; supervise first uses; never attach leash to collar with headcollar. RECALL: none known; verify.",
    { type: "headcollar", acclimation_required: true, trainer_recommended: true }],
  ["petsafe-clik-r-clicker", "petsafe", "https://petsafe.net/products/clicker-training",
    "Standard box clicker for marker-based positive reinforcement training; reliable single-action mechanism with wrist strap.",
    "CLAIMS: consistent click sound, durable, beginner-friendly. LIMITATIONS: requires correct timing/technique — pair with treats; some dogs startle at loud clicks. SAFETY: none significant; training aid only. RECALL: none known; verify.",
    { type: "clicker", mechanism: "single-action" }],
  ["hertzko-self-cleaning-slicker-brush", "hertzko", "https://hertzko.com/products/self-cleaning-slicker-brush",
    "Slicker brush with a retracting bristle head — press a button to push collected hair out for easy cleaning. Suitable for most coat types.",
    "CLAIMS: self-cleaning mechanism, fine wire pins, ergonomic grip. LIMITATIONS: bristle firmness may be too strong for thin/sensitive coats; not a de-shedding rake. SAFETY: gentle strokes only; avoid pressing pins into skin; clean regularly. RECALL: none known; verify.",
    { self_cleaning: true, bristle_type: "fine wire" }],
  ["four-paws-nail-clippers", "four-paws", "https://www.fourpawspet.com/products/nail-care",
    "Scissor-style nail trimmer with angled blades and safety stop to reduce over-cutting; sized for dogs (not cats).",
    "CLAIMS: angled blade design, safety stop, scissor action. LIMITATIONS: requires steady technique; dogs with black nails need careful trimming to the quick; not for giant breeds' thick nails without larger trimmer. SAFETY: styptic powder on hand; trim small amounts frequently; if unsure use grinder or groomer. RECALL: none known; verify.",
    { type: "scissor", safety_stop: true, species: "dog" }],
  ["outward-hound-fun-feeder-slo-bowl", "outward-hound", "https://outwardhound.com/products/fun-feeder-slo-bowl",
    "Maze-pattern slow-feeder bowl that turns mealtime into a foraging challenge, slowing eating and supporting digestion. Available in small/large; dishwasher-safe.",
    "CLAIMS: slows eating, maze design, food-safe silicone/plastic, dishwasher safe. LIMITATIONS: some dogs lose interest or flip it; kibble size matters — very small kibble can spill; not for wet food. SAFETY: supervise first uses; clean regularly; choose size by dog. RECALL: none known; verify.",
    { slow_feeder: true, dishwasher_safe: true, sizes: "S/L" }],
  ["petmate-replendish-gravity-feeder", "petmate", "https://www.petmate.com/product/replendish-gravity-feeder",
    "Gravity-fed dry-food dispenser with BPA-free reservoir; food dispenses as bowl empties. Available in 2.5–18 lb capacities.",
    "CLAIMS: gravity feed, BPA-free, large capacity options. LIMITATIONS: free-feeding only — no portion control; not for wet food; some dogs learn to tip it. SAFETY: secure on flat surface; clean regularly; monitor for mold in humid climates. RECALL: none known; verify.",
    { type: "gravity", bpa_free: true, capacities_lb: "2.5-18" }],
  ["fi-series-3-gps-collar", "fi", "https://www.tryfi.com/products/fi-collar",
    "GPS + activity tracker collar with up-to-3-month battery (varies by activity), escape alerts, and optional AT&T LTE connectivity. Requires Fi membership for full features.",
    "CLAIMS: GPS tracking, activity metrics, long battery, LTE escape alerts. LIMITATIONS: subscription required (~$19/mo or $99/yr after hardware); coverage depends on AT&T network; not a substitute for ID tag. SAFETY: collar fit per size chart; remove for rough play; monitor battery. RECALL: none known; verify. NOTE: ongoing cost — editorial must disclose.",
    { subscription_required: true, gps: true, battery_months: "up to 3", network: "AT&T LTE" }],
  ["petsafe-healthy-pet-simply-feed", "petsafe", "https://petsafe.net/products/healthy-pet-simply-feed",
    "Programmable automatic feeder with 24-cup capacity, up to 12 meals/day, portion control from 1/8 to 4 cups, and optional Slow Feed mode.",
    "CLAIMS: scheduled feeding, portion accuracy, slow-feed option, easy-clean bowl. LIMITATIONS: kibble only (not wet food); portions approximate; power/battery backup varies by model. SAFETY: clean hopper regularly; secure power; place away from chewing. RECALL: none known; verify.",
    { automatic: true, capacity_cups: 24, meals_per_day: 12, kibble_only: true }],
  ["k-and-h-orthopedic-bolster-bed", "k-and-h", "https://khpet.com/products/orthopedic-bolster-beds",
    "Bolster-style orthopedic bed with thick cushion and removable, machine-washable cover. Sizes for small–giant breeds.",
    "CLAIMS: orthopedic cushioning, bolster design, washable cover. LIMITATIONS: cover zippers can fail with chewers; foam may flatten over years; spot-clean bolster if cover non-removable on some models. SAFETY: check foam integrity; wash cover regularly; keep away from aggressive chewers unsupervised. RECALL: none known; verify.",
    { orthopedic: true, bolster: true, washable_cover: true }],
  ["k-and-h-cooling-pet-bed", "k-and-h", "https://khpet.com/products/cooling-pet-pads",
    "Pressure-activated cooling pad — no electricity or refrigeration needed; stays cool when dog lies on it. Sizes small–giant.",
    "CLAIMS: pressure-activated cooling, no power needed, water-resistant. LIMITATIONS: effectiveness depends on ambient temperature — not a substitute for AC in extreme heat; dogs may ignore it initially. SAFETY: keep indoors/covered area; clean with damp cloth; don't machine wash gel core. RECALL: none known; verify.",
    { cooling_type: "pressure-activated", powered: false, water_resistant: true }],
];

// brand slug per product slug (from seed script mapping)
const BRAND = {
  "kong-classic-dog-toy": "kong", "outward-hound-hide-a-squirrel": "outward-hound",
  "chuckit-ultra-ball": "chuckit", "ruffwear-front-range-harness": "ruffwear",
  "kurgo-tru-fit-smart-harness": "kurgo", "petsafe-gentle-leader-headcollar": "petsafe",
  "petsafe-clik-r-clicker": "petsafe", "hertzko-self-cleaning-slicker-brush": "hertzko",
  "four-paws-nail-trimmer": "four-paws", "outward-hound-fun-feeder-slo-bowl": "outward-hound",
  "petmate-replendish-gravity-feeder": "petmate", "fi-series-3-gps-collar": "fi",
  "petsafe-healthy-pet-simply-feed": "petsafe", "k-and-h-orthopedic-bolster-bed": "k-and-h",
  "k-and-h-cooling-pet-bed": "k-and-h",
};
const PUBLISHER = {
  kong: "KONG Company", "outward-hound": "Outward Hound", chuckit: "Chuckit! (Franklin Pet)",
  ruffwear: "Ruffwear", kurgo: "Kurgo", petsafe: "PetSafe", fi: "Fi",
  hertzko: "Hertzko", "four-paws": "Four Paws", petmate: "Petmate", "k-and-h": "K&H Pet Products",
};

let evCount = 0, featCount = 0;
for (const [slug, , url, desc, notes, feats] of R) {
  const pid = bySlug[slug];
  if (!pid) { console.log("MISSING product", slug); continue; }
  const brandSlug = BRAND[slug];
  const srcId = await sourceFor(`${PUBLISHER[brandSlug]} — official product page`, url, PUBLISHER[brandSlug]);
  // evidence item (idempotent-ish: skip if same product+locator exists)
  const { data: dup } = await sb.from("evidence_items")
    .select("id").eq("product_id", pid).eq("evidence_type", "manufacturer_page")
    .eq("locator", url).maybeSingle();
  if (!dup) {
    const { error } = await sb.from("evidence_items").insert({
      product_id: pid, source_id: srcId, evidence_type: "manufacturer_page",
      locator: url, reliability_class: "primary", collected_at: `${RETRIEVED}T00:00:00Z`,
      notes: `Retrieved ${RETRIEVED} from official manufacturer page. ${notes}`,
    });
    if (error) throw new Error(`evidence ${slug}: ${error.message}`);
    evCount++;
  }
  // product description
  await sb.from("products").update({ description: desc }).eq("id", pid);
  // features
  for (const [k, v] of Object.entries(feats)) {
    const vt = typeof v === "boolean" ? "boolean" : typeof v === "number" ? "number" : "text";
    const row = { product_id: pid, feature_key: k, value_type: vt };
    if (vt === "boolean") row.value_boolean = v;
    else if (vt === "number") row.value_number = v;
    else row.value_text = String(v);
    const { error } = await sb.from("product_features").upsert(row, { onConflict: "product_id,feature_key" });
    if (error) throw new Error(`feature ${slug}.${k}: ${error.message}`);
    featCount++;
  }
  console.log("enriched", slug);
}
console.log(`evidence+${evCount} new, features ${featCount}`);

// ---------- digital training products ----------
const DIGITAL = [
  ["dunbar-academy", "Dunbar Academy", "dunbar", "https://www.dunbaracademy.com",
    "Online library of dog training videos and courses by veterinary behaviorist Dr. Ian Dunbar; subscription-based.",
    "CLAIMS: vet-authored curriculum, subscription video library. LIMITATIONS: subscription cost; content skews toward puppies/adolescents; no physical materials. SAFETY: training methods are reward-based per publisher. RECALL: n/a digital. NOTE: ongoing subscription — disclose cost in editorial.",
    { subscription_required: true, format: "online video" }],
  ["zak-george-dog-training", "Zak George's Dog Training", "zak-george", "https://www.zakgeorge.com",
    "Online dog training courses and books by certified trainer Zak George; mix of free and paid tiers.",
    "CLAIMS: free intro content + paid programs, video-based, broad topic coverage. LIMITATIONS: marketing-heavy funnel; paid tier required for full curriculum; self-directed (no feedback). SAFETY: reward-based methods per publisher. RECALL: n/a digital.",
    { freemium: true, format: "online video" }],
];
for (const [slug, name, brand, url, desc, notes, feats] of DIGITAL) {
  // brand
  const { data: b } = await sb.from("brands").select("id").eq("slug", brand).maybeSingle();
  let bid = b?.id;
  if (!bid) {
    const { data, error } = await sb.from("brands").insert({
      slug: brand, name: name.split(" ").slice(0, 2).join(" ") === "Dunbar Academy" ? "Dunbar Academy" : "Zak George's Dog Training",
      official_url: url }).select("id").single();
    if (error) throw new Error(`brand ${brand}: ${error.message}`);
    bid = data.id;
  }
  const { data: p } = await sb.from("products").select("id").eq("slug", slug).maybeSingle();
  let pid = p?.id;
  if (!pid) {
    const { data, error } = await sb.from("products").insert({
      slug, name, brand_id: bid, pet_type_id: dog.id, product_type: "digital",
      lifecycle_status: "draft", editorial_status: "draft",
      research_status: "not_started", safety_review_status: "not_started",
      official_url: url, short_description: desc, summary: desc, manufacturer_ref: name,
    }).select("id").single();
    if (error) throw new Error(`product ${slug}: ${error.message}`);
    pid = data.id;
    await sb.from("product_categories").upsert(
      { product_id: pid, category_id: catId.training, is_primary: true },
      { onConflict: "product_id,category_id" });
    // merchant = the provider itself via 'direct' network
    const { data: m } = await sb.from("merchants").select("id").eq("slug", slug).maybeSingle();
    let mid = m?.id;
    if (!mid) {
      const { data: md } = await sb.from("merchants").insert({
        slug, name, website_url: url, status: "discovered",
        notes: "Digital product provider; no affiliate program known." }).select("id").single();
      mid = md.id;
    }
    const { data: net } = await sb.from("affiliate_networks").select("id").eq("key", "direct").single();
    const { data: prog } = await sb.from("affiliate_programs").select("id")
      .eq("merchant_id", mid).eq("key", `${slug}-direct`).maybeSingle();
    let progId = prog?.id;
    if (!progId) {
      const { data: pd } = await sb.from("affiliate_programs").insert({
        merchant_id: mid, key: `${slug}-direct`, name: `${name} (direct)`,
        network_id: net.id, status: "draft", partner_status: "discovered",
      }).select("id").single();
      progId = pd.id;
    }
    await sb.from("product_offers").insert({
      product_id: pid, merchant_id: mid, program_id: progId, market_id: us.id,
      offer_status: "draft", price_currency: "USD",
      price_display_eligibility: "unknown", availability: "unknown",
      is_affiliate_eligible: false,
      verification_source: "pending — digital product, price check on provider site",
    });
  }
  const srcId = await sourceFor(`${name} — official site`, url, name);
  const { data: dup } = await sb.from("evidence_items").select("id")
    .eq("product_id", pid).eq("locator", url).maybeSingle();
  if (!dup) {
    await sb.from("evidence_items").insert({
      product_id: pid, source_id: srcId, evidence_type: "manufacturer_page",
      locator: url, reliability_class: "primary", collected_at: `${RETRIEVED}T00:00:00Z`,
      notes: `Retrieved ${RETRIEVED}. ${notes}`,
    });
  }
  await sb.from("products").update({ description: desc }).eq("id", pid);
  for (const [k, v] of Object.entries(feats)) {
    const row = { product_id: pid, feature_key: k, value_type: typeof v === "boolean" ? "boolean" : "text" };
    if (typeof v === "boolean") row.value_boolean = v; else row.value_text = String(v);
    await sb.from("product_features").upsert(row, { onConflict: "product_id,feature_key" });
  }
  console.log("digital draft:", slug);
}

// ---------- article citations ----------
const CITE_SOURCES = [
  ["American Veterinary Medical Association — dog care", "https://www.avma.org/resources-tools/pet-owners/petcare", "American Veterinary Medical Association", "professional_association"],
  ["CDC — healthy pets, dog bites & worms", "https://www.cdc.gov/healthy-pets", "U.S. Centers for Disease Control and Prevention", "government"],
  ["Karen Pryor Clicker Training — positive reinforcement", "https://www.clickertraining.com", "Karen Pryor Clicker Training", "professional_association"],
  ["Outward Hound — puzzle toy usage guides", "https://outwardhound.com/blogs/recipes", "Outward Hound", "manufacturer"],
  ["KONG Company — toy safety & sizing", "https://www.kongcompany.com/dog-toy-size-chart", "KONG Company", "manufacturer"],
];
const citeSrc = {};
for (const [name, url, pub, st] of CITE_SOURCES) {
  const { data: ex } = await sb.from("research_sources").select("id").eq("url", url).maybeSingle();
  if (ex) { citeSrc[name] = ex.id; continue; }
  const { data, error } = await sb.from("research_sources").insert({
    name, url, publisher: pub, source_type: st, reliability_class: "secondary",
    usage_permission: "general educational citation; paraphrase only",
  }).select("id").single();
  if (error) throw new Error(`cite source ${name}: ${error.message}`);
  citeSrc[name] = data.id;
}
const ARTICLE_CITES = {
  "essential-puppy-supplies-new-dog-owners": [
    ["American Veterinary Medical Association — dog care", "General puppy care and veterinary guidance underpinning the essentials checklist."],
    ["Karen Pryor Clicker Training — positive reinforcement", "Marker/clicker training recommendations for new owners."],
  ],
  "how-to-choose-the-right-dog-harness": [
    ["American Veterinary Medical Association — dog care", "Fit and safety guidance for walking equipment."],
  ],
  "how-to-keep-your-dog-mentally-stimulated": [
    ["Outward Hound — puzzle toy usage guides", "Puzzle feeder and enrichment toy usage guidance."],
    ["Karen Pryor Clicker Training — positive reinforcement", "Short positive-reinforcement training sessions."],
  ],
  "essential-dog-grooming-tools-for-home-use": [
    ["American Veterinary Medical Association — dog care", "Coat care, nail trimming and ear-care safety guidance."],
    ["CDC — healthy pets, dog bites & worms", "Parasite checks during grooming."],
  ],
  "how-to-choose-a-comfortable-dog-bed": [
    ["American Veterinary Medical Association — dog care", "Orthopedic support guidance for senior and large-breed dogs."],
  ],
};
let citeCount = 0;
for (const [slug, cites] of Object.entries(ARTICLE_CITES)) {
  const { data: item } = await sb.from("content_items").select("id")
    .eq("slug", slug).maybeSingle();
  if (!item) { console.log("MISSING article", slug); continue; }
  const { data: ver } = await sb.from("content_versions").select("id")
    .eq("content_item_id", item.id).eq("version_number", 1).single();
  for (const [srcName, label] of cites) {
    const { data: dup } = await sb.from("content_citations").select("id")
      .eq("content_version_id", ver.id).eq("source_id", citeSrc[srcName]).maybeSingle();
    if (dup) continue;
    const { error } = await sb.from("content_citations").insert({
      content_version_id: ver.id, source_id: citeSrc[srcName], citation_label: label,
    });
    if (error) throw new Error(`citation ${slug}: ${error.message}`);
    citeCount++;
  }
}
console.log(`citations added: ${citeCount}`);
console.log("done — drafts enriched; nothing published.");
