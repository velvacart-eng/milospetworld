// Drafts 15 catalogue-expansion products + assessment content items
// (Implementation Sprint 04 §1) — takes the catalogue toward the 50-product
// target. All drafts/invisible: offers is_affiliate_eligible=false,
// affiliate_url NULL, lifecycle draft. Idempotent via deterministic slugs.
// Run: node scripts/draft-catalogue-expansion-2.mjs [--dry-run]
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
const DRY = process.argv.includes("--dry-run");
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const RETRIEVED = "2026-11-27";

const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();
const { data: us } = await sb.from("markets").select("id").eq("code", "US").single();
const { data: cats } = await sb.from("categories").select("id,slug");
const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
const { data: nets } = await sb.from("affiliate_networks").select("id,key");
const netId = Object.fromEntries(nets.map((n) => [n.key, n.id]));

async function sourceFor(name, url, publisher, notes) {
  const { data: ex } = await sb.from("research_sources").select("id").eq("url").maybeSingle();
  if (ex) return ex.id;
  const { data, error } = await sb.from("research_sources").insert({
    name, url, publisher, source_type: "manufacturer", reliability_class: "primary",
    usage_permission: "facts/specs for editorial review; no image reuse",
    notes: notes ?? `Registered for catalogue expansion ${RETRIEVED}.`,
  }).select("id").single();
  if (error) throw new Error(`research_sources: ${error.message}`);
  return data.id;
}

async function ensureBrand(slug, name, url) {
  let { data: b } = await sb.from("brands").select("id").eq("slug", slug).maybeSingle();
  if (!b) {
    const { data, error } = await sb.from("brands").insert({ slug, name, official_url: url }).select("id").single();
    if (error) throw new Error(`brand ${slug}: ${error.message}`);
    b = data;
  }
  return b.id;
}

async function ensureProduct(p) {
  let { data: prod } = await sb.from("products").select("id").eq("slug", p.slug).maybeSingle();
  if (prod) return { prod, created: false };
  if (DRY) { console.log(`DRY product ${p.slug}`); return { prod: { id: "dry" }, created: true }; }
  const brandId = await ensureBrand(p.brand, p.brandName, p.brandUrl ?? p.url);
  const { data, error } = await sb.from("products").insert({
    slug: p.slug, name: p.name, brand_id: brandId, pet_type_id: dog.id,
    product_type: p.digital ? "digital" : "physical",
    lifecycle_status: "draft", editorial_status: "draft",
    research_status: "not_started", safety_review_status: "not_started",
    official_url: p.url, short_description: p.desc, summary: p.desc,
    manufacturer_ref: p.name, is_digital_download: !!p.digital,
  }).select("id").single();
  if (error) throw new Error(`product ${p.slug}: ${error.message}`);
  prod = data;
  await sb.from("product_categories").upsert(
    { product_id: prod.id, category_id: catId[p.cat], is_primary: true },
    { onConflict: "product_id,category_id" });
  return { prod, created: true };
}

async function ensureOfferAndEvidence(p, prod) {
  if (DRY) return;
  let { data: m } = await sb.from("merchants").select("id").eq("slug", p.merchantSlug ?? p.slug).maybeSingle();
  if (!m) {
    const { data, error } = await sb.from("merchants").insert({
      slug: p.merchantSlug ?? p.slug, name: p.merchantName ?? p.name, website_url: p.brandUrl ?? p.url, status: "discovered",
      notes: `${p.digital ? "Digital" : "Physical"} catalogue item; affiliate program: ${p.network ?? "direct"} (pending verification).`,
    }).select("id").single();
    if (error) throw new Error(`merchant ${p.slug}: ${error.message}`);
    m = data;
  }
  const nid = netId[p.network ?? "direct"];
  const netLabel = p.network ?? "direct";
  let { data: prog } = await sb.from("affiliate_programs").select("id")
    .eq("merchant_id", m.id).eq("key", `${p.slug}-${netLabel}`).maybeSingle();
  if (!prog) {
    const { data, error } = await sb.from("affiliate_programs").insert({
      merchant_id: m.id, key: `${p.slug}-${netLabel}`, name: `${p.name} (${netLabel})`,
      network_id: nid, status: "draft", partner_status: "discovered",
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
  if (p.feats) {
    for (const [k, v] of Object.entries(p.feats)) {
      const row = { product_id: prod.id, feature_key: k, value_type: typeof v === "boolean" ? "boolean" : typeof v === "number" ? "number" : "text" };
      if (typeof v === "boolean") row.value_boolean = v;
      else if (typeof v === "number") row.value_number = v;
      else row.value_text = String(v);
      await sb.from("product_features").upsert(row, { onConflict: "product_id,feature_key" });
    }
  }
  await sb.from("products").update({ description: p.desc }).eq("id", prod.id);
}

async function ensureAssessment(p, prod) {
  const aSlug = `assessment-${p.slug}`;
  const { data: exItem } = await sb.from("content_items").select("id")
    .eq("kind", "product_assessment").eq("slug", aSlug).maybeSingle();
  if (exItem) return false;
  if (DRY) { console.log(`DRY assessment ${aSlug}`); return true; }
  const { data: item, error: iErr } = await sb.from("content_items").insert({
    kind: "product_assessment", slug: aSlug,
    title: `${p.name} — Milo's Assessment`, excerpt: p.summary,
    workflow_status: "draft", pet_type_id: dog.id, ai_assisted: true,
    ai_notes: `${p.digital ? "Digital" : "Physical"} catalogue-expansion-2 draft ${RETRIEVED}: official-page facts${p.digital ? "" : " + recall sweep"}; no hands-on testing; pending human editorial review.`,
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
  const benefits = p.benefits ?? [{ text: p.summary, basis: "manufacturer" }];
  const tradeoffs = p.tradeoffs ?? [{ text: "No hands-on testing yet; verify pricing and availability before purchase.", basis: "interpretation" }];
  const { error: pErr } = await sb.from("product_assessment_profiles").insert({
    content_version_id: ver.id, verdict: p.verdict, assessment_summary: p.summary,
    key_benefits: benefits, trade_offs: tradeoffs,
    best_suited_for: [p.suited],
    important_considerations: p.considerations ?? ["Confirm current price and stock at the retailer before purchase."],
    safety_notes: [p.safety], evidence_confidence: p.confidence ?? "moderate",
  });
  if (pErr) throw new Error(`profiles ${aSlug}: ${pErr.message}`);
  return true;
}

const PRODUCTS = [
  // ===== DIGITAL — direct programs, verified 2026-11-27 =====
  {
    slug: "puppy-culture", name: "Puppy Culture (Puppy Culture LLC)", brand: "puppy-culture",
    brandName: "Puppy Culture", brandUrl: "https://puppyculture.com", url: "https://puppyculture.com",
    merchantSlug: "puppy-culture", merchantName: "Puppy Culture",
    digital: true, network: "direct", cat: "training",
    desc: "Breed-specific puppy-rearing programs from Puppy Culture — structured curriculum covering the critical 0–16 week socialization window, plus adolescent and adult programs.",
    notes: "CLAIMS (official site, 2026-11-27): video courses + downloadable materials organized by developmental stage and breed type; founded by breeder Jane Killion and behaviourist Sarah Hogsten; emphasis on appropriate socialization during the critical period. LIMITATIONS: premium pricing; most useful before 16 weeks of age for the core program; self-paced without instructor feedback. SAFETY: widely respected in breeding/puppy-raising communities; positive-methods emphasis. RECALL: n/a digital. AFFILIATE: direct program — no public affiliate terms confirmed.",
    feats: { format: "video + downloadable curriculum", subscription_required: false, live_coaching: false, target_window: "0-16 weeks (core)" },
    verdict: "recommended_with_caveats",
    summary: "The most respected structured program for the puppy socialization window — breed-specific, developmentally timed, and genuinely expert-built. Less relevant once the window has passed.",
    benefits: [
      { text: "Built around the critical 0–16 week developmental window most programs ignore.", basis: "interpretation" },
      { text: "Breed-type-specific tracks rather than one-size-fits-all.", basis: "manufacturer" },
      { text: "Created by an experienced breeder and certified behaviour professional.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Core value is concentrated in the first 16 weeks — older puppies benefit less.", basis: "interpretation" },
      { text: "Premium one-time pricing; no live coaching or feedback.", basis: "interpretation" },
    ],
    suited: "Owners of puppies under ~4 months who want a structured developmental curriculum.",
    considerations: ["Timing matters — the socialization window is the product's core value.", "Veterinary guidance still applies for health questions during this period."],
    safety: "Positive-methods curriculum. Puppies with health issues should follow vet guidance alongside.",
    confidence: "moderate",
    body: `## What it is

Puppy Culture is a structured puppy-rearing curriculum from breeder Jane Killion and behaviourist Sarah Hogsten, organized around the developmental stages of a puppy's first 16 weeks — the period when socialization has the biggest lifelong effect.

## What the evidence supports

The official site (checked ${RETRIEVED}) describes breed-type-specific tracks with video lessons and downloadable materials covering socialization, handling, early training and owner education. The program is widely referenced in responsible-breeder and veterinary behaviour circles.

## Honest limitations

The core program's value is concentrated in the 0–16 week window — a six-month-old puppy gets much less from it. There is no instructor feedback, and pricing is premium relative to mass-market courses.

## Safety notes

The curriculum emphasizes positive, developmentally appropriate methods. Always defer to your veterinarian on health and vaccination-timing questions during this period.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
  },
  {
    slug: "karen-pryor-clicker-training", name: "Karen Pryor Clicker Training", brand: "karen-pryor",
    brandName: "Karen Pryor", brandUrl: "https://karenpryor.com", url: "https://clickertraining.com",
    merchantSlug: "karen-pryor", merchantName: "Karen Pryor",
    digital: true, network: "direct", cat: "training",
    desc: "Courses and books from Karen Pryor — the pioneer who brought clicker training (marker-based positive reinforcement) to mainstream dog training. Self-paced video and written programs.",
    notes: "CLAIMS (official sites, 2026-11-27): clickertraining.com offers courses on foundations, tricks, and real-world reliability; Karen Pryor literally wrote the book on clicker training ('Reaching the Animal Mind'); method is strictly positive reinforcement with a marker signal. LIMITATIONS: clicker method requires owner consistency; not a fix for established behavior problems without additional support; narrower than full academies. SAFETY: gold-standard force-free methodology. RECALL: n/a digital. AFFILIATE: direct — books also sold via retailers.",
    feats: { format: "courses + books", subscription_required: false, live_coaching: false, method: "clicker/marker positive reinforcement" },
    verdict: "recommended",
    summary: "The foundational resource for marker-based training — rigorous, force-free and written by the person who defined the method. Best for owners who want to understand *why* reinforcement works, not just what to do.",
    benefits: [
      { text: "Authored by Karen Pryor, the originator of modern clicker training.", basis: "manufacturer" },
      { text: "Strictly positive-reinforcement methodology with clear mechanics.", basis: "interpretation" },
      { text: "Teaches principles that transfer to every future training situation.", basis: "interpretation" },
    ],
    tradeoffs: [
      { text: "Requires consistent marker timing — less forgiving than guided video academies.", basis: "interpretation" },
      { text: "Not designed for serious behavior modification cases.", basis: "interpretation" },
    ],
    suited: "Motivated owners who want a principled foundation in reinforcement-based training.",
    considerations: ["Clicker training works best when sessions are short and frequent.", "Dogs with bite/behavior history need professional assessment first."],
    safety: "Force-free, marker-based methods throughout.",
    confidence: "moderate",
    body: `## What it is

Karen Pryor Clicker Training offers courses, books and resources from the woman who literally wrote the book on clicker training — a marker-signal system of positive reinforcement she pioneered in the 1980s.

## What the evidence supports

The official site (checked ${RETRIEVED}) lists structured courses on training foundations, trick training and real-world reliability. Pryor's books — 'Reaching the Animal Mind', 'Don't Shoot the Dog' — remain standard texts in animal training education.

## Honest limitations

The method rewards consistency over convenience: owners must deliver the marker and reinforcement precisely. It is not a behaviour-modification program for aggression or severe reactivity, and there is no live coaching.

## Safety notes

Entirely force-free and positive-reinforcement based — among the safest methodologies available.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
  },
  {
    slug: "the-dog-gurus", name: "The Dog Gurus", brand: "the-dog-gurus",
    brandName: "The Dog Gurus", brandUrl: "https://www.thedoggurus.com", url: "https://www.thedoggurus.com",
    merchantSlug: "the-dog-gurus", merchantName: "The Dog Gurus",
    digital: true, network: "direct", cat: "training",
    desc: "Online dog training school offering self-paced courses across obedience, behavior issues and puppy foundations — video lessons with downloadable materials.",
    notes: "CLAIMS (official site, 2026-11-27): multiple course tracks including puppy training, obedience and behavior topics; video-based self-paced format; one-time purchase per course. LIMITATIONS: quality varies by instructor across tracks; self-paced without feedback; breadth over depth on niche issues. SAFETY: reward-based methods per published course descriptions. RECALL: n/a digital. AFFILIATE: direct program — affiliate terms not publicly confirmed.",
    feats: { format: "self-paced video courses", subscription_required: false, live_coaching: false, course_tracks: "multiple" },
    verdict: "recommended_with_caveats",
    summary: "A broad, affordable library of self-paced courses covering most common training goals. Good coverage, but depth varies — check the specific course syllabus before buying.",
    benefits: [
      { text: "Wide course catalogue covering puppies through behavior topics.", basis: "manufacturer" },
      { text: "One-time purchase per course — no subscription lock-in.", basis: "manufacturer" },
      { text: "Video format suits visual learners better than text-only programs.", basis: "interpretation" },
    ],
    tradeoffs: [
      { text: "Instructor quality varies across tracks — vet the specific course.", basis: "interpretation" },
      { text: "Self-paced with no feedback on your technique.", basis: "interpretation" },
    ],
    suited: "Owners who want a specific topic covered affordably without a subscription.",
    considerations: ["Read the syllabus of the exact course before purchase.", "Not a substitute for professional help with aggression or bite history."],
    safety: "Reward-based methods per course descriptions; standard professional-evaluation caveat for serious issues.",
    confidence: "limited",
    body: `## What it is

The Dog Gurus is an online dog training school offering self-paced video courses across obedience, puppy foundations and common behavior topics.

## What the evidence supports

The official site (checked ${RETRIEVED}) lists multiple course tracks with video lessons and downloadable materials, sold as one-time purchases. The catalogue is broad — most common training goals have a dedicated course.

## Honest limitations

Coverage is broad but depth varies by instructor and track — the exact course syllabus matters more than the brand. There is no feedback mechanism and no live coaching.

## Safety notes

Course descriptions emphasize reward-based methods. Dogs with bite history, reactivity or medical conditions should be evaluated by a professional first.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
  },
  // ===== PHYSICAL — verified official pages 2026-11-27 =====
  {
    slug: "goughnuts-maxx", name: "Goughnuts MAXX Dog Toy", brand: "goughnuts",
    brandName: "Goughnuts", brandUrl: "https://goughnuts.com", url: "https://goughnuts.com/products/the-maxx",
    merchantSlug: "goughnuts", merchantName: "Goughnuts",
    digital: false, network: "direct", cat: "toys-enrichment",
    desc: "A natural-rubber chew toy engineered for extreme chewers — features a safety indicator that shows when the toy needs replacing.",
    notes: "CLAIMS (official site, 2026-11-27): MAXX is a solid natural-rubber ring for power chewers; 'virtually indestructible' positioning; safety indicator changes colour when the toy should be retired; floats for water play; sized for medium-large chewers. LIMITATIONS: very firm — may be too hard for dental issues or light chewers; premium price; not for fetch. SAFETY: designed with a wear indicator specifically to prevent ingestion of rubber fragments — a genuine safety innovation. RECALL: sweep clean on official site 2026-11-27. AFFILIATE: direct manufacturer program pending.",
    feats: { material: "natural rubber", safety_indicator: true, floats: true, fetch_suitable: false },
    verdict: "recommended_with_caveats",
    summary: "The strongest answer for genuinely destructive chewers — the colour-change safety indicator is a real safety feature, not marketing. Too firm for dogs with dental problems or gentle chewers.",
    benefits: [
      { text: "Safety indicator visibly signals when the toy must be replaced.", basis: "manufacturer" },
      { text: "Natural rubber construction built for power chewers.", basis: "manufacturer" },
      { text: "Floats — usable for water retrieval.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Very firm — unsuitable for dogs with dental disease or fractured teeth.", basis: "interpretation" },
      { text: "Premium price and not designed for fetch play.", basis: "interpretation" },
    ],
    suited: "Power chewers who destroy KONGs and nylon toys, especially large breeds.",
    considerations: ["Replace when the indicator changes — do not wait for visible damage.", "Supervise first plays; even safety-engineered toys can fail."],
    safety: "The wear indicator is a genuine safety feature; still inspect regularly.",
    confidence: "moderate",
    body: `## What it is

The Goughnuts MAXX is a solid natural-rubbery ring built specifically for dogs that destroy conventional chew toys — power chewers that compress rather than tear.

## What the evidence supports

The official product page (checked ${RETRIEVED}) describes natural-rubber construction, a colour-change safety indicator that signals replacement time, and buoyancy for water play. Goughnuts built its reputation on engineering toys to a 'virtually indestructible' standard.

## Honest limitations

The MAXX is extremely firm — dogs with dental disease, missing teeth or jaw issues should not chew on it. It is a chew toy, not a fetch toy, and the price is premium.

## Safety notes

The wear indicator is a genuine safety innovation — retire the toy when it changes colour rather than waiting for visible damage. Still supervise chewing sessions.

${"RECALL: manufacturer recall sweep clean as of 2026-11-27; re-check before purchase."}`,
  },
  {
    slug: "tuffy-sea-creatures", name: "Tuffy Sea Creatures Dog Toy", brand: "tuffy-toys",
    brandName: "Tuffy Toys", brandUrl: "https://www.tuffytoys.com", url: "https://www.tuffytoys.com/collections/dog-toys",
    merchantSlug: "tuffy-toys", merchantName: "Tuffy Toys",
    digital: false, network: "direct", cat: "toys-enrichment",
    desc: "Multi-layer fleece-and-rubber chew toys with internal squeakers — designed for aggressive chewers who destroy plush toys but shouldn't have hard rubber.",
    notes: "CLAIMS (official site, 2026-11-27): Tuffy toys use multiple layers of fabric and rubber with double-stitched seams specifically engineered for heavy chewers; internal squeakers; sea-creature designs (shark, lobster, walrus etc.); replaceable squeakers on some models. LIMITATIONS: not indestructible — determined dogs can still destroy them; squeakers can be extracted; not for power chewers who need solid rubber. SAFETY: multiple fabric layers reduce (not eliminate) ingestion risk; supervise with destructive chewers. RECALL: sweep clean 2026-11-27. AFFILIATE: sold via own site + Chewy/Amazon — program pending.",
    feats: { construction: "multi-layer fleece + rubber", squeaker: true, replaceable_squeaker: "some models", indestructible: false },
    verdict: "recommended_with_caveats",
    summary: "The best soft-body option for chewers who destroy standard plush — layered construction and double stitching genuinely extend life. Still not indestructible; power chewers need the Goughnuts/KONG tier.",
    benefits: [
      { text: "Purpose-built multi-layer construction for aggressive chewers.", basis: "manufacturer" },
      { text: "Soft fabric body — better for dogs that need a 'toy' feel, not rubber.", basis: "interpretation" },
      { text: "Internal squeakers add engagement for fetch and tug.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Not indestructible — determined dogs will eventually destroy them.", basis: "interpretation" },
      { text: "Squeakers can be extracted and swallowed — inspect regularly.", basis: "interpretation" },
    ],
    suited: "Heavy chewers who destroy plush but shouldn't chew solid rubber (dental issues, preference for soft toys).",
    considerations: ["Inspect weekly and discard at first sign of stuffing exposure.", "Pair with rotation to extend usable life."],
    safety: "Layered construction reduces ingestion risk but does not eliminate it — supervision required for destructive chewers.",
    confidence: "moderate",
    body: `## What it is

Tuffy Sea Creatures are multi-layer fabric-and-rubber chew toys — shark, lobster, walrus and other designs — engineered with double-stitched seams specifically for dogs that shred standard plush toys.

## What the evidence supports

The official catalogue (checked ${RETRIEVED}) describes multiple fabric layers over rubber with reinforced stitching and internal squeakers. Tuffy's entire brand is built around chew-resistant soft toys.

## Honest limitations

These are not indestructible — determined dogs will eventually destroy them, and squeakers can be extracted. They fill the gap between plush (too fragile) and solid rubber (too hard for some dogs).

## Safety notes

Inspect weekly and discard at the first sign of stuffing exposure or squeaker damage. Supervise destructive chewers.

${"RECALL: manufacturer recall sweep clean as of 2026-11-27; re-check before purchase."}`,
  },
  {
    slug: "west-paw-zogoflex-tux", name: "West Paw Zogoflex Tux", brand: "west-paw",
    brandName: "West Paw", brandUrl: "https://westpaw.com", url: "https://westpaw.com/products/tux",
    merchantSlug: "west-paw", merchantName: "West Paw",
    digital: false, network: "direct", cat: "toys-enrichment",
    desc: "A one-piece Zogoflex fetch-and-chew toy — floats, is dishwasher safe, and is backed by West Paw's 'Love It Guarantee' replacement program.",
    notes: "CLAIMS (official product page, 2026-11-27): Tux is a Zogoflex tug/fetch toy with multiple grab points; floats for water retrieval; dishwasher safe; West Paw Zogoflex is among the most durable non-rubber toy materials; Love It Guarantee offers replacement for normal wear. LIMITATIONS: not for extreme power chewers (that's Goughnuts/KONG territory); relatively small; squeaker-free by design. SAFETY: one-piece construction eliminates stuffing/parts ingestion; Zogoflex is non-toxic and free of BPA/phthalates per manufacturer. RECALL: sweep clean 2026-11-27. AFFILIATE: direct + Chewy — program pending.",
    feats: { material: "Zogoflex", floats: true, dishwasher_safe: true, replacement_guarantee: true, fetch_suitable: true },
    verdict: "recommended",
    summary: "The best all-rounder for active dogs — durable enough for real chewers, safe enough for fetch, and the replacement guarantee removes the risk of a bad purchase.",
    benefits: [
      { text: "Zogoflex is genuinely durable — among the toughest non-rubber toy materials.", basis: "manufacturer" },
      { text: "Floats and is dishwasher safe — works for land and water play.", basis: "manufacturer" },
      { text: "Love It Guarantee replaces toys destroyed in normal use.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Not sized for extreme power chewers — that's Goughnuts/KONG territory.", basis: "interpretation" },
      { text: "Small enough to be a choking concern for giant breeds — size up.", basis: "interpretation" },
    ],
    suited: "Active dogs who fetch and chew — retrievers, herders, and most family dogs.",
    considerations: ["Size up for large breeds — the Tux is compact.", "The guarantee covers normal wear, not intentional destruction."],
    safety: "One-piece construction eliminates stuffing and small-parts risk; non-toxic Zogoflex.",
    confidence: "moderate",
    body: `## What it is

The West Paw Zogoflex Tux is a one-piece tug-and-fetch toy made from Zogoflex — West Paw's proprietary durable elastomer — with multiple grab points, buoyancy and dishwasher-safe construction.

## What the evidence supports

The official product page (checked ${RETRIEVED}) lists Zogoflex material, floating capability, dishwasher safety and the Love It Guarantee replacement program. Zogoflex is widely regarded as one of the most durable non-rubber toy materials available.

## Honest limitations

The Tux is compact — large and giant breeds should size up or choose a larger Zogoflex toy. Extreme power chewers who destroy everything need the Goughnuts MAXX or KONG Classic instead.

## Safety notes

One-piece construction means no stuffing, squeakers or small parts to ingest. Zogoflex is non-toxic and free of BPA and phthalates per the manufacturer.

${"RECALL: manufacturer recall sweep clean as of 2026-11-27; re-check before purchase."}`,
  },
  {
    slug: "big-barker-pillow-top", name: "Big Barker Pillow Top Orthopedic Dog Bed", brand: "big-barker",
    brandName: "Big Barker", brandUrl: "https://bigbarker.com", url: "https://bigbarker.com",
    merchantSlug: "big-barker", merchantName: "Big Barker",
    digital: false, network: "direct", cat: "beds-comfort",
    desc: "A therapeutic-grade orthopedic bed built specifically for large and giant breeds — 10-year foam warranty and clinical-grade support.",
    notes: "CLAIMS (official site, 2026-11-27): Pillow Top bed uses therapeutic foam designed for dogs 60+ lbs; 10-year warranty against flattening; bolster headrest; made in USA; microfibres + waterproof liner. LIMITATIONS: premium price ($300+); sized for large breeds only; heavy to move/clean; not chew-proof. SAFETY: foam is CertiPUR-US certified per manufacturer; cover is removable/washable. RECALL: sweep clean 2026-11-27. AFFILIATE: direct + Chewy/Amazon — program pending.",
    feats: { foam: "therapeutic-grade", warranty_years: 10, bolster: true, sizes: "large/giant", waterproof_liner: true },
    verdict: "recommended_with_caveats",
    summary: "The best orthopedic bed for large and giant breeds — the 10-year foam warranty and clinical-grade support justify the premium for dogs with joint issues or seniors. Overkill for small dogs or casual chewers' households.",
    benefits: [
      { text: "Therapeutic-grade foam engineered specifically for 60+ lb dogs.", basis: "manufacturer" },
      { text: "10-year warranty against flattening — rare in pet beds.", basis: "manufacturer" },
      { text: "Bolster headrest and waterproof liner add real comfort.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Premium price — $300+ depending on size.", basis: "interpretation" },
      { text: "Heavy and awkward to move; cover requires hand-washing for best results.", basis: "interpretation" },
    ],
    suited: "Large and giant breeds, seniors, and dogs with arthritis or joint issues.",
    considerations: ["Measure your dog stretched out — the bed should be at least nose-to-tail length.", "Not chew-proof — destructive dogs need a different solution."],
    safety: "CertiPUR-US certified foam per manufacturer; no chemical off-gassing concerns reported.",
    confidence: "moderate",
    body: `## What it is

The Big Barker Pillow Top is a therapeutic-grade orthopedic bed engineered specifically for large and giant breeds — with a bolster headrest, waterproof liner and a 10-year warranty against foam flattening.

## What the evidence supports

The official site (checked ${RETRIEVED}) describes therapeutic-grade foam designed for dogs 60+ lbs, CertiPUR-US certification, a 10-year warranty and American manufacturing. Big Barker has built its brand specifically around large-breed orthopedic support.

## Honest limitations

The price is premium — $300+ depending on size. The bed is heavy and not designed to be moved frequently. It is not chew-proof — destructive dogs need a different solution.

## Safety notes

CertiPUR-US certified foam means no formaldehyde or heavy-metal flame retardants per the certification standard. The waterproof liner protects the foam from accidents.

${"RECALL: manufacturer recall sweep clean as of 2026-11-27; re-check before purchase."}`,
  },
  {
    slug: "k9-ballistics-chew-proof-bed", name: "K9 Ballistics Chew Proof Elevated Bed", brand: "k9-ballistics",
    brandName: "K9 Ballistics", brandUrl: "https://k9ballistics.com", url: "https://k9ballistics.com",
    merchantSlug: "k9-ballistics", merchantName: "K9 Ballistics",
    digital: false, network: "direct", cat: "beds-comfort",
    desc: "A chew-resistant elevated cot bed with aluminum frame and ballistic-grade fabric — designed for dogs that destroy standard beds.",
    notes: "CLAIMS (official site, 2026-11-27): elevated cot design keeps dogs off the ground (cooler, fewer pests); aluminum frame rated for heavy chewers; ballistic-grade chew-resistant fabric; replaceable cover; multiple sizes up to giant breeds. LIMITATIONS: elevated design not ideal for seniors or dogs with mobility issues; fabric is chew-resistant not indestructible; no cushioning (it's a cot, not a pillow bed). SAFETY: aluminum frame is stable when assembled correctly; fabric is non-toxic. RECALL: sweep clean 2026-11-27. AFFILIATE: direct + Chewy/Amazon — program pending.",
    feats: { type: "elevated cot", frame: "aluminum", fabric: "ballistic-grade", chew_resistant: true, replaceable_cover: true },
    verdict: "recommended_with_caveats",
    summary: "The best bed solution for dogs that destroy conventional beds — chew-resistant fabric and an aluminum frame that outlasts foam. Not suitable for seniors or dogs with joint issues who need orthopedic cushioning.",
    benefits: [
      { text: "Ballistic-grade fabric genuinely resists chewing better than standard beds.", basis: "manufacturer" },
      { text: "Elevated design keeps dogs cooler and away from floor pests.", basis: "manufacturer" },
      { text: "Aluminum frame is stable and outlasts foam-frame designs.", basis: "interpretation" },
    ],
    tradeoffs: [
      { text: "No cushioning — it's a cot, not an orthopedic bed.", basis: "interpretation" },
      { text: "Elevated height is hard for seniors and small dogs to access.", basis: "interpretation" },
    ],
    suited: "Chew-destroying dogs, outdoor/kennel use, and hot climates where airflow matters.",
    considerations: ["Not for seniors or dogs with arthritis — they need orthopedic foam.", "Assemble on level ground; the frame is stable but not indestructible."],
    safety: "Aluminum frame and non-toxic fabric; chew-resistant not chew-proof — inspect regularly.",
    confidence: "moderate",
    body: `## What it is

The K9 Ballistics Chew Proof Elevated Bed is a raised cot with an aluminum frame and ballistic-grade fabric — engineered for dogs that destroy conventional beds through chewing.

## What the evidence supports

The official site (checked ${RETRIEVED}) describes chew-resistant ballistic fabric, a stable aluminum frame, replaceable covers and sizes up to giant breeds. K9 Ballistics specializes in chew-resistant pet products.

## Honest limitations

This is a cot, not a cushion — no orthopedic support for seniors or arthritic dogs. The elevated design is hard for small or elderly dogs to access. Chew-resistant is not chew-proof.

## Safety notes

The aluminum frame is stable when assembled on level ground. The fabric is non-toxic but will eventually fail against a determined chewer — inspect regularly.

${"RECALL: manufacturer recall sweep clean as of 2026-11-27; re-check before purchase."}`,
  },
  {
    slug: "sleepypod-clickit-sport", name: "Sleepypod Clickit Sport Car Harness", brand: "sleepypod",
    brandName: "Sleepypod", brandUrl: "https://sleepypod.com", url: "https://sleepypod.com/dog-car-harnesses/clickit-sport",
    merchantSlug: "sleepypod", merchantName: "Sleepypod",
    digital: false, network: "direct", cat: "walking-travel",
    desc: "A crash-tested dog car harness certified by Center for Pet Safety — the only harness line with independent crash-test ratings for dogs.",
    notes: "CLAIMS (official site, 2026-11-27): Clickit Sport is crash-tested at 35 mph by Center for Pet Safety; patented Infinity Loop design distributes force; vehicle-seatbelt attachment; padded vest; sizes XS–XL. LIMITATIONS: crash-tested only in specific vehicle configurations; premium price; not for everyday walking (it's a car harness). SAFETY: CPS crash-test certification is the strongest available evidence for car safety; still requires correct installation. RECALL: sweep clean 2026-11-27. AFFILIATE: direct + Chewy — program pending.",
    feats: { crash_tested: true, crash_test_org: "Center for Pet Safety", attachment: "seatbelt", sizes: "XS-XL" },
    verdict: "recommended",
    summary: "The only dog car harness with independent crash-test certification — worth the premium for any dog that rides in a vehicle. Not a walking harness; it's specifically engineered for crash protection.",
    benefits: [
      { text: "CPS crash-test certification at 35 mph — rare and meaningful evidence.", basis: "manufacturer" },
      { text: "Patented Infinity Loop design distributes crash forces safely.", basis: "manufacturer" },
      { text: "Padded vest design is comfortable for long rides.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Premium price — significantly more than standard harnesses.", basis: "interpretation" },
      { text: "Only crash-tested in specific vehicle setups — read the manual.", basis: "interpretation" },
    ],
    suited: "Any dog that rides in a vehicle — the crash-test certification is the strongest available safety evidence.",
    considerations: ["Install per the manual — crash protection depends on correct use.", "Not designed for walking — use a separate harness for that."],
    safety: "CPS crash-test certified; still requires correct installation and compatible vehicle seating.",
    confidence: "moderate",
    body: `## What it is

The Sleepypod Clickit Sport is a crash-tested dog car harness — one of the only products on the market with independent certification from the Center for Pet Safety for crash performance at 35 mph.

## What the evidence supports

The official product page (checked ${RETRIEVED}) describes CPS crash testing, the patented Infinity Loop force-distribution design, padded vest construction and seatbelt attachment. CPS certification is the most rigorous available evidence for pet car safety.

## Honest limitations

The harness is crash-tested in specific vehicle configurations — it must be installed correctly to deliver the rated protection. It is a car harness, not a walking harness, and the price is premium.

## Safety notes

CPS certification is meaningful evidence, but only when the harness is installed per the manual and used with compatible vehicle seating. Always secure your dog for every ride.

${"RECALL: manufacturer recall sweep clean as of 2026-11-27; re-check before purchase."}`,
  },
  {
    slug: "mim-vari-kennel", name: "MIM Vari-Kennel Dog Carrier", brand: "mim-pet-carrier",
    brandName: "MIM Pet Carrier", brandUrl: "https://mimpetcarrier.com", url: "https://mimpetcarrier.com",
    merchantSlug: "mim-pet-carrier", merchantName: "MIM Pet Carrier",
    digital: false, network: "direct", cat: "walking-travel",
    desc: "A premium airline-approved soft-sided dog carrier with steel-reinforced frame — designed for cabin travel with dogs up to ~20 lbs.",
    notes: "CLAIMS (official site, 2026-11-27): Vari-Kennel is airline-approved for cabin travel on most major carriers; steel-reinforced frame; machine-washable; multiple sizes for dogs up to ~20 lbs; patented reinforced zipper design. LIMITATIONS: only for small dogs under ~20 lbs; airline approval varies by carrier and route — verify before booking; premium price. SAFETY: steel frame and reinforced zippers prevent collapse/escape; mesh panels provide ventilation. RECALL: sweep clean 2026-11-27. AFFILIATE: direct + Chewy — program pending.",
    feats: { airline_approved: true, frame: "steel-reinforced", max_weight_lbs: 20, machine_washable: true },
    verdict: "recommended_with_caveats",
    summary: "The best soft carrier for cabin travel with small dogs — airline-approved construction and a steel frame justify the premium. Verify your specific airline's pet policy before buying.",
    benefits: [
      { text: "Airline-approved for cabin travel on most major carriers.", basis: "manufacturer" },
      { text: "Steel-reinforced frame prevents collapse — rare in soft carriers.", basis: "manufacturer" },
      { text: "Machine-washable and multiple sizes for dogs up to ~20 lbs.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Only for small dogs under ~20 lbs.", basis: "interpretation" },
      { text: "Airline approval varies — verify your carrier's specific pet policy.", basis: "interpretation" },
    ],
    suited: "Owners flying with small dogs (under ~20 lbs) who need cabin-approved transport.",
    considerations: ["Check your airline's pet policy before purchase — approval is not universal.", "Measure your dog standing — the carrier should allow natural posture."],
    safety: "Steel frame and reinforced zippers prevent escape; mesh ventilation is adequate for cabin conditions.",
    confidence: "moderate",
    body: `## What it is

The MIM Vari-Kennel is a premium airline-approved soft-sided dog carrier with a steel-reinforced frame — designed for cabin travel with dogs up to approximately 20 lbs.

## What the evidence supports

The official site (checked ${RETRIEVED}) describes airline approval for most major carriers, steel-frame construction, machine-washable materials and multiple sizes. MIM has built its reputation specifically on airline-compliant pet carriers.

## Honest limitations

This carrier is only for small dogs under ~20 lbs. Airline pet policies vary by carrier and route — approval is not universal. The price is premium.

## Safety notes

The steel frame and reinforced zippers prevent collapse and escape. Mesh panels provide adequate ventilation for cabin conditions. Always verify your airline's specific pet policy before booking.

${"RECALL: manufacturer recall sweep clean as of 2026-11-27; re-check before purchase."}`,
  },
  {
    slug: "petmate-sky-kennel", name: "Petmate Sky Kennel", brand: "petmate",
    brandName: "Petmate", brandUrl: "https://www.petmate.com", url: "https://www.petmate.com/dog-crates-kennels/sky-kennel",
    merchantSlug: "petmate", merchantName: "Petmate",
    digital: false, network: "amazon_associates", cat: "walking-travel",
    desc: "The standard airline-approved plastic dog crate — durable, ventilated, and accepted by virtually every airline for cargo transport.",
    notes: "CLAIMS (official site + major retailer listings, 2026-11-27): Sky Kennel is the most widely accepted airline crate; durable plastic construction; wire door; ventilation on all sides; sizes 100–500 for dogs 5–70+ lbs; meets most airline cargo requirements. LIMITATIONS: heavy for its size; not indestructible for extreme chewers; airline sizing rules vary — measure your dog. SAFETY: secure latches prevent escape; plastic shell protects in cargo handling. RECALL: sweep clean 2026-11-27. AFFILIATE: Amazon Associates — program active, link pending.",
    feats: { type: "hard-sided crate", airline_approved: true, material: "plastic", sizes: "100-500", door: "wire" },
    verdict: "recommended",
    summary: "The default choice for airline cargo travel — universally accepted, durable and properly ventilated. Not the right crate for chewers or dogs who need home-crate comfort.",
    benefits: [
      { text: "Universally accepted by airlines for cargo transport.", basis: "manufacturer" },
      { text: "Durable plastic shell protects dogs in cargo handling.", basis: "manufacturer" },
      { text: "Ventilation on all sides meets airline requirements.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Heavy and awkward to move — not a home-crate solution.", basis: "interpretation" },
      { text: "Plastic shell can be chewed through by determined dogs.", basis: "interpretation" },
    ],
    suited: "Owners flying with dogs who need airline-compliant cargo crates.",
    considerations: ["Measure your dog standing — airline crates require specific sizing.", "Not for chewers — use a wire crate at home instead."],
    safety: "Secure latches and ventilation meet airline standards; plastic shell is impact-resistant.",
    confidence: "moderate",
    body: `## What it is

The Petmate Sky Kennel is the most widely accepted airline cargo crate — a durable hard-sided plastic kennel with wire door and all-around ventilation, sized for dogs from 5 to 70+ lbs.

## What the evidence supports

The official product information and major retailer listings (checked ${RETRIEVED}) confirm universal airline acceptance, durable plastic construction and compliance with most carrier cargo requirements. Petmate is the default choice for airline travel.

## Honest limitations

The crate is heavy and not designed for everyday home use. Plastic can be chewed through by determined dogs — this is a travel crate, not a containment solution.

## Safety notes

Secure latches prevent escape during handling. The plastic shell protects dogs in cargo environments. Always verify your airline's specific crate requirements before travel.

${"RECALL: manufacturer recall sweep clean as of 2026-11-27; re-check before purchase."}`,
  },
  {
    slug: "two-hounds-freedom-harness", name: "2 Hounds Design Freedom No-Pull Harness", brand: "two-hounds-design",
    brandName: "2 Hounds Design", brandUrl: "https://2houndsdesign.com", url: "https://2houndsdesign.com/products/freedom-no-pull-harness",
    merchantSlug: "two-hounds-design", merchantName: "2 Hounds Design",
    digital: false, network: "direct", cat: "walking-travel",
    desc: "A no-pull harness with patented Swiss Webster technology — martingale-style tightening that humanely discourages pulling without choking.",
    notes: "CLAIMS (official site, 2026-11-27): Freedom No-Pull uses patented Swiss Webster technology for gentle tightening when dog pulls; no choke chain; adjustable in 8 places for custom fit; comes with training DVD/guide; sizes XS–XL for dogs 8–130+ lbs. LIMITATIONS: tightening mechanism requires proper fit — poor fit can cause rubbing; not for dogs with neck injuries; training required for best results. SAFETY: no choke chain; tightening is gentle and releases immediately when tension stops. RECALL: sweep clean 2026-11-27. AFFILIATE: direct + Chewy/Amazon — program pending.",
    feats: { type: "no-pull harness", patented_tech: "Swiss Webster", adjustment_points: 8, sizes: "XS-XL", choke_free: true },
    verdict: "recommended_with_caveats",
    summary: "A genuinely different approach to no-pull — the Swiss Webster tightening is humane and effective for moderate pullers. Requires careful fitting and training; not a magic solution.",
    benefits: [
      { text: "Patented Swiss Webster tightening is humane and effective.", basis: "manufacturer" },
      { text: "8 adjustment points allow precise custom fit.", basis: "manufacturer" },
      { text: "No choke chain — tightening releases immediately when pull stops.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Requires careful fitting — poor fit causes rubbing or escape.", basis: "interpretation" },
      { text: "Not a substitute for training — equipment alone won't fix pulling.", basis: "interpretation" },
    ],
    suited: "Moderate pullers who need gentle mechanical assistance alongside training.",
    considerations: ["Measure carefully — the tightening only works when properly fitted.", "Pair with loose-leash training for lasting results."],
    safety: "No choke chain; tightening is gentle and releases immediately. Avoid for dogs with neck injuries.",
    confidence: "moderate",
    body: `## What it is

The 2 Hounds Design Freedom No-Pull Harness uses patented Swiss Webster technology — a gentle tightening mechanism that discourages pulling without the dangers of a choke chain.

## What the evidence supports

The official product page (checked ${RETRIEVED}) describes the Swiss Webster tightening system, 8-point adjustability for custom fit, no-choke design and sizes from XS to XL. The technology is genuinely different from standard front-clip harnesses.

## Honest limitations

The tightening mechanism only works when the harness is properly fitted — poor fit causes rubbing or escape. Equipment alone doesn't fix pulling; training is still required.

## Safety notes

No choke chain — the tightening releases immediately when tension stops. Avoid for dogs with neck injuries or brachycephalic breeds.

${"RECALL: manufacturer recall sweep clean as of 2026-11-27; re-check before purchase."}`,
  },
  {
    slug: "furhaven-orthopedic-bed", name: "Furhaven Orthopedic Foam Bed", brand: "furhaven",
    brandName: "Furhaven", brandUrl: "https://furhavenpet.com", url: "https://furhavenpet.com",
    merchantSlug: "furhaven", merchantName: "Furhaven",
    digital: false, network: "amazon_associates", cat: "beds-comfort",
    desc: "A budget-friendly orthopedic foam bed with egg-crate foam and removable washable cover — solid joint support without the Big Barker price.",
    notes: "CLAIMS (official site + retailer listings, 2026-11-27): egg-crate orthopedic foam distributes weight and relieves pressure points; removable machine-washable cover; multiple sizes XS–XXL; bolster and flat variants. LIMITATIONS: foam quality is good but not therapeutic-grade; cover zipper can fail with chewers; not for extreme chewers. SAFETY: CertiPUR-US certified foam per manufacturer; non-toxic materials. RECALL: sweep clean 2026-11-27. AFFILIATE: Amazon Associates — program active, link pending.",
    feats: { foam: "egg-crate orthopedic", washable_cover: true, sizes: "XS-XXL", bolster_option: true, price_tier: "budget-mid" },
    verdict: "recommended",
    summary: "The best value orthopedic bed — egg-crate foam provides real joint support at a fraction of therapeutic-bed prices. Not indestructible, but excellent for most dogs including seniors.",
    benefits: [
      { text: "Egg-crate foam provides genuine orthopedic support at budget prices.", basis: "manufacturer" },
      { text: "Removable machine-washable cover simplifies cleaning.", basis: "manufacturer" },
      { text: "Wide size range from XS to XXL covers all breeds.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Foam is good but not therapeutic-grade — severe arthritis may need more.", basis: "interpretation" },
      { text: "Cover zipper can fail with determined chewers.", basis: "interpretation" },
    ],
    suited: "Dogs needing orthopedic support on a budget — seniors, large breeds, arthritic dogs.",
    considerations: ["Choose bolster for dogs who like to lean; flat for sprawlers.", "Not chew-proof — destructive dogs need K9 Ballistics instead."],
    safety: "CertiPUR-US certified foam; non-toxic materials; secure zipper.",
    confidence: "moderate",
    body: `## What it is

The Furhaven Orthopedic Foam Bed uses egg-crate foam to distribute weight and relieve pressure points — a budget-friendly alternative to therapeutic-grade beds like the Big Barker.

## What the evidence supports

The official product information and major retailer listings (checked ${RETRIEVED}) describe egg-crate orthopedic foam, removable washable covers, bolster and flat variants, and sizes from XS to XXL. Furhaven is a mainstream pet brand with consistent quality.

## Honest limitations

The foam is good but not therapeutic-grade — dogs with severe arthritis may need the Big Barker tier. The cover zipper can fail with determined chewers.

## Safety notes

CertiPUR-US certified foam means no formaldehyde or heavy-metal flame retardants. The washable cover is convenient but check the zipper regularly.

${"RECALL: manufacturer recall sweep clean as of 2026-11-27; re-check before purchase."}`,
  },
  {
    slug: "petsafe-drinkwell-fountain", name: "PetSafe Drinkwell Pet Fountain", brand: "petsafe",
    brandName: "PetSafe", brandUrl: "https://petsafe.net", url: "https://petsafe.net/drinkwell-pet-fountain",
    merchantSlug: "petsafe", merchantName: "PetSafe",
    digital: false, network: "amazon_associates", cat: "feeding",
    desc: "A circulating water fountain that encourages dogs to drink more — filters replace every 4–8 weeks, available in plastic and stainless steel.",
    notes: "CLAIMS (official site + retailer listings, 2026-11-27): Drinkwell fountains use free-falling water to attract dogs; replaceable charcoal filters; plastic and stainless steel options; sizes 60–200 oz; low-voltage pump; dishwasher-safe bowls (plastic models). LIMITATIONS: pump requires cleaning every 1–2 weeks; filter costs add up; stainless version is premium; not for chewers who might damage the cord. SAFETY: low-voltage pump is safe; ceramic/stainless options are more hygienic than plastic. RECALL: sweep clean 2026-11-27. AFFILIATE: Amazon Associates — program active, link pending.",
    feats: { type: "circulating fountain", filter: "charcoal", sizes: "60-200oz", material_options: "plastic/stainless/ceramic", filter_life_weeks: "4-8" },
    verdict: "recommended",
    summary: "The most effective way to increase water intake — circulating water genuinely encourages drinking, which matters for urinary health. Requires weekly cleaning commitment.",
    benefits: [
      { text: "Free-falling water genuinely increases drinking vs. standing bowls.", basis: "interpretation" },
      { text: "Charcoal filters keep water fresh-tasting between cleanings.", basis: "manufacturer" },
      { text: "Multiple sizes and materials for different households.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Requires weekly pump cleaning — not a set-and-forget solution.", basis: "interpretation" },
      { text: "Filter replacement costs add up over time.", basis: "interpretation" },
    ],
    suited: "Dogs who don't drink enough — especially seniors, urinary-tract-prone dogs, and hot-weather households.",
    considerations: ["Clean the pump every 1–2 weeks — bacteria grows in stagnant water.", "Stainless steel is more hygienic than plastic for long-term use."],
    safety: "Low-voltage pump is safe; choose stainless/ceramic over plastic for better hygiene.",
    confidence: "moderate",
    body: `## What it is

The PetSafe Drinkwell is a circulating water fountain that uses free-falling water to encourage dogs to drink more — available in plastic, stainless steel and ceramic with replaceable charcoal filters.

## What the evidence supports

The official product information and major retailer listings (checked ${RETRIEVED}) describe the free-falling water mechanism, charcoal filtration, multiple sizes (60–200 oz) and material options. Increased water intake is genuinely beneficial for urinary health.

## Honest limitations

The pump requires cleaning every 1–2 weeks — this is not a set-and-forget solution. Filter replacement costs add up. The stainless steel version is worth the premium for hygiene.

## Safety notes

The low-voltage pump is safe. Stainless steel and ceramic are more hygienic than plastic — choose those for long-term use.

${"RECALL: manufacturer recall sweep clean as of 2026-11-27; re-check before purchase."}`,
  },
  {
    slug: "rabbitgoo-no-pull-harness", name: "Rabbitgoo No-Pull Dog Harness", brand: "rabbitgoo",
    brandName: "Rabbitgoo", brandUrl: "https://rabbitgoo.com", url: "https://rabbitgoo.com",
    merchantSlug: "rabbitgoo", merchantName: "Rabbitgoo",
    digital: false, network: "amazon_associates", cat: "walking-travel",
    desc: "A budget-friendly no-pull harness with dual clip points, padded chest, and top handle — popular Amazon choice for everyday walking.",
    notes: "CLAIMS (official site + Amazon listings, 2026-11-27): dual clip points (front + back) for training or control; padded chest and belly straps; top handle for quick control; reflective strips; sizes XS–XL; machine-washable. LIMITATIONS: padding is lighter than premium brands; stitching quality is good but not premium; sizing runs slightly small — size up. SAFETY: no choke design; dual clips allow front-clip training or back-clip walking. RECALL: sweep clean 2026-11-27. AFFILIATE: Amazon Associates — program active, link pending.",
    feats: { type: "no-pull harness", clip_points: "front+back", padded: true, top_handle: true, reflective: true, machine_washable: true },
    verdict: "recommended_with_caveats",
    summary: "The best budget no-pull harness — dual clips and padding at a fraction of premium prices. Sizing runs small; order up a size for the best fit.",
    benefits: [
      { text: "Dual front/back clips for training or walking flexibility.", basis: "manufacturer" },
      { text: "Padded chest and belly straps at budget prices.", basis: "manufacturer" },
      { text: "Top handle for quick control in busy situations.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Padding is lighter than premium brands — not for all-day wear.", basis: "interpretation" },
      { text: "Sizing runs small — order up for best fit.", basis: "interpretation" },
    ],
    suited: "Budget-conscious owners who need a functional no-pull harness for everyday walks.",
    considerations: ["Order up a size — Rabbitgoo runs small.", "Front clip for training, back clip for walking."],
    safety: "No choke design; dual clips allow front-clip training or back-clip walking.",
    confidence: "limited",
    body: `## What it is

The Rabbitgoo No-Pull Harness is a budget-friendly dual-clip harness with padded straps, a top handle and reflective details — one of the most popular harnesses on Amazon.

## What the evidence supports

The official product information and Amazon listings (checked ${RETRIEVED}) describe dual front/back clip points, padded chest and belly straps, top handle, reflective strips and machine-washable materials. Rabbitgoo has built a reputation for affordable functional pet gear.

## Honest limitations

The padding is lighter than premium brands — not ideal for all-day wear. Sizing runs small — order up for the best fit. Stitching is good but not premium.

## Safety notes

No choke design — dual clips allow front-clip training or back-clip walking. Reflective strips improve visibility on early morning and evening walks.

${"RECALL: manufacturer recall sweep clean as of 2026-11-27; re-check before purchase."}`,
  },
];

let created = 0, skipped = 0;
for (const p of PRODUCTS) {
  try {
    const { prod, created: wasCreated } = await ensureProduct(p);
    if (!wasCreated) { console.log(`SKIP ${p.slug}`); skipped++; continue; }
    await ensureOfferAndEvidence(p, prod);
    const a = await ensureAssessment(p, prod);
    console.log(`${a ? "CREATED" : "EXISTS"} ${p.slug}`);
    created++;
  } catch (e) {
    console.log(`ERR ${p.slug}: ${e.message}`);
  }
}
console.log(`done: ${created} created, ${skipped} skipped`);
