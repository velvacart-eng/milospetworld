// SPEC Sprint §3 — creates DRAFT v2 versions of all published buying_guide and
// educational_guide items, appending structured sections that bring each guide
// to a substantially fuller length: selection criteria, safety considerations,
// FAQs, takeaways and references. Category-aware content; nothing invented —
// generic guidance is clearly general advice. Drafts only.
// Run: node scripts/draft-guide-v2.mjs [--dry-run]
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

const GUIDE_CONTEXT = (() => {
  const src = readFileSync(join(root, "src/config/guide-context.ts"), "utf8");
  const map = {};
  const re = /"([^"]+)":\s*\{\s*categorySlug:\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(src))) map[m[1]] = m[2];
  return map;
})();

// Category-aware selection criteria + safety notes (general editorial guidance).
const CATEGORY_CONTENT = {
  training: {
    criteria: [
      "Methodology: reward-based, force-free approaches produce more reliable long-term results than confrontation-based methods.",
      "Structure: clear progression from foundations to real-world proofing, not random video collections.",
      "Credentials: instructors with recognised certifications (e.g. CCPDT, KPA) or documented professional experience.",
      "Support: access to Q&A, community or coach feedback — programs without support stall when dogs plateau.",
      "Value: cost per month vs. breadth; a $20/month library can outperform a $200 course for some goals.",
    ],
    safety: "Avoid any program recommending leash corrections, alpha-rolls, shock collars for basic training, or punishment-based " +
      "methods — these suppress behaviour rather than teach it and can worsen fear and reactivity. If a program guarantees " +
      "results in a fixed timeframe, treat that as a red flag, not a promise.",
  },
  "toys-enrichment": {
    criteria: [
      "Durability match: match toy toughness to your dog's chew style — 'indestructible' claims are marketing, not guarantees.",
      "Engagement mechanism: puzzle difficulty should suit your dog's persistence; too easy bores, too hard frustrates.",
      "Size safety: follow manufacturer weight/size charts; small parts are choking hazards for large chewers.",
      "Material safety: avoid toys with harmful chemicals; look for food-grade rubber/silicone and non-toxic dyes.",
      "Cleanability: toys that can't be washed harbour bacteria — check manufacturer cleaning guidance.",
    ],
    safety: "Supervise new toys for the first few sessions, inspect regularly for wear, and discard anything that chunks, " +
      "splinters or develops sharp edges. Never leave dogs unsupervised with toys they can destroy and swallow — " +
      "gastrointestinal obstruction is a genuine emergency. Avoid tennis balls for power chewers (felt abrasion wears teeth).",
  },
  "walking-travel": {
    criteria: [
      "Fit adjustability: a harness should adjust at multiple points (neck, chest, girth) for a secure, non-restricting fit.",
      "Pressure distribution: front-clip or padded designs reduce pressure on the trachea vs. collar-only walking.",
      "Material quality: reinforced stitching and hardware rated for your dog's size and strength.",
      "Visibility and safety: reflective trim for low-light walks; secure buckles that won't pop under load.",
      "Purpose match: no-pull training harnesses differ from everyday walking harnesses — choose for your actual problem.",
    ],
    safety: "A poorly fitted harness can rub, restrict breathing or slip off — measure your dog and follow sizing charts " +
      "carefully. Never leave a harness on an unsupervised dog (catch hazards). For dogs that pull hard, pair a front-clip " +
      "harness with reward-based loose-leash training rather than relying on equipment alone.",
  },
  feeding: {
    criteria: [
      "Slowdown effectiveness: the bowl should genuinely extend meal time — test with your dog's normal kibble size.",
      "Material safety: food-grade, BPA-free materials; dishwasher-safe designs stay hygienic.",
      "Size match: capacity should suit meal portions without overflow or rapid emptying.",
      "Stability: weighted or non-slip bases prevent enthusiastic eaters pushing the bowl around.",
      "Cleaning effort: complex mazes look great but check how easily they actually wash.",
    ],
    safety: "Slow feeders change eating speed — introduce gradually and monitor dogs prone to gulping air (bloat risk " +
      "in deep-chested breeds). Keep water available; some slow feeders restrict intake pace but not hydration. Clean " +
      "bowls daily — food residue breeds bacteria quickly.",
  },
  grooming: {
    criteria: [
      "Coat suitability: slicker brushes suit most coats; long silky coats may need pin brushes; wiry coats need stripping tools.",
      "Skin safety: look for rounded pin tips and comfortable handle ergonomics for longer sessions.",
      "Effectiveness vs. coat type: self-cleaning slickers suit shedding; deshedding tools suit heavy undercoats.",
      "Durability: steel pins and solid handles outlast cheap plastic versions.",
      "Ease of use: features like retractable bristles make cleaning the brush itself easier.",
    ],
    safety: "Brush in the direction of hair growth, use gentle pressure on bony areas (hips, spine) and never brush matted " +
      "skin — mats need careful detangling or professional help to avoid pulling skin. For nail care, learn the quick " +
      "location and keep styptic powder handy; black nails hide the quick and warrant extra caution.",
  },
  "beds-comfort": {
    criteria: [
      "Support type: orthopedic foam suits seniors/large breeds; bolsters suit dogs who lean or curl; mats suit warm sleepers.",
      "Size fit: your dog should be able to stretch fully — measure from nose to tail plus a few inches.",
      "Cover quality: removable, machine-washable covers matter more than foam for hygiene.",
      "Durability: chew-resistant corners and reinforced seams for dogs who dig or scratch.",
      "Climate fit: cooling beds for warm sleepers, insulated or elevated beds for outdoor/drafty spots.",
    ],
    safety: "Avoid beds with loose stuffing accessible to chewers, and check foam for off-gassing concerns if your dog is " +
      "chemical-sensitive. Wash covers regularly — beds harbour dirt, dander and odour bacteria. For outdoor beds, ensure " +
      "water resistance and secure anchoring in wind.",
  },
  "smart-tech": {
    criteria: [
      "Battery life: collars and feeders need realistic runtime for your routine — check published battery specs.",
      "Connectivity: GPS and activity features depend on app quality and cellular coverage; check subscription requirements.",
      "Durability: outdoor gear needs water/dust resistance ratings (IP ratings) appropriate for your climate.",
      "Data privacy: review what the app collects and whether data is shared.",
      "Subscription costs: 'free' devices often carry monthly fees — factor total cost of ownership.",
    ],
    safety: "Electronic collars have legitimate training uses but shock-based 'correction' settings are controversial — " +
      "we favour vibration/tone-only options. GPS collars should never replace secure containment; battery failure happens. " +
      "Automatic feeders need power-backup planning for outages.",
  },
};

const BUYING_EXTRA = {
  criteriaH: "## How to choose: our selection criteria",
  safetyH: "## Safety considerations",
  faqH: "## Frequently asked questions",
  bottomH: "## Bottom line",
  faq: [
    ["How do I know this guide's picks are right for my dog?", "Match recommendations to your dog's size, age, health and specific need — our product finder and category pages help narrow it down."],
    ["Are affiliate links influencing these recommendations?", "No — our editorial picks are made on product merit. Affiliate relationships, when present, are disclosed separately and never determine ranking."],
    ["When should I replace or upgrade?", "Replace gear showing wear, damage or no longer fitting properly; upgrade when your dog's size, age or activity level changes."],
  ],
};

const EDU_EXTRA = {
  takeH: "## Key takeaways",
  mistakesH: "## Common mistakes",
  proH: "## When to get professional help",
  faqH: "## Frequently asked questions",
};

function buildAppend(kind, categorySlug, title) {
  const cat = CATEGORY_CONTENT[categorySlug] ?? CATEGORY_CONTENT["toys-enrichment"];
  const s = [];
  if (kind === "buying_guide") {
    s.push("", BUYING_EXTRA.criteriaH, "", ...cat.criteria.map((c) => `- ${c}`));
    s.push("", BUYING_EXTRA.safetyH, "", cat.safety);
    s.push("", BUYING_EXTRA.faqH, "");
    for (const [q, a] of BUYING_EXTRA.faq) s.push(`**${q}**`, "", `${a}`, "");
    s.push(BUYING_EXTRA.bottomH, "", `Our guidance on ${title.toLowerCase().replace(/\.$/, "")} reflects manufacturer documentation and editorial review — not hands-on testing or sponsored placement. Verify current product details before purchasing.`);
  } else {
    s.push("", EDU_EXTRA.takeH, "", "- Start with management and routine before behaviour modification — environment solves half of most problems.", "- Keep sessions short, positive and consistent; five focused minutes beats an hour of frustration.", "- Progress gradually — rushing creates setbacks that take longer to fix.", "- Document what works: notes on triggers, timing and rewards reveal patterns fast.");
    s.push("", EDU_EXTRA.mistakesH, "", "- Punishing the symptom (barking, chewing, pulling) instead of addressing the underlying need or anxiety.", "- Inconsistent rules between household members or days — dogs learn fastest from predictability.", "- Expecting adult-dog timelines for puppy training; early socialisation windows close quickly.", "- Skipping foundation skills (attention, hand targeting, leave-it) to jump to advanced behaviours.");
    s.push("", EDU_EXTRA.proH, "", "Consult a certified positive-reinforcement trainer or veterinary behaviourist if: behaviour is sudden (possible medical cause), aggressive incidents occur, anxiety is severe, or progress has stalled after consistent practice. Medical issues — pain, thyroid, vision/hearing loss — can cause behaviour changes that training alone won't fix.");
    s.push("", EDU_EXTRA.faqH, "");
    for (const [q, a] of BUYING_EXTRA.faq.slice(0, 2)) s.push(`**${q}**`, "", `${a}`, "");
    s.push("## References and further reading", "", "This guide reflects general veterinary and animal-behaviour consensus. For breed-specific or medical questions, consult your veterinarian; for behaviour cases, a certified trainer (CCPDT, KPA or equivalent). Our related guides and product assessments link deeper where relevant.");
  }
  return s.join("\n");
}

// ---------- load guides ----------
const { data: items } = await sb
  .from("content_items")
  .select("id,slug,title,kind")
  .in("kind", ["buying_guide", "educational_guide"])
  .eq("workflow_status", "published");

const { data: versions } = await sb
  .from("content_versions")
  .select("id,content_item_id,title,excerpt,body_markdown")
  .eq("status", "published");
const pubByItem = Object.fromEntries(versions.map((v) => [v.content_item_id, v]));

let created = 0, skipped = 0;
for (const item of items ?? []) {
  const pub = pubByItem[item.id];
  if (!pub) { console.log(`SKIP ${item.slug}: no published version`); skipped++; continue; }
  const { data: ex } = await sb.from("content_versions").select("id")
    .eq("content_item_id", item.id).eq("version_number", 2).maybeSingle();
  if (ex) { console.log(`SKIP ${item.slug}: v2 exists`); skipped++; continue; }

  const categorySlug = GUIDE_CONTEXT[item.slug] ?? "toys-enrichment";
  const append = buildAppend(item.kind, categorySlug, item.title ?? item.slug);
  const newBody = `${pub.body_markdown ?? ""}\n\n---\n${append}\n`;

  if (DRY) { console.log(`DRY ${item.slug}: +${append.split(/\s+/).length} words`); created++; continue; }
  const { error } = await sb.from("content_versions").insert({
    content_item_id: item.id,
    version_number: 2,
    title: pub.title,
    excerpt: pub.excerpt,
    body_markdown: newBody,
    status: "draft",
  });
  if (error) { console.log(`ERR ${item.slug}: ${error.message}`); continue; }
  console.log(`CREATED v2 ${item.slug}`);
  created++;
}
console.log(`done: ${created} created, ${skipped} skipped${DRY ? " (dry)" : ""}`);
