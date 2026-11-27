// Creates DRAFT product_assessment content items + versions + profiles +
// citations for the 10 launch-priority products. Drafts only — nothing is
// submitted for review, approved, or published. Idempotent by slug.
// Editorial content is grounded in each product's evidence_items notes
// (manufacturer primary sources + 2026-11-27 CPSC/HC recall sweep).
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

const RECALL =
  "Recall check 2026-11-27: no matching record in the full official CPSC recall dataset " +
  "(10,407 records) or Health Canada open data where checked. Recalls are ongoing — " +
  "re-verify at cpsc.gov before any purchase decision.";

// slug → editorial draft. basis: "evidence" = manufacturer/spec fact,
// "interpretation" = our editorial judgement.
const ASSESSMENTS = [
  {
    slug: "kong-classic-dog-toy",
    verdict: "recommended",
    confidence: "moderate",
    summary:
      "The KONG Classic is the benchmark stuffable rubber toy: durable, unpredictable bounce, freezer-safe, and sized for almost every dog. It earns our recommendation as a first enrichment toy, with the caveat that no rubber toy is indestructible for heavy chewers.",
    benefits: [
      { text: "Natural rubber formula that stands up to real chewing better than most plush or plastic toys", basis: "evidence" },
      { text: "Can be stuffed with food or frozen, extending engagement from minutes to hours", basis: "evidence" },
      { text: "Unpredictable bounce makes it useful for fetch and mental engagement", basis: "evidence" },
    ],
    tradeoffs: [
      { text: "Not indestructible — aggressive chewers can eventually damage or break pieces off", basis: "evidence" },
      { text: "Correct size matters; too small is a choking hazard, too large is less engaging", basis: "evidence" },
    ],
    suited: [
      { text: "First-time dog owners wanting one versatile, durable toy", basis: "interpretation" },
      { text: "Dogs that enjoy food puzzles and chewing", basis: "interpretation" },
    ],
    considerations: [
      { text: "Match the size to your dog's weight using the manufacturer's chart — do not guess", basis: "evidence" },
      { text: "Inspect regularly and discard if chunks break off; supervise heavy chewers", basis: "evidence" },
    ],
    safety:
      "Supervise play, especially with powerful chewers. Discard the toy if pieces break off or it develops sharp edges. Avoid for dogs that habitually swallow large fragments.",
    body: `## What it is

The KONG Classic is a one-piece natural-rubber toy, hollow in the middle so it can be stuffed with kibble, treats, or peanut butter and frozen. Available in sizes XXS–XL.

## Who it's for

A strong default for most dogs — especially first-time owners who want one durable toy that works for chewing, fetching and food puzzles.

## What the evidence supports

Manufacturer documentation confirms the durable rubber formula, stuffing/freeze capability and bounce characteristics. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## Honest limitations

No rubber toy is indestructible. Aggressive chewers can damage KONGs, and a wrong size is either boring or unsafe. This assessment is based on manufacturer information — we have not yet completed hands-on durability testing.

## Safety notes

Supervise play, inspect for damage, and discard if pieces break off. Size selection matters — follow the weight chart on the official product page.

${RECALL}`,
  },
  {
    slug: "outward-hound-hide-a-squirrel",
    verdict: "recommended_with_caveats",
    confidence: "moderate",
    summary:
      "Hide A Squirrel is a genuinely clever plush puzzle — dogs extract squeaky 'squirrels' from a tree trunk, with four difficulty levels. Recommended for gentle dogs, with clear supervision caveats for chewers and a note that spares cost extra.",
    benefits: [
      { text: "Adjustable difficulty across four levels lets the toy grow with the dog", basis: "evidence" },
      { text: "Squeaky inner toys provide sensory reward that sustains interest", basis: "evidence" },
      { text: "Replaceable squeakers extend the toy's usable life", basis: "evidence" },
    ],
    tradeoffs: [
      { text: "Plush construction — not suitable for destructive chewers", basis: "evidence" },
      { text: "Lost or destroyed squirrels must be replaced separately", basis: "evidence" },
    ],
    suited: [
      { text: "Gentle-to-moderate chewers who enjoy puzzle toys", basis: "interpretation" },
      { text: "Dogs needing mental stimulation rather than heavy chewing outlets", basis: "interpretation" },
    ],
    considerations: [
      { text: "Start at puzzle level 1 and only advance when your dog solves it easily", basis: "interpretation" },
      { text: "Factor ongoing cost of replacement squirrels into the purchase decision", basis: "interpretation" },
    ],
    safety:
      "Supervise play. Remove the toy if fabric tears. Squeakers are choking hazards if extracted — keep spare squirrels stored safely and discard damaged pieces.",
    body: `## What it is

A plush 'tree trunk' with hidden pockets; dogs pull out small squeaky toy squirrels. Sold in four puzzle levels — level 1 has fewer, easier-to-reach squirrels for beginners.

## Who it's for

Gentle dogs that enjoy foraging-style puzzles. Not a chew toy.

## What the evidence supports

The manufacturer documents the four difficulty levels, replaceable squeakers and plush construction. Outward Hound publishes chew-toy safety guidance. Our 2026-11-27 recall sweep found no matching records.

## Honest limitations

This is a plush toy — destructive chewers will destroy it quickly, and the inner squeakers are a genuine (manageable) hazard if the fabric tears. Replacement squirrels are an ongoing cost. No hands-on testing yet.

## Safety notes

Supervise, remove if fabric tears, and keep spare squeakers away from the dog when not in use.

${RECALL}`,
  },
  {
    slug: "chuckit-ultra-ball",
    verdict: "recommended",
    confidence: "moderate",
    summary:
      "The Ultra Ball is the classic high-bounce fetch toy — durable rubber, bright colors, and compatibility with every Chuckit! launcher. Recommended for fetch-loving dogs; keep it away from unsupervised aggressive chewers.",
    benefits: [
      { text: "High-bounce rubber construction built for repeated fetching", basis: "evidence" },
      { text: "Compatible with all Chuckit! launchers for extended fetch sessions", basis: "evidence" },
      { text: "Bright colors aid visibility outdoors; available in four sizes", basis: "evidence" },
    ],
    tradeoffs: [
      { text: "Not intended for aggressive chewers left unsupervised", basis: "evidence" },
      { text: "Not a floating toy despite being water-friendly", basis: "evidence" },
    ],
    suited: [
      { text: "Dogs that love fetch and have a reliable retrieve", basis: "interpretation" },
      { text: "Owners who want launcher compatibility for high-energy dogs", basis: "interpretation" },
    ],
    considerations: [
      { text: "Launcher is sold separately — factor that into cost if you don't own one", basis: "evidence" },
      { text: "Inspect for cracks regularly and discard damaged balls", basis: "evidence" },
    ],
    safety:
      "Inspect for cracks before each use and discard if damaged. Size the ball to the dog — a ball too small is a choking risk. Not a substitute for chew-toy supervision.",
    body: `## What it is

A durable rubber fetch ball with a high bounce, sized small through giant, designed to work with all Chuckit! launchers.

## Who it's for

Fetch-oriented dogs and owners who want a ball that survives repeated launcher use.

## What the evidence supports

Manufacturer documentation confirms the durable rubber build, launcher compatibility and size range. Our 2026-11-27 recall sweep found no matching records.

## Honest limitations

It is a fetch toy, not a chew toy — aggressive chewers should not have unsupervised access. It is water-friendly but will not float for water retrieval. No hands-on testing yet.

## Safety notes

Inspect for cracks and discard damaged balls. Choose the size appropriate to your dog.

${RECALL}`,
  },
  {
    slug: "outward-hound-fun-feeder-slo-bowl",
    verdict: "recommended",
    confidence: "moderate",
    summary:
      "The Fun Feeder Slo Bowl turns mealtime into a foraging puzzle that genuinely slows eating. Recommended for fast eaters — with honest notes that some dogs lose interest or flip it, and very small kibble can spill.",
    benefits: [
      { text: "Maze design measurably slows eating pace, supporting digestion", basis: "evidence" },
      { text: "Food-safe materials, dishwasher-safe for easy cleaning", basis: "evidence" },
      { text: "Manufacturer states BPA/PVC/lead/phthalate-free construction (verified on maker page 2026-11-16)", basis: "evidence" },
    ],
    tradeoffs: [
      { text: "Some dogs lose interest or flip the bowl — not universally engaging", basis: "evidence" },
      { text: "Very small kibble can spill out of the maze channels", basis: "evidence" },
      { text: "Not suitable for wet food", basis: "evidence" },
    ],
    suited: [
      { text: "Fast eaters that gulp food and could benefit from slower pacing", basis: "interpretation" },
      { text: "Owners wanting a low-cost enrichment addition to mealtimes", basis: "interpretation" },
    ],
    considerations: [
      { text: "Choose size by dog — small vs large versions exist; check kibble size compatibility", basis: "evidence" },
      { text: "Supervise first uses to confirm your dog engages rather than flips it", basis: "interpretation" },
    ],
    safety:
      "Clean regularly and supervise first uses. Choose the correct size for your dog and avoid very small kibble that can spill.",
    body: `## What it is

A maze-patterned slow-feeder bowl that makes dogs work for their kibble, extending meal time and slowing intake. Available in small and large sizes, dishwasher-safe.

## Who it's for

Fast eaters and owners looking for a simple, low-cost way to add mental engagement to mealtime.

## What the evidence supports

The manufacturer documents the maze design, food-safe materials and dishwasher-safe care. The BPA/PVC/lead/phthalate-free claim was verified on the maker page (checkedlab, 2026-11-16). Our recall sweep found no US or Canada records.

## Honest limitations

Not every dog engages — some flip it or lose interest. Very small kibble can spill. Wet food is not suitable. No hands-on testing yet.

## Safety notes

Clean regularly, supervise first uses, and pick the size matching your dog.

${RECALL}`,
  },
  {
    slug: "petmate-replendish-gravity-feeder",
    verdict: "recommended_with_caveats",
    confidence: "moderate",
    summary:
      "The Replendish is a dependable gravity feeder with a large BPA-free reservoir — genuinely useful for free-feeding setups. Recommended with caveats: it offers no portion control, so it suits free-fed dogs rather than measured-meal plans.",
    benefits: [
      { text: "Gravity mechanism keeps food available as the bowl empties — no daily refills", basis: "evidence" },
      { text: "BPA-free reservoir in capacities from 2.5 to 18 lb", basis: "evidence" },
      { text: "Simple design is easy to clean and difficult to misuse", basis: "interpretation" },
    ],
    tradeoffs: [
      { text: "Free-feeding only — no portion control or scheduled meals", basis: "evidence" },
      { text: "Dry food only; not for wet food", basis: "evidence" },
      { text: "Some dogs learn to tip the unit or gulp rapidly", basis: "evidence" },
    ],
    suited: [
      { text: "Owners who free-feed and want a large-capacity, low-maintenance dispenser", basis: "interpretation" },
      { text: "Multi-dog or large-breed households needing bigger reserves", basis: "interpretation" },
    ],
    considerations: [
      { text: "Requires a flat, stable surface — secure it if your dog is a tipper", basis: "evidence" },
      { text: "Clean regularly; watch for moisture/mold in humid climates", basis: "evidence" },
      { text: "Not appropriate if your dog needs measured portions or weight management", basis: "interpretation" },
    ],
    safety:
      "Place on a flat, stable surface and secure against tipping. Clean the reservoir regularly, especially in humid environments.",
    body: `## What it is

A gravity-fed dry-food dispenser: kibble flows from a BPA-free reservoir into the bowl as it empties. Available in capacities from 2.5 to 18 lb.

## Who it's for

Free-feeding households that want a large reserve with minimal daily effort.

## What the evidence supports

The manufacturer documents the gravity mechanism, BPA-free reservoir and capacity range. Our 2026-11-27 recall sweep found no matching records.

## Honest limitations

There is no portion control — this is a free-feeder, not a measured feeder. Dry food only. Dogs prone to tipping or rapid eating may defeat the purpose. Not suitable for weight-managed dogs on measured meals. No hands-on testing yet.

## Safety notes

Keep on a flat, stable surface; clean regularly and watch for mold in humid climates.

${RECALL}`,
  },
  {
    slug: "ruffwear-front-range-harness",
    verdict: "recommended",
    confidence: "moderate",
    summary:
      "The Front Range is Ruffwear's everyday harness: padded straps, dual clip points, four adjustment points and a grab handle. Recommended for general walking and hiking — with the caveat that fit varies by body type and it is not crash-tested for car travel.",
    benefits: [
      { text: "Padded straps and four adjustment points for a customizable everyday fit", basis: "evidence" },
      { text: "Two clip points (chest + rear) support training and control needs", basis: "evidence" },
      { text: "Reflective trim and a sturdy handle for visibility and control", basis: "evidence" },
    ],
    tradeoffs: [
      { text: "Fit varies significantly by body type — measuring carefully is essential", basis: "evidence" },
      { text: "Not crash-tested for vehicle travel; not a car harness", basis: "evidence" },
    ],
    suited: [
      { text: "Owners wanting one harness for daily walks and moderate hikes", basis: "interpretation" },
      { text: "Dogs that need both front-clip control and a secure rear clip", basis: "interpretation" },
    ],
    considerations: [
      { text: "Measure your dog's girth and neck before ordering — Ruffwear publishes a sizing chart", basis: "evidence" },
      { text: "Check for rub points after the first few wears, especially on narrow-chested breeds", basis: "interpretation" },
    ],
    safety:
      "Use the two-finger fit rule at all straps, check for rubbing, and never leave the harness on an unsupervised dog. Not certified for vehicle restraint.",
    body: `## What it is

A padded all-day harness with dual clip points (chest and rear), four adjustment points, reflective trim and a control handle. Positioned by Ruffwear for everyday walking and hiking.

## Who it's for

Owners who want a single, durable harness for daily walks and moderate outdoor use.

## What the evidence supports

The manufacturer documents the padding, clip points, adjustments, reflective trim and handle. Our 2026-11-27 recall sweep found no matching records.

## Honest limitations

Fit is body-type dependent — measure before buying. It is not crash-tested for car travel. No hands-on testing yet.

## Safety notes

Two-finger fit rule on all straps, check for rub points, remove when unsupervised. Not a vehicle restraint system.

${RECALL}`,
  },
  {
    slug: "petsafe-gentle-leader-headcollar",
    verdict: "recommended_with_caveats",
    confidence: "moderate",
    summary:
      "The Gentle Leader is the best-known headcollar for pulling and leash reactivity — effective when used as designed. Recommended with strong caveats: it requires real acclimation, can be misused as a correction tool, and isn't appropriate for every dog.",
    benefits: [
      { text: "Redirects the head rather than the neck, reducing pulling without choke pressure", basis: "evidence" },
      { text: "Long-standing trainer-recommended design for leash-reactive dogs", basis: "evidence" },
      { text: "Two connection points give control options for different situations", basis: "evidence" },
    ],
    tradeoffs: [
      { text: "Requires days-to-weeks of desensitization — sudden use can distress the dog", basis: "evidence" },
      { text: "Can be misused as a punishment tool, worsening reactivity", basis: "evidence" },
      { text: "Not appropriate for dogs with neck, spinal or breathing issues without veterinary guidance", basis: "evidence" },
    ],
    suited: [
      { text: "Leash-pullers and reactive dogs whose owners will commit to proper fitting and acclimation", basis: "interpretation" },
      { text: "Owners working with a trainer on loose-leash walking", basis: "interpretation" },
    ],
    considerations: [
      { text: "Follow the fitting guide precisely — an ill-fitted headcollar is ineffective or harmful", basis: "evidence" },
      { text: "Never attach a leash to the collar while the headcollar is on; use the designated ring", basis: "evidence" },
      { text: "Pair with positive reinforcement — the headcollar manages pulling, it does not train by itself", basis: "interpretation" },
    ],
    safety:
      "Fit so two fingers slide under each strap. Supervise all first uses. Never use as a correction device. Consult a veterinarian before use on dogs with neck, spinal or respiratory conditions.",
    body: `## What it is

A headcollar that applies gentle pressure to the back of the head and muzzle when the dog pulls, redirecting their attention back toward the handler. Includes a nose loop and neck strap.

## Who it's for

Leash-pullers and reactive dogs — when the owner commits to proper fitting, acclimation and force-free handling.

## What the evidence supports

The manufacturer documents the head-control design and fitting system; the trainer-recommended reputation is well established in the training community. Our 2026-11-27 recall sweep found no matching records.

## Honest limitations

This is a management tool, not a training shortcut. It demands an acclimation period of days to weeks and can worsen problems if used as a correction device. Dogs with neck, spinal or breathing conditions need veterinary guidance first. No hands-on testing yet.

## Safety notes

Two-finger fit on all straps, supervised first uses, leash only on the designated ring, never as punishment.

${RECALL}`,
  },
  {
    slug: "petsafe-clik-r-clicker",
    verdict: "recommended",
    confidence: "moderate",
    summary:
      "The Clik-R is a straightforward box clicker for marker-based training — consistent sound, durable build, wrist strap. Recommended as an affordable entry point; technique matters more than the brand.",
    benefits: [
      { text: "Consistent, reliable single-action click mechanism", basis: "evidence" },
      { text: "Durable construction with wrist strap for active training sessions", basis: "evidence" },
      { text: "Beginner-friendly entry into marker-based positive reinforcement", basis: "interpretation" },
    ],
    tradeoffs: [
      { text: "Requires correct timing and pairing with rewards — it is a tool, not a shortcut", basis: "evidence" },
      { text: "Some dogs are startle-sensitive to loud clicks", basis: "evidence" },
    ],
    suited: [
      { text: "Owners starting reward-marker training for the first time", basis: "interpretation" },
      { text: "Multi-dog households wanting one clicker per handler", basis: "interpretation" },
    ],
    considerations: [
      { text: "Learn clicker timing before expecting results — the click marks the behavior, the treat follows it", basis: "interpretation" },
      { text: "If your dog startles, try quieter marker options or a verbal marker instead", basis: "interpretation" },
    ],
    safety:
      "No significant physical safety concerns — it is a training aid only. Standard supervision applies.",
    body: `## What it is

A box-style clicker that produces a consistent marker sound for positive-reinforcement training, with a wrist strap.

## Who it's for

Owners learning marker-based training — one of the cheapest ways to start.

## What the evidence supports

The manufacturer documents the consistent single-action mechanism and durable build. Our 2026-11-27 recall sweep found no matching records. Marker-based training itself is well supported by behavioral science.

## Honest limitations

The clicker only works with correct technique — timing and reward pairing are on the handler. Some dogs are sensitive to the sound. No hands-on testing yet.

## Safety notes

Training aid only; no significant physical hazards.

${RECALL}`,
  },
  {
    slug: "hertzko-self-cleaning-slicker-brush",
    verdict: "recommended_with_caveats",
    confidence: "moderate",
    summary:
      "The self-cleaning slicker brush solves the messiest part of brushing — one button press retracts the pins and pushes collected hair out. Recommended for routine de-shedding on most coats, with a firmness caveat for thin or sensitive skin.",
    benefits: [
      { text: "Retracting bristle head makes cleaning genuinely fast — no pulling hair out by hand", basis: "evidence" },
      { text: "Fine wire pins reach undercoat effectively for routine brushing", basis: "evidence" },
      { text: "Ergonomic grip suited to longer brushing sessions", basis: "evidence" },
    ],
    tradeoffs: [
      { text: "Bristle firmness can be too strong for thin or sensitive coats", basis: "evidence" },
      { text: "It is a slicker brush, not a de-shedding rake — manage expectations accordingly", basis: "evidence" },
    ],
    suited: [
      { text: "Dogs with medium-to-thick coats needing regular brushing", basis: "interpretation" },
      { text: "Owners who find cleaning a traditional slicker brush tedious", basis: "interpretation" },
    ],
    considerations: [
      { text: "Use gentle strokes — pressing pins into skin causes discomfort and irritation", basis: "evidence" },
      { text: "For very fine or sensitive coats, test on a small area first", basis: "interpretation" },
    ],
    safety:
      "Gentle strokes only — never press the pins into the skin. Clean collected hair regularly.",
    body: `## What it is

A slicker brush with a self-cleaning mechanism: press a button and the bristle head retracts, pushing collected hair out for easy removal. Fine wire pins, ergonomic grip.

## Who it's for

Owners of medium-to-thick coated dogs who brush regularly and want faster cleanup.

## What the evidence supports

The manufacturer documents the self-cleaning mechanism and fine wire pins. Our 2026-11-27 recall sweep found no matching records.

## Honest limitations

The bristles are firm — thin or sensitive coats may find them too strong. It is not a de-shedding rake. No hands-on testing yet.

## Safety notes

Gentle strokes only; avoid pressing pins into skin.

${RECALL}`,
  },
  {
    slug: "four-paws-nail-clippers",
    verdict: "recommended_with_caveats",
    confidence: "moderate",
    summary:
      "These scissor-style trimmers have an angled blade and safety stop that genuinely reduce over-cutting — a solid at-home option for dogs with light or visible nails. Recommended with technique caveats, especially for black nails.",
    benefits: [
      { text: "Angled blade design improves visibility and cutting angle", basis: "evidence" },
      { text: "Safety stop helps prevent cutting too deep in a single snip", basis: "evidence" },
      { text: "Scissor action gives better control than guillotine styles for many users", basis: "interpretation" },
    ],
    tradeoffs: [
      { text: "Requires steady technique — nail trimming is skill-dependent", basis: "evidence" },
      { text: "Black nails make the quick invisible; extra care or a grinder is safer", basis: "evidence" },
      { text: "May be too small for giant breeds' thick nails", basis: "evidence" },
    ],
    suited: [
      { text: "Owners comfortable trimming nails at home on dogs with light/visible nails", basis: "interpretation" },
      { text: "Puppies and small-to-medium dogs on regular trim schedules", basis: "interpretation" },
    ],
    considerations: [
      { text: "Keep styptic powder on hand for accidents — it happens to everyone", basis: "interpretation" },
      { text: "Trim small amounts frequently rather than large amounts rarely", basis: "interpretation" },
      { text: "If your dog has black nails and you're unsure, a nail grinder or groomer is the safer choice", basis: "interpretation" },
    ],
    safety:
      "Keep styptic powder handy. Trim small amounts frequently. When in doubt — especially with black nails — use a grinder or professional groomer.",
    body: `## What it is

Scissor-style nail trimmers with angled blades and a safety stop designed to reduce over-cutting. Sized for dogs (not cats).

## Who it's for

Owners doing at-home nail trims on dogs with manageable nail size and visible quills.

## What the evidence supports

The manufacturer documents the angled blade, safety stop and scissor action. Our 2026-11-27 recall sweep found no matching records.

## Honest limitations

Nail trimming is technique-dependent — a sharp tool doesn't remove the skill requirement. Black nails hide the quick; giant breeds may need a larger trimmer. No hands-on testing yet.

## Safety notes

Styptic powder on hand, small frequent trims, professional help when unsure.

${RECALL}`,
  },
];

const { data: products } = await sb
  .from("products")
  .select("id,slug,name")
  .in("slug", ASSESSMENTS.map((a) => a.slug));
const bySlug = Object.fromEntries(products.map((p) => [p.slug, p]));
const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();

let created = 0,
  skipped = 0;
for (const a of ASSESSMENTS) {
  const p = bySlug[a.slug];
  if (!p) {
    console.log(`SKIP ${a.slug}: product not found`);
    continue;
  }
  const slug = `assessment-${a.slug}`;
  const { data: existing } = await sb
    .from("content_items")
    .select("id")
    .eq("kind", "product_assessment")
    .eq("slug", slug)
    .maybeSingle();
  if (existing) {
    console.log(`SKIP ${slug}: exists`);
    skipped++;
    continue;
  }

  // evidence + source for citations
  const { data: ev } = await sb
    .from("evidence_items")
    .select("id,source_id")
    .eq("product_id", p.id)
    .limit(1);
  const evidenceId = ev?.[0]?.id ?? null;
  const sourceId = ev?.[0]?.source_id ?? null;
  const { data: src } = sourceId
    ? await sb.from("research_sources").select("name,url").eq("id", sourceId).single()
    : { data: null };

  const { data: item, error: iErr } = await sb
    .from("content_items")
    .insert({
      kind: "product_assessment",
      slug,
      title: `${p.name} — Milo's Assessment`,
      excerpt: a.summary,
      workflow_status: "draft",
      pet_type_id: dog.id,
      ai_assisted: true,
      ai_notes:
        "Draft assessment generated from manufacturer evidence + 2026-11-27 recall sweep. " +
        "Pending human editorial review; no hands-on testing claims.",
    })
    .select("id")
    .single();
  if (iErr) throw new Error(`content_items ${slug}: ${iErr.message}`);

  const { data: ver, error: vErr } = await sb
    .from("content_versions")
    .insert({
      content_item_id: item.id,
      version_number: 1,
      title: `${p.name} — Milo's Assessment`,
      excerpt: a.summary,
      body_markdown: a.body,
      status: "draft",
    })
    .select("id")
    .single();
  if (vErr) throw new Error(`content_versions ${slug}: ${vErr.message}`);

  await sb.from("content_products").insert({
    content_version_id: ver.id,
    product_id: p.id,
    role: "subject",
  });

  const citations = [
    evidenceId && { evidence_id: evidenceId, citation_label: "Manufacturer product information + editorial evidence record" },
    sourceId && { source_id: sourceId, citation_label: src?.name ?? "Manufacturer source" },
  ].filter(Boolean);
  for (const c of citations) {
    const { error: cErr } = await sb.from("content_citations").insert({
      content_version_id: ver.id,
      ...c,
    });
    if (cErr) throw new Error(`content_citations ${slug}: ${cErr.message}`);
  }

  const { error: pErr } = await sb.from("product_assessment_profiles").insert({
    content_version_id: ver.id,
    verdict: a.verdict,
    assessment_summary: a.summary,
    key_benefits: a.benefits,
    trade_offs: a.tradeoffs,
    best_suited_for: a.suited,
    important_considerations: a.considerations,
    safety_notes: a.safety,
    evidence_confidence: a.confidence,
  });
  if (pErr) throw new Error(`profiles ${slug}: ${pErr.message}`);

  console.log(`CREATED ${slug} (item=${item.id} v=${ver.id}) verdict=${a.verdict}`);
  created++;
}
console.log(`done: ${created} created, ${skipped} skipped`);
