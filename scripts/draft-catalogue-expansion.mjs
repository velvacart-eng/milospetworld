// Drafts catalogue-expansion products + assessment content items:
//  - 5 new digital training programs (ClickBank/direct, verified 2026-11-27)
//  - 6 new physical products (verified official pages 2026-11-27)
//  - assessments for 5 existing products that lacked them
// All drafts/invisible: offers is_affiliate_eligible=false, affiliate_url NULL.
// Idempotent via deterministic slugs. Run: node scripts/draft-catalogue-expansion.mjs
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
  let { data: m } = await sb.from("merchants").select("id").eq("slug", p.slug).maybeSingle();
  if (!m) {
    const { data, error } = await sb.from("merchants").insert({
      slug: p.slug, name: p.name, website_url: p.brandUrl ?? p.url, status: "discovered",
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
  const { data: item, error: iErr } = await sb.from("content_items").insert({
    kind: "product_assessment", slug: aSlug,
    title: `${p.name} — Milo's Assessment`, excerpt: p.summary,
    workflow_status: "draft", pet_type_id: dog.id, ai_assisted: true,
    ai_notes: `${p.digital ? "Digital" : "Physical"} catalogue-expansion draft ${RETRIEVED}: official-page facts${p.digital ? "" : " + recall sweep"}; no hands-on testing; pending human editorial review.`,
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

// ---------- NEW PRODUCTS ----------
const PRODUCTS = [
  // ===== DIGITAL — ClickBank / direct, verified 2026-11-27 =====
  {
    slug: "k9-of-mine-30-things", name: "30 Things to Teach Your Dog in 30 Days (K9 of Mine)", brand: "k9-of-mine",
    brandName: "K9 of Mine", brandUrl: "https://www.k9ofmine.com", url: "https://k9ofmine.thinkific.com/pages/30-things-clickbank",
    digital: true, network: "clickbank", cat: "training",
    desc: "Self-paced video e-course from K9 of Mine covering 30 essential skills for new dogs in the first 30 days — obedience basics, bonding exercises, and home-grooming tips. Sold as a one-time purchase via ClickBank.",
    notes: "CLAIMS (official course page, 2026-11-27): 30 video lessons in 5 modules, 8 quizzes, recommended-gear list, one-time fee with lifetime access, no subscription. PRICE: one-time purchase (listed via ClickBank checkout). LIMITATIONS: aimed at new dogs/puppies in first 30 days; narrower scope than full behavior programs; no instructor feedback. SAFETY: positive-reinforcement methods per publisher (K9 of Mine is a reward-based training resource). RECALL: n/a digital. AFFILIATE: ClickBank listing — owner account ready; hoplink pending approval.",
    feats: { format: "self-paced video e-course", subscription_required: false, live_coaching: false, guarantee_days: "60", modules: "5" },
    verdict: "recommended",
    summary: "A focused, well-scoped starter course for new dogs — 30 concrete skills in 30 days with quizzes and lifetime access. Narrower than full academies but excellent value for the puppy/first-month window.",
    benefits: [
      { text: "30 video lessons across 5 modules covering the highest-value first-month skills.", basis: "manufacturer" },
      { text: "One-time purchase with lifetime access — no subscription, 60-day ClickBank guarantee.", basis: "manufacturer" },
      { text: "Publisher is a long-running, positive-reinforcement dog resource.", basis: "interpretation" },
    ],
    tradeoffs: [
      { text: "Built for the first 30 days — less useful for established behavior problems.", basis: "interpretation" },
      { text: "Self-paced with no instructor feedback.", basis: "interpretation" },
    ],
    suited: "New puppy owners and recently adopted dogs who want a structured first-month curriculum.",
    considerations: ["Scope is intentionally narrow; pair with a broader program for advanced issues.", "Verify the ClickBank checkout total before purchase."],
    safety: "Reward-based methods per publisher. Standard caveat for serious behavior issues applies.",
    confidence: "moderate",
    body: `## What it is

30 Things to Teach Your Dog in 30 Days is a self-paced video e-course from K9 of Mine covering 30 essential skills for new dogs — from bonding exercises to leave-it/drop-it basics and home-grooming tips.

## What the evidence supports

The official course page (checked ${RETRIEVED}) lists 30 video lessons in 5 modules, 8 knowledge quizzes, a recommended-gear section, and a one-time purchase with lifetime access — no subscription. It is sold through ClickBank, which provides the 60-day money-back guarantee.

## Honest limitations

The curriculum is deliberately scoped to the first 30 days with a new dog. It will not address reactivity, aggression, or deep-seated behavior problems. There is no instructor feedback — progress depends on the owner applying the lessons consistently.

## Safety notes

K9 of Mine publishes reward-based, force-free methods. Dogs with bite history, reactivity, or medical conditions should be evaluated professionally first.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
  },
  {
    slug: "dogmantics-academy", name: "Dogmantics Dog Training Academy", brand: "dogmantics",
    brandName: "Dogmantics", brandUrl: "https://dogmantics.com", url: "https://academy.dogmantics.com",
    digital: true, network: "direct", cat: "training",
    desc: "Online courses from Emily Larlham (Kikopup) covering puppy training, leash walking, reactivity, and relationship foundations — 'progressive reinforcement' methods with no physical or psychological intimidation.",
    notes: "CLAIMS (official academy pages, 2026-11-27): self-study courses $15–$99 (puppy training $65, leash walking $85, relationship basics $15), 43-min relationship presentation, progressive reinforcement training manifesto. LIMITATIONS: à-la-carte pricing adds up; no live cohort for most courses; some advanced topics better suited to in-person work. SAFETY: explicitly non-aversive — 'no physical or psychological intimidation' per founder's published manifesto. RECALL: n/a digital. AFFILIATE: direct program pending verification — no public commission terms confirmed.",
    feats: { format: "self-study video courses", price_range_usd: "15-99", subscription_required: false, live_coaching: false, instructor: "Emily Larlham (Kikopup)" },
    verdict: "recommended",
    summary: "Courses from one of the most respected force-free trainers online — progressive reinforcement methods, honest scope, reasonable prices. A strong pick for owners who want quality instruction without a subscription.",
    benefits: [
      { text: "Founded by Emily Larlham (Kikopup) — 500+ free tutorials, conference and shelter-rescue background.", basis: "manufacturer" },
      { text: "Explicitly non-aversive 'progressive reinforcement' methodology — no intimidation-based techniques.", basis: "manufacturer" },
      { text: "Focused courses ($15–$99) — buy only what you need rather than a bundled subscription.", basis: "interpretation" },
    ],
    tradeoffs: [
      { text: "À-la-carte pricing means costs add up across multiple courses.", basis: "interpretation" },
      { text: "Self-paced; complex reactivity cases may still need in-person professional support.", basis: "interpretation" },
    ],
    suited: "Owners who want respected force-free instruction for puppy training, leash walking, or relationship foundations — especially those who prefer buying individual courses.",
    considerations: ["Choose courses by specific problem rather than buying the catalog.", "Confirm the affiliate program terms before promoting; none publicly listed at check time."],
    safety: "Methods are explicitly non-aversive per the publisher's manifesto. Severe behavior cases still warrant professional evaluation.",
    confidence: "moderate",
    body: `## What it is

Dogmantics is Emily Larlham's (Kikopup) training academy — self-study video courses covering puppy training, leash walking, relationship foundations, and more, built on her "progressive reinforcement" methodology.

## What the evidence supports

The official academy (checked ${RETRIEVED}) lists courses from $15 to $99, including a $65 puppy course, $85 leash-walking course, and a $15 relationship-foundations presentation. Larlham's published training manifesto explicitly rejects physical and psychological intimidation.

## Honest limitations

Pricing is per-course, so covering several topics costs more than a bundled subscription. Most courses are self-paced without live feedback. For aggression or severe reactivity, in-person professional help remains the safer route.

## Safety notes

The methodology is explicitly non-aversive. Standard caveat: dogs with bite history or severe reactivity need professional evaluation before home training.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
  },
  {
    slug: "fenzi-dog-sports-academy", name: "Fenzi Dog Sports Academy", brand: "fenzi",
    brandName: "Fenzi Dog Sports Academy", brandUrl: "https://www.fenzidogsportsacademy.com", url: "https://www.fenzidogsportsacademy.com",
    digital: true, network: "direct", cat: "training",
    desc: "Structured online classes in dog sports and behavior from Fenzi Dog Sports Academy — 6-week cohort courses ($65–$260 by feedback level), workshops, webinars, and on-demand content. Force-free methods.",
    notes: "CLAIMS (official site + FAQ, 2026-11-27): 30+ classes per term, 6-week and 3-week sessions, Bronze $65 / Silver $130 / Gold $260 access tiers, webinars $19.95, workshops $29.95–$39.95, library pass 1 year. LIMITATIONS: premium pricing; cohort schedule means waiting for enrollment windows; feedback tier gates instructor input. SAFETY: force-free, science-based instruction per academy. RECALL: n/a digital. AFFILIATE: direct program pending verification.",
    feats: { format: "cohort classes + on-demand", price_range_usd: "19.95-260", subscription_required: false, live_coaching: "tiered", class_length_weeks: "6" },
    verdict: "recommended_with_caveats",
    summary: "A premium, structured academy with real instructor feedback — the closest thing to a classroom experience online. Excellent for sports and serious behavior work; the price and cohort schedule are the trade-offs.",
    benefits: [
      { text: "Cohort-based classes with instructor feedback — rare accountability in online dog training.", basis: "manufacturer" },
      { text: "Wide catalog: 30+ classes per term across sports and behavior, plus webinars and workshops.", basis: "manufacturer" },
      { text: "Force-free, science-based curriculum from established sport trainers.", basis: "interpretation" },
    ],
    tradeoffs: [
      { text: "Premium pricing — Gold tier is $260 per class.", basis: "manufacturer" },
      { text: "Cohort enrollment means waiting for scheduled sessions; Bronze tier has no instructor feedback.", basis: "manufacturer" },
    ],
    suited: "Owners pursuing dog sports (agility, scent work, rally) or serious behavior issues who want structured classes with instructor feedback.",
    considerations: ["Bronze ($65) is read-only — budget for Silver ($130) if you want feedback.", "Check the class schedule before committing; sessions start on fixed dates."],
    safety: "Force-free methods per the academy. Sports training assumes basic health; check with a vet for orthopedic issues.",
    confidence: "moderate",
    body: `## What it is

Fenzi Dog Sports Academy offers structured online classes — 6-week cohort courses, workshops, webinars, and on-demand content — covering dog sports and behavior topics from established instructors.

## What the evidence supports

The official site and FAQ (checked ${RETRIEVED}) document 30+ classes per term, three access tiers (Bronze $65, Silver $130, Gold $260), webinars at $19.95, and workshops at $29.95–$39.95. Classes run on fixed schedules with a one-year library pass after completion.

## Honest limitations

This is the premium end of online training — $260 for a Gold-seat class adds up quickly. Bronze access is read-only with no instructor feedback. Cohort schedules mean you wait for enrollment windows rather than starting immediately.

## Safety notes

Curriculum is force-free and science-based. For dogs with orthopedic conditions, check with a veterinarian before sport-specific training.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
  },
  {
    slug: "three-lost-dogs-academy", name: "3 Lost Dogs Academy", brand: "three-lost-dogs",
    brandName: "3 Lost Dogs Academy", brandUrl: "https://3lostdogsacademy.com", url: "https://3lostdogsacademy.com/join-the-academy/",
    digital: true, network: "direct", cat: "training",
    desc: "Membership dog-training academy from trainers Erin and Jake — full course library including Puppy Survival School, recall and loose-leash programs, live Q&A calls, and private forums. $147/year.",
    notes: "CLAIMS (official join page, 2026-11-27): full library of step-by-step courses + workshop replays, Puppy Survival School (10 courses), twice-monthly live group coaching on Zoom, private trainer forums, $147/year recurring, 60-day money-back guarantee. LIMITATIONS: subscription model; content depth varies; forum-based feedback not 1:1. SAFETY: explicitly reward-based ('real-life rewards, not just treats'); positive-reinforcement approach per site. RECALL: n/a digital. AFFILIATE: direct program pending verification.",
    feats: { format: "membership site + live Q&A", price_usd: "147/yr", subscription_required: true, live_coaching: "group Q&A", guarantee_days: "60" },
    verdict: "recommended",
    summary: "A membership academy built around real-world reliability — recall, loose-leash, puppy survival — with live group coaching. Strong value at $147/year for owners who'll actually use the library.",
    benefits: [
      { text: "Full course library including Puppy Survival School (10 courses) plus workshop replays.", basis: "manufacturer" },
      { text: "Twice-monthly live group coaching calls with the trainers — real-time help.", basis: "manufacturer" },
      { text: "Explicitly reward-based methods; $147/year with 60-day guarantee is competitive.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Recurring subscription — value depends on how much of the library you use.", basis: "interpretation" },
      { text: "Group Q&A rather than private coaching; complex cases may need 1:1 help.", basis: "interpretation" },
    ],
    suited: "Owners who want ongoing access to structured programs — recall, leash manners, puppy foundations — plus occasional live group coaching.",
    considerations: ["Set a reminder to cancel if you stop using it; subscription is recurring.", "Group coaching is not a substitute for private evaluation of aggression cases."],
    safety: "Reward-based methods per the academy. Severe behavior issues still need professional assessment.",
    confidence: "moderate",
    body: `## What it is

3 Lost Dogs Academy is a membership training site from trainers Erin and Jake — a library of step-by-step courses (including the 10-part Puppy Survival School), workshop replays, private forums, and twice-monthly live group coaching calls.

## What the evidence supports

The official join page (checked ${RETRIEVED}) lists the full course library, live Zoom Q&A sessions, forum access to the trainers, $147/year recurring billing, and a 60-day money-back guarantee.

## Honest limitations

It's a subscription — you pay whether or not you log in. Feedback is group-based rather than private 1:1 coaching. The library is broad but self-directed; consistency is on the owner.

## Safety notes

Methods are explicitly reward-based per the academy's materials. Aggression or bite-risk cases need in-person professional evaluation.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
  },
  {
    slug: "woofz", name: "Woofz Dog Training App", brand: "woofz",
    brandName: "Woofz", brandUrl: "https://woofz.com", url: "https://woofz.com",
    digital: true, network: "direct", cat: "training",
    desc: "Gamified dog-training app with 10–15 minute lessons covering puppy basics through behavior issues — customizable by breed and goals, with progress tracking. Free tier with premium subscription.",
    notes: "CLAIMS (App Store listing + official support, 2026-11-27): bite-sized lessons, breed/goal customization, progress tracking; subscriptions weekly (~$7.99–$11.99 w/ trial), quarterly ~$29.99–$49.99, yearly ~$29.99–$59.99 (prices vary by region/promo). LIMITATIONS: app-store subscription pricing is opaque and varies; depth is lighter than dedicated courses; requires consistent phone use. SAFETY: positive-reinforcement curriculum per app description. RECALL: n/a digital. AFFILIATE: program pending verification.",
    feats: { format: "mobile app", subscription_required: true, price_range_usd: "7.99-59.99", lesson_length_min: "10-15", free_tier: true },
    verdict: "recommended_with_caveats",
    summary: "The most approachable entry point in dog training — bite-sized gamified lessons that build habits. Subscription pricing is confusing and the depth is lighter than dedicated courses.",
    benefits: [
      { text: "10–15 minute gamified lessons — lowest friction way to start training.", basis: "manufacturer" },
      { text: "Customizable by breed and goals; covers puppy basics through behavior issues.", basis: "manufacturer" },
      { text: "Progress tracking keeps owners engaged; free tier to evaluate.", basis: "interpretation" },
    ],
    tradeoffs: [
      { text: "Subscription pricing is opaque — multiple overlapping weekly/quarterly/yearly price points.", basis: "manufacturer" },
      { text: "Lesson depth is lighter than dedicated courses; not for complex behavior problems.", basis: "interpretation" },
    ],
    suited: "First-time dog owners and busy owners who want low-effort daily micro-lessons to build training habits.",
    considerations: ["Check the exact price in-app — App Store shows multiple overlapping subscription tiers.", "Treat it as a habit-builder, not a complete program for serious issues."],
    safety: "Positive-reinforcement curriculum per the app description. Severe behavior issues need professional help.",
    confidence: "moderate",
    body: `## What it is

Woofz is a gamified dog-training app offering 10–15 minute lessons covering puppy basics through behavior issues, customizable by breed and goals, with progress tracking.

## What the evidence supports

The App Store listing and official support page (checked ${RETRIEVED}) document the lesson structure, breed/goal customization, and subscription tiers — weekly (~$7.99–$11.99 with trial), quarterly (~$29.99–$49.99), and yearly (~$29.99–$59.99). Prices vary by region and promotion.

## Honest limitations

The subscription menu is genuinely confusing — multiple overlapping price points that appear to be A/B tests. Content depth is lighter than dedicated courses or academies. It's a habit-builder, not a comprehensive program.

## Safety notes

The curriculum uses positive-reinforcement methods per the app description. Complex behavior problems still warrant professional evaluation.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
  },
  // ===== PHYSICAL — verified official pages 2026-11-27 =====
  {
    slug: "chuckit-ultra-ball-launcher", name: "Chuckit! Ultra Ball Launcher", brand: "chuckit", brandName: "Chuckit!",
    brandUrl: "https://chuckit.com", url: "https://chuckit.com/products/ultra-ball-launcher", cat: "toys-enrichment",
    desc: "The classic Chuckit launcher — a hands-free ball-throwing system with the durable Ultra Ball. Turns fetch into a high-energy, low-effort game for dogs and owners.",
    notes: "CLAIMS (official site, 2026-11-27): launcher + Ultra Ball included, durable thermoplastic rubber ball, hands-free throwing. LIMITATIONS: outdoor use mainly; ball is small enough to be a choking hazard for power chewers who destroy it; requires open space. SAFETY: supervise play; inspect ball regularly. RECALL: no CPSC/HC records found 2026-11-27 sweep. AFFILIATE: pending — check Chewy/Amazon/CZS programs.",
    verdict: "recommended",
    summary: "The category-defining fetch launcher — durable, simple, and genuinely changes how much exercise fetch provides. The ball remains the weak point for power chewers.",
    suited: "High-energy dogs and owners who want effortless, high-intensity fetch sessions in open spaces.",
    safety: "Supervise fetch; replace balls that show wear or get chewed into pieces. Size the ball to the dog.",
    body: `## What it is

The Chuckit! Ultra Ball Launcher is the original hands-free ball thrower — a long-handled launcher paired with the durable, high-bounce Ultra Ball.

## What the evidence supports

Chuckit's official product page (checked ${RETRIEVED}) documents the launcher-and-ball system and the Ultra Ball's thermoplastic rubber construction. Our 2026-11-27 recall sweep found no matching CPSC/Health Canada records.

## Honest limitations

It needs open space — not an indoor toy. The Ultra Ball is chewable; determined dogs can destroy it, creating a choking hazard. It's a fetch tool, not a training system.

## Safety notes

Supervise play and inspect the ball regularly; discard if pieces break off. Size appropriately — the standard ball suits medium dogs.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for Chuckit! Ultra Ball Launcher."}`,
  },
  {
    slug: "petsafe-easy-walk-harness", name: "PetSafe Easy Walk Harness", brand: "petsafe", brandName: "PetSafe",
    brandUrl: "https://www.petsafe.net", url: "https://www.petsafe.net/easy-walk-harness", cat: "walking-travel",
    desc: "Front-clip no-pull harness that redirects dogs sideways when they pull — distributes pressure across the chest instead of the trachea. Adjustable, machine-washable.",
    notes: "CLAIMS (official site, 2026-11-27): front-clip attachment redirects pulling, chest strap disperses pressure, quick-snap buckles, machine washable. LIMITATIONS: fit is critical — poor fit causes rubbing or escape; some dogs learn to forge ahead anyway; not a training substitute. SAFETY: properly fitted front-clip harness reduces tracheal pressure vs collar. RECALL: no CPSC/HC records found 2026-11-27. AFFILIATE: pending — PetSafe via Chewy/Impact likely.",
    verdict: "recommended_with_caveats",
    summary: "The best-known front-clip no-pull harness — genuinely helps many pullers when fitted correctly. Fit and consistency determine whether it works.",
    suited: "Pulling dogs where owners want a management tool while training loose-leash skills; dogs prone to tracheal pressure from collars.",
    safety: "Measure and fit carefully — a loose front-clip harness can be slipped. Check for rubbing at the chest strap.",
    body: `## What it is

The PetSafe Easy Walk is a front-clip harness: the leash attaches at the chest, so when a dog pulls, they're gently redirected sideways rather than forward — reducing pulling pressure on the trachea.

## What the evidence supports

PetSafe's official product page (checked ${RETRIEVED}) documents the front-clip design, chest-strap pressure distribution, quick-snap buckles, and machine-washable construction. Our 2026-11-27 recall sweep found no matching CPSC/Health Canada records.

## Honest limitations

Fit is everything — a poorly sized harness rubs or lets the dog slip out. Some dogs learn to pull harder in a front-clip harness. It manages pulling; it doesn't train it — pair with consistent loose-leash work.

## Safety notes

A properly fitted front-clip harness is gentler on the trachea than a collar for pullers. Check fit regularly, especially on growing puppies.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for PetSafe Easy Walk Harness."}`,
  },
  {
    slug: "trixie-activity-flip-board", name: "Trixie Two-in-One Activity Flip Board", brand: "trixie", brandName: "Trixie",
    brandUrl: "https://www.trixie.de", url: "https://www.trixie.de/en/43167-two-in-one-activity-flip-board.html", cat: "toys-enrichment",
    desc: "Two-sided interactive puzzle board — flip it for different challenge configurations. Treat compartments, sliding elements, and cones engage a dog's problem-solving instincts.",
    notes: "CLAIMS (official product page, 2026-11-27): two-in-one design (flip for alternate challenges), plastic construction, treat-hiding compartments. LIMITATIONS: plastic durability; intermediate difficulty — not for complete beginners or destruction-prone chewers. SAFETY: supervise; plastic pieces can break. RECALL: no CPSC/HC records found 2026-11-27 sweep. AFFILIATE: pending — check Chewy/Amazon.",
    verdict: "recommended_with_caveats",
    summary: "A clever two-sided puzzle feeder with real variety — more engaging than single-config puzzles. Plastic construction limits durability for power chewers.",
    suited: "Dogs who have outgrown beginner puzzles and owners wanting varied indoor enrichment without buying multiple toys.",
    safety: "Supervise play; plastic construction can crack with determined chewers. Remove broken pieces immediately.",
    body: `## What it is

The Trixie Activity Flip Board is a two-sided interactive puzzle — flip it over for different challenge configurations with treat compartments, sliding elements, and cones.

## What the evidence supports

Trixie's official product page (checked ${RETRIEVED}) documents the two-in-one design, plastic construction, and treat-hiding mechanics. Our 2026-11-27 recall sweep found no matching CPSC/Health Canada records.

## Honest limitations

It's plastic — less durable than rubber puzzle toys, and determined chewers can crack it. Difficulty is intermediate; complete puzzle beginners may need a simpler starter toy first.

## Safety notes

Supervise play and inspect for cracks; discard if pieces break. Not for unsupervised use or aggressive chewers.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for Trixie Activity Flip Board."}`,
  },
  {
    slug: "kong-flyer", name: "KONG Flyer", brand: "kong", brandName: "KONG",
    brandUrl: "https://www.kongcompany.com", url: "https://www.kongcompany.com/products/flyer", cat: "toys-enrichment",
    desc: "Aerodynamic rubber fetch disc — skips low across grass and water, floats for water retrieves. Made from KONG's classic natural rubber.",
    notes: "CLAIMS (official site, 2026-11-27): natural rubber construction, aerodynamic flight, skips on land, floats for water play, multiple sizes/colors. LIMITATIONS: small sizes are chewable; disc flight requires some throwing skill. SAFETY: supervise; natural rubber non-toxic. RECALL: no CPSC/HC records found 2026-11-27 sweep. AFFILIATE: pending — KONG via Amazon/Chewy.",
    verdict: "recommended",
    summary: "A durable, versatile fetch disc from the rubber-toy benchmark brand — skips, floats, and survives real play. Size up for power chewers.",
    suited: "Dogs who love fetch, especially those who enjoy water retrieves; owners wanting one toy for land and water.",
    safety: "Natural rubber is non-toxic. Supervise play; small sizes are chewable — inspect regularly.",
    body: `## What it is

The KONG Flyer is an aerodynamic rubber fetch disc that skips low across grass, floats for water retrieves, and comes in multiple sizes and colors.

## What the evidence supports

KONG's official product documentation (checked ${RETRIEVED}) confirms the natural-rubber construction and the skip-and-float design. Our 2026-11-27 recall sweep found no matching CPSC/Health Canada records.

## Honest limitations

Small sizes are chewable — power chewers should get the large size or a different toy. Disc flight takes practice; it's not as effortless as a ball launcher.

## Safety notes

Natural rubber is non-toxic. Supervise play and inspect for damage; discard worn discs.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for KONG Flyer."}`,
  },
  {
    slug: "kong-wubba", name: "KONG Wubba", brand: "kong", brandName: "KONG",
    brandUrl: "https://www.kongcompany.com", url: "https://www.kongcompany.com/products/wubba", cat: "toys-enrichment",
    desc: "Erratic-bounce fetch toy with an internal squeaker — unpredictable movement keeps dogs engaged. Made from KONG's natural rubber.",
    notes: "CLAIMS (official site, 2026-11-27): natural rubber, erratic bounce, internal squeaker, multiple sizes. LIMITATIONS: squeaker is a failure point (dogs extract it); bounce unpredictability isn't for every dog. SAFETY: supervise; squeaker ingestion risk if extracted. RECALL: no CPSC/HC records found 2026-11-27 sweep. AFFILIATE: pending — KONG via Amazon/Chewy.",
    verdict: "recommended_with_caveats",
    summary: "A fun, unpredictable fetch toy from a trusted rubber brand — the squeaker is both the appeal and the weak point.",
    suited: "Fetch-loving dogs who enjoy squeaky, erratic toys; moderate chewers who won't destroy rubber quickly.",
    safety: "Supervise play — extracted squeakers are a choking hazard. Inspect regularly.",
    body: `## What it is

The KONG Wubba is a fetch toy made from natural rubber with an internal squeaker — its erratic bounce keeps dogs guessing and engaged.

## What the evidence supports

KONG's official product page (checked ${RETRIEVED}) documents the natural-rubber construction, erratic-bounce design, and internal squeaker. Our 2026-11-27 recall sweep found no matching CPSC/Health Canada records.

## Honest limitations

The squeaker is the weak point — determined dogs extract it, creating a choking hazard. Erratic bounce isn't for every dog; some find it frustrating rather than fun.

## Safety notes

Supervise play and inspect for squeaker damage. If the squeaker is extracted, discard the toy.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for KONG Wubba."}`,
  },
  {
    slug: "chuckit-indoor-roller", name: "Chuckit! Indoor Roller", brand: "chuckit", brandName: "Chuckit!",
    brandUrl: "https://chuckit.com", url: "https://chuckit.com/products/indoor-roller", cat: "toys-enrichment",
    desc: "A fetch ball designed for indoor play — soft enough for hardwood, retrieves under furniture. Compact launcher included for apartment-friendly fetch.",
    notes: "CLAIMS (official site, 2026-11-27): indoor-safe ball, compact launcher, retrieves under furniture. LIMITATIONS: indoor space still required; ball is small — supervision needed for chewers. SAFETY: supervise; inspect ball. RECALL: no CPSC/HC records found 2026-11-27 sweep. AFFILIATE: pending — check Chewy/Amazon/CZS.",
    verdict: "recommended_with_caveats",
    summary: "The apartment-dweller's fetch solution — a soft indoor ball and compact launcher that makes hallway fetch actually work.",
    suited: "Owners in apartments or small homes with high-energy dogs who need indoor exercise options.",
    safety: "Supervise indoor fetch; small ball is a hazard for power chewers. Inspect regularly.",
    body: `## What it is

The Chuckit! Indoor Roller is a fetch system designed for indoor use — a soft ball that won't damage floors and a compact launcher sized for tight spaces.

## What the evidence supports

Chuckit's official product page (checked ${RETRIEVED}) documents the indoor-safe ball construction and compact launcher. Our 2026-11-27 recall sweep found no matching CPSC/Health Canada records.

## Honest limitations

You still need hallway or room to run — it's not magic in a studio apartment. The small ball is chewable; power chewers need supervision.

## Safety notes

Supervise play and inspect the ball; discard if damaged. Size to the dog — the standard ball suits small-to-medium dogs.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for Chuckit! Indoor Roller."}`,
  },
];

// ---------- ASSESSMENTS FOR EXISTING PRODUCTS THAT LACKED THEM ----------
// Slug references the existing product; facts verified 2026-11-27.
const EXISTING_ASSESSMENTS = [
  {
    slug: "fi-series-3-gps-collar",
    name: "Fi Series 3 GPS Dog Collar", url: "https://shop.tryfi.com",
    notes: "CLAIMS (official + reviews, 2026-11-27): GPS/GLONASS/Galileo + LTE-M (AT&T), Safe Zone geofencing, Lost Dog Mode, activity/walk tracking, ~1-month battery with base, IP68. PRICE: collar from ~$99–$102 + mandatory subscription ($19.99/mo or prepaid $99/6mo, $189/yr, $339/2yr) + $20 activation. LIMITATIONS: US-only (AT&T network); subscription is mandatory for tracking; no training features (no beep/vibrate/light); walk-tracking quirks reported. SAFETY: collar-mounted tracker — ensure proper fit, monitor skin. RECALL: no CPSC/HC records found 2026-11-27. AFFILIATE: pending — Fi program via network TBD.",
    verdict: "recommended_with_caveats",
    summary: "The best-reviewed GPS tracker for US dog owners — reliable tracking, month-long battery, genuinely useful geofence alerts. The mandatory subscription and US-only coverage are the real caveats.",
    benefits: [
      { text: "Multi-constellation GPS with LTE backup — strong independent-test coverage scores.", basis: "manufacturer" },
      { text: "Safe Zone geofencing, Lost Dog Mode, and walk tracking in one collar.", basis: "manufacturer" },
      { text: "~1-month battery with the charging base — best-in-class endurance.", basis: "interpretation" },
    ],
    tradeoffs: [
      { text: "Subscription is mandatory for tracking — $19.99/mo or prepaid blocks; total cost is much higher than the collar price.", basis: "manufacturer" },
      { text: "US-only — relies on AT&T LTE-M; useless internationally.", basis: "manufacturer" },
      { text: "No training features (no beep/vibrate/light); walk auto-end quirks reported.", basis: "interpretation" },
    ],
    suited: "US owners of escape-prone or adventure dogs who want reliable location tracking and activity monitoring and accept the subscription cost.",
    considerations: ["Factor the mandatory subscription into total cost — it's not optional for tracking.", "Not suitable for international travel — AT&T US coverage only."],
    safety: "Ensure proper collar fit; monitor for rubbing. Tracker is a management tool, not a training device.",
    confidence: "moderate",
    body: `## What it is

The Fi Series 3 is a GPS dog collar combining multi-constellation satellite tracking (GPS/GLONASS/Galileo) with AT&T LTE-M cellular backup — Safe Zone geofencing, Lost Dog Mode, and walk/activity tracking.

## What the evidence supports

Independent testing (checked ${RETRIEVED}) ranks it among the top GPS collars for coverage and battery life — roughly a month per charge with the base. The official specs confirm IP68 water resistance and the feature set.

## Honest limitations

The subscription is mandatory for any tracking — $19.99/month or prepaid blocks ($99/6mo, $189/yr, $339/2yr) plus a $20 activation fee. It's US-only (AT&T network). There are no training features, and some users report walk-tracking quirks.

## Safety notes

Ensure proper fit and check for rubbing. It's a location/activity tool — not a substitute for training or containment.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for Fi Series 3."}`,
  },
  {
    slug: "k-and-h-cooling-pet-bed",
    name: "K&H Coolin' Pet Cot", url: "https://khpet.com",
    notes: "CLAIMS (official site, 2026-11-27): elevated cot with refillable cooling center, mesh top for airflow, holds up to 200 lbs, indoor/outdoor. PRICE: ~$59.98 (marked down from $93.99). LIMITATIONS: cooling pack needs freezing/recharging; effectiveness depends on ambient conditions; not a substitute for AC in extreme heat. SAFETY: elevated design keeps pets off hot ground; mesh center breathable. RECALL: no CPSC/HC records found 2026-11-27. AFFILIATE: pending — K&H via Chewy/Amazon.",
    verdict: "recommended_with_caveats",
    summary: "An elevated cot with a freeze-able cooling panel — genuinely cooler than a standard bed in warm weather. Cooling effectiveness fades as the pack warms; extreme heat still needs real AC.",
    benefits: [
      { text: "Refillable cooling center + elevated mesh design — airflow from all sides.", basis: "manufacturer" },
      { text: "Holds up to 200 lbs; indoor/outdoor use; tool-free assembly.", basis: "manufacturer" },
      { text: "Colorado brand with 25+ years of pet-product experience.", basis: "interpretation" },
    ],
    tradeoffs: [
      { text: "Cooling pack must be frozen/recharged — effectiveness drops as it warms.", basis: "manufacturer" },
      { text: "Not sufficient alone in extreme heat — pair with shade/AC.", basis: "interpretation" },
    ],
    suited: "Dogs in warm climates, outdoor/patio use, and owners wanting a cooler alternative to foam beds in summer.",
    considerations: ["Freeze the cooling panel ahead of hot days; have a backup plan for extreme heat.", "Mesh center isn't ideal for dogs who prefer plush surfaces."],
    safety: "Elevated design keeps pets off hot surfaces; ensure frame is stable on the intended floor.",
    confidence: "moderate",
    body: `## What it is

The K&H Coolin' Pet Cot is an elevated dog bed with a refillable cooling panel — the freeze-able center plus mesh construction keeps pets cooler than a standard bed.

## What the evidence supports

K&H's official product page (checked ${RETRIEVED}) documents the refillable cooling center, breathable mesh, 200-lb capacity, and indoor/outdoor use. Our 2026-11-27 recall sweep found no matching records.

## Honest limitations

The cooling panel must be frozen ahead of time and warms over hours — it's a supplement, not air conditioning. In extreme heat, shade and real cooling are still needed. The mesh surface isn't for dogs who prefer plush beds.

## Safety notes

Elevated design keeps pets off hot ground. Ensure the frame is stable on the intended surface.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for K&H Coolin' Pet Cot."}`,
  },
  {
    slug: "k-and-h-orthopedic-bolster-bed",
    name: "K&H Original Bolster Pet Cot", url: "https://khpet.com",
    notes: "CLAIMS (official site, 2026-11-27): elevated cot with removable plush bolster, waterproof heavy-denier fabric, mesh center, holds up to 200 lbs, removable washable cover, from $44.95. LIMITATIONS: it's an elevated cot, not a traditional foam orthopedic bed — dogs needing deep joint support may prefer memory foam; bolster is for security not orthopedic support. SAFETY: elevated keeps off cold/hot ground; non-skid feet. RECALL: no CPSC/HC records found 2026-11-27. AFFILIATE: pending — K&H via Chewy/Amazon.",
    verdict: "recommended_with_caveats",
    summary: "A sturdy elevated cot with a security bolster — great for keeping dogs cool and off the ground. It's not a true orthopedic foam bed; dogs with joint issues may need memory foam instead.",
    benefits: [
      { text: "Elevated mesh design keeps dogs cool and off wet/cold ground.", basis: "manufacturer" },
      { text: "Removable bolster adds a security edge; washable cover; holds 200 lbs.", basis: "manufacturer" },
      { text: "Tool-free assembly; indoor/outdoor versatility.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Elevated cot design — not a traditional orthopedic foam bed; deep joint support is limited.", basis: "interpretation" },
      { text: "Mesh surface isn't for dogs who prefer plush surfaces.", basis: "interpretation" },
    ],
    suited: "Dogs who overheat or need elevation, outdoor/patio use, and owners wanting a durable easy-clean bed. Dogs with arthritis may prefer a memory-foam orthopedic bed instead.",
    considerations: ["This is an elevated cot, not a foam orthopedic bed — choose based on your dog's actual support needs.", "Size up for larger breeds; check weight capacity."],
    safety: "Non-skid feet; ensure frame stability. Elevated design reduces pressure on joints vs hard floors.",
    confidence: "moderate",
    body: `## What it is

The K&H Original Bolster Pet Cot is an elevated dog bed — a sturdy frame with a breathable mesh center and a removable plush bolster for security. It keeps dogs off the ground, cooler in warm weather and drier in wet conditions.

## What the evidence supports

K&H's official product page (checked ${RETRIEVED}) documents the waterproof heavy-denier fabric, removable washable bolster and cover, 200-lb capacity, and tool-free assembly. Our 2026-11-27 recall sweep found no matching records.

## Honest limitations

Despite the "orthopedic" framing in some listings, this is an elevated cot, not a memory-foam bed — it provides elevation and airflow, not deep joint cushioning. Dogs with arthritis may do better on a dedicated foam orthopedic bed. The mesh surface isn't for dogs who prefer plush.

## Safety notes

Non-skid feet and a stable frame; the elevated design reduces contact pressure versus hard floors. Ensure correct sizing for the dog's weight.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for K&H Original Bolster Pet Cot."}`,
  },
  {
    slug: "kurgo-tru-fit-smart-harness",
    name: "Kurgo Tru-Fit Smart Harness", url: "https://www.kurgo.com",
    notes: "CLAIMS (official site, 2026-11-27): five adjustment points for near-custom fit, front+back leash attachments, padded chest plate disperses kinetic energy, ripstop fabric, 10-inch seat-belt loop; Enhanced Strength version is crash-tested to 75 lbs. PRICE: $17.52–$42.99 by version/size. LIMITATIONS: seat-belt loop is not crash-tested on base model (Enhanced Strength is); fit still requires measuring. SAFETY: padded chest reduces tracheal pressure; crash-tested variant for car travel. RECALL: no CPSC/HC records found 2026-11-27. AFFILIATE: pending — Kurgo via Chewy/Amazon.",
    verdict: "recommended",
    summary: "A well-regarded adjustable harness with genuine crash-tested variants — strong pick for walking and car travel. The base model's seat-belt loop isn't crash-rated; buy the Enhanced Strength version for vehicles.",
    benefits: [
      { text: "Five adjustment points — near-custom fit across breeds and body types.", basis: "manufacturer" },
      { text: "Enhanced Strength version is crash-tested to 75 lbs with all-steel buckles.", basis: "manufacturer" },
      { text: "Padded chest plate disperses pressure; front+back leash attachments.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Base model's seat-belt loop is not crash-tested — only the Enhanced Strength version is.", basis: "manufacturer" },
      { text: "Fit requires measuring neck and chest; sizing mistakes cause rubbing.", basis: "interpretation" },
    ],
    suited: "Owners who want one harness for walking and car travel, especially larger or adventure dogs. For vehicle use, choose the crash-tested Enhanced Strength version.",
    considerations: ["For car travel, buy the Enhanced Strength (crash-tested) version — the base seat-belt loop is not rated.", "Measure neck and chest before ordering; Kurgo publishes a sizing guide."],
    safety: "Padded chest plate reduces pressure on trachea/sternum. Ensure snug but non-restrictive fit.",
    confidence: "moderate",
    body: `## What it is

The Kurgo Tru-Fit Smart Harness is an adjustable dog harness with five fit points, padded chest plate, and front/back leash attachments. A separate Enhanced Strength version is crash-tested for vehicle travel.

## What the evidence supports

Kurgo's official product page (checked ${RETRIEVED}) documents the five adjustment points, ripstop fabric, quick-release buckles, and the crash-tested Enhanced Strength variant rated to 75 lbs. Our 2026-11-27 recall sweep found no matching records.

## Honest limitations

The base model's seat-belt loop is NOT crash-tested — only the Enhanced Strength version is. Fit requires careful measuring. It's a management/comfort harness; it doesn't train loose-leash walking by itself.

## Safety notes

The padded chest plate reduces tracheal pressure versus collar-walking. For vehicle travel, use the crash-tested version and proper restraint.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for Kurgo Tru-Fit Smart Harness."}`,
  },
  {
    slug: "petsafe-healthy-pet-simply-feed",
    name: "PetSafe Healthy Pet Simply Feed", url: "https://www.petsafe.com",
    notes: "CLAIMS (official site, 2026-11-27): automatic feeder, up to 12 meals/day, portions 1/8–4 cups, 24-cup capacity, Slow Feed mode spreads meals over 15 min, pet-proof dispenser, conveyor anti-jam, dishwasher-safe parts. PRICE: $95.99 (was $149.99). LIMITATIONS: indoor use only; dry/semi-moist kibble up to 3/4in — no raw/wet food; requires D-cell batteries or adapter; occasional jams reported. SAFETY: BPA-free plastic; scheduled feeding helps weight management. RECALL: no CPSC/HC records found 2026-11-27. AFFILIATE: pending — PetSafe via Chewy/Impact/Amazon.",
    verdict: "recommended_with_caveats",
    summary: "A reliable programmable feeder with a genuinely useful Slow Feed mode — solves scheduled feeding and fast-eating in one device. Dry kibble only, and the price is on the higher end.",
    benefits: [
      { text: "12 scheduled meals/day with 1/8–4 cup portions — precise scheduled feeding.", basis: "manufacturer" },
      { text: "Slow Feed mode spreads meals over 15 minutes — helps fast eaters.", basis: "manufacturer" },
      { text: "Anti-jam conveyor handles varied kibble shapes; pet-proof dispenser.", basis: "manufacturer" },
    ],
    tradeoffs: [
      { text: "Dry/semi-moist kibble only — no raw, wet, or fresh food.", basis: "manufacturer" },
      { text: "Pricey at ~$96; requires D-cell batteries or separate adapter.", basis: "interpretation" },
      { text: "Occasional jam reports; indoor use only.", basis: "interpretation" },
    ],
    suited: "Owners who need scheduled feeding for weight management, fast eaters who benefit from slow-feed dispensing, or anyone wanting reliable portion control.",
    considerations: ["Kibble only — won't handle raw, wet, or fresh food.", "Factor battery/adapter cost; indoor use only."],
    safety: "BPA-free materials; dishwasher-safe parts. Scheduled portions aid weight management.",
    confidence: "moderate",
    body: `## What it is

The PetSafe Healthy Pet Simply Feed is a programmable automatic feeder — up to 12 meals per day, 1/8–4 cup portions, 24-cup capacity, with a Slow Feed mode that dispenses over 15 minutes.

## What the evidence supports

PetSafe's official product page (checked ${RETRIEVED}) documents the scheduling, portion range, Slow Feed mode, anti-jam conveyor, and pet-proof dispenser. Our 2026-11-27 recall sweep found no matching records.

## Honest limitations

It's dry/semi-moist kibble only — no raw, wet, or fresh food. At ~$96 it's premium-priced for a feeder. Indoor use only, and it needs D-cell batteries or a separate adapter. Some users report occasional jams.

## Safety notes

BPA-free construction, dishwasher-safe parts. Consistent scheduled portions support weight management.

${"RECALL: checked 2026-11-27 against CPSC + Health Canada datasets — no matching records for PetSafe Healthy Pet Simply Feed."}`,
  },
];

// ---------- RUN ----------
let productsCreated = 0, assessmentsCreated = 0, skipped = 0;

for (const p of PRODUCTS) {
  const { prod, created } = await ensureProduct(p);
  if (created) productsCreated++;
  await ensureOfferAndEvidence(p, prod);
  if (await ensureAssessment(p, prod)) assessmentsCreated++;
  else skipped++;
  console.log(`DONE ${p.slug}`);
}

for (const p of EXISTING_ASSESSMENTS) {
  const { data: prod } = await sb.from("products").select("id").eq("slug", p.slug).maybeSingle();
  if (!prod) { console.log(`MISSING PRODUCT ${p.slug}`); continue; }
  const srcId = await sourceFor(`${p.name} — official site`, p.url, p.name, `Backfill assessment evidence ${RETRIEVED}.`);
  const { data: dupEv } = await sb.from("evidence_items").select("id")
    .eq("product_id", prod.id).eq("locator", p.url).maybeSingle();
  if (!dupEv) {
    await sb.from("evidence_items").insert({
      product_id: prod.id, source_id: srcId, evidence_type: "manufacturer_page",
      locator: p.url, reliability_class: "primary", collected_at: `${RETRIEVED}T00:00:00Z`,
      notes: `Retrieved ${RETRIEVED}. ${p.notes}`,
    });
  }
  const made = await ensureAssessment(p, prod);
  if (made) assessmentsCreated++; else skipped++;
  console.log(`DONE ${p.slug} (existing product)`);
}

console.log(`done: ${productsCreated} new products, ${assessmentsCreated} assessments, ${skipped} skipped`);
