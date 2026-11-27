// Drafts digital dog-training products + assessment content items for the
// ClickBank-first catalogue phase. Verified against official sales pages on
// 2026-11-27. Everything stays draft/invisible: offers are is_affiliate_eligible=false
// with NULL affiliate_url (no fake/dummy public links), products are lifecycle=draft.
// Idempotent via deterministic slugs. Run: node scripts/draft-digital-products.mjs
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

// ensure clickbank network exists (owner's account is ready)
let { data: cbNet } = await sb.from("affiliate_networks").select("id").eq("key", "clickbank").maybeSingle();
if (!cbNet) {
  const { data, error } = await sb.from("affiliate_networks").insert({
    key: "clickbank", name: "ClickBank", network_type: "clickbank",
    website_url: "https://www.clickbank.com/", status: "discovered",
    notes: "Owner ClickBank account ready; awaiting vendor approvals.",
  }).select("id").single();
  if (error) throw new Error(`network clickbank: ${error.message}`);
  cbNet = data;
}
const { data: directNet } = await sb.from("affiliate_networks").select("id").eq("key", "direct").single();

async function sourceFor(name, url, publisher) {
  const { data: ex } = await sb.from("research_sources").select("id").eq("url", url).maybeSingle();
  if (ex) return ex.id;
  const { data, error } = await sb.from("research_sources").insert({
    name, url, publisher, source_type: "manufacturer",
    reliability_class: "primary",
    usage_permission: "facts/pricing for editorial review; no image reuse",
    notes: `Registered for digital-catalogue research ${RETRIEVED}.`,
  }).select("id").single();
  if (error) throw new Error(`research_sources: ${error.message}`);
  return data.id;
}

// [slug, productName, brandSlug, brandName, officialUrl, network('clickbank'|'direct'),
//  merchantSlug, desc, evidenceNotes, features, assessment{verdict,summary,benefits[],tradeoffs[],suited,considerations,safety,confidence,body}]
const PROGRAMS = [
  {
    slug: "brain-training-for-dogs", name: "Brain Training for Dogs", brand: "brain-training-for-dogs",
    brandName: "Brain Training for Dogs", url: "https://braintraining4dogs.com", network: "clickbank",
    desc: "Self-paced online dog training course by certified trainer Adrienne Farricelli (CPDT-KA): obedience foundations plus brain games for problem behaviors. Sold as a one-time purchase through ClickBank.",
    notes: "CLAIMS (official page, 2026-11-27): CPDT-KA author, 7 modules/21+ games, 2 ebooks, 21 video tutorials, lifetime access, 60-day money-back via ClickBank. PRICE: $67 one-time (shown against $127). LIMITATIONS: marketing-heavy funnel; no instructor feedback; not a substitute for in-person help with aggression/reactivity. SAFETY: reward-based methods per publisher. RECALL: n/a digital. AFFILIATE: ClickBank listing — owner account ready; hoplink pending approval.",
    feats: { format: "self-paced online course", price_usd: "67", guarantee_days: "60", instructor_feedback: false, subscription_required: false },
    a: {
      verdict: "recommended_with_caveats",
      summary: "A well-organized, reward-based online course that teaches owners to engage a dog's mind, not just its body. Best for everyday obedience and boredom-related problems; not for aggression or reactivity.",
      benefits: [
        { text: "Structured curriculum: 7 modules from 'preschool' to advanced games, with written lessons and short demo videos.", basis: "manufacturer" },
        { text: "Reward-based methods throughout — no shock or prong collar content.", basis: "manufacturer" },
        { text: "60-day money-back guarantee processed by ClickBank, the retailer of record.", basis: "manufacturer" },
      ],
      tradeoffs: [
        { text: "Sales page uses aggressive discount framing ($127 → $67); the crossed-out price is marketing, not a verified market price.", basis: "interpretation" },
        { text: "Self-directed with no instructor feedback — owners of reactive or aggressive dogs should use an in-person professional instead.", basis: "interpretation" },
        { text: "Lifetime 'access' depends on the member site remaining operational.", basis: "interpretation" },
      ],
      suited: "Puppies and adult dogs with everyday issues — pulling, jumping, barking, chewing, boredom — where the owner wants a structured at-home program.",
      considerations: ["Verify the checkout total on ClickBank before purchase; bonus offers rotate.", "Not a replacement for veterinary behavior help with aggression, separation anxiety, or bite risk."],
      safety: "Methods are reward-based per the publisher. Dogs with aggression, reactivity, or bite history need professional in-person evaluation first.",
      confidence: "moderate",
      body: `## What it is

Brain Training for Dogs is a self-paced online course created by Adrienne Farricelli, a certified trainer (CPDT-KA). It combines obedience exercises with "brain games" designed to mentally stimulate dogs and reduce boredom-driven problem behaviors.

## What the evidence supports

The official sales page (checked ${RETRIEVED}) lists 7 modules with 21+ games, two ebooks, 21 short video tutorials, lifetime member-area access, and a 60-day money-back guarantee handled by ClickBank. The stated price is $67 one-time, displayed against a crossed-out $127.

## Honest limitations

This is a marketing-heavy funnel — expect upsell pages for "bundles" and fast-action discounts. There is no instructor feedback loop, so progress depends entirely on the owner. It is not designed for aggression, reactivity, or severe separation anxiety; those cases need in-person professional help.

## Safety notes

The publisher describes reward-based methods only. As with any training program, dogs with bite history, reactivity, or medical conditions should be evaluated by a veterinarian or certified behavior professional before starting.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
    },
  },
  {
    slug: "k9-training-institute", name: "K9 Training Institute — Total Transformation Masterclass", brand: "k9-training-institute",
    brandName: "K9 Training Institute", url: "https://k9ti.org", network: "direct",
    desc: "Online dog training program centered on the Total Transformation Masterclass — a 10-week video course with weekly Q&A calls, plus housebreaking and prevention bonus classes.",
    notes: "CLAIMS (official pages, 2026-11-27): 10-week masterclass, weekly live Q&A, bonus classes, 90-day money-back guarantee. PRICE: $297 basic / $387 premium / $687 deluxe (one-time or monthly options). LIMITATIONS: high-ticket funnel with long sales page; 'extremely high-converting' affiliate marketing is a red flag for hype; methods detail limited publicly. SAFETY: claims positive methods; verify before recommending to reactive dogs. RECALL: n/a digital. AFFILIATE: in-house program 35–50% referral fee per k9ti.org/affiliate-program.",
    feats: { format: "online course + live Q&A", price_usd: "297-687", guarantee_days: "90", live_coaching: true, subscription_required: false },
    a: {
      verdict: "recommended_with_caveats",
      summary: "A high-touch online program with live weekly Q&A — closer to a course with coaching than a video library. Worth it for owners who want accountability; expensive compared with alternatives.",
      benefits: [
        { text: "Live weekly Q&A calls with coaching — a real feedback loop most online courses lack.", basis: "manufacturer" },
        { text: "90-day money-back guarantee on enrollment.", basis: "manufacturer" },
        { text: "Structured 10-week curriculum plus housebreaking/separation-anxiety/nipping bonus classes.", basis: "manufacturer" },
      ],
      tradeoffs: [
        { text: "Premium pricing ($297–$687) is far above comparable programs; the sales page uses heavy urgency and stacked 'value' framing.", basis: "interpretation" },
        { text: "The program's own affiliate pitch emphasizes conversion over pedagogy — evaluate the free workshop before buying.", basis: "interpretation" },
        { text: "Long-form video course requires sustained weekly participation; dropping out wastes the investment.", basis: "interpretation" },
      ],
      suited: "Owners who want structured accountability and live Q&A access and are comfortable with a premium price.",
      considerations: ["Start with the free workshop before purchasing.", "Compare against lower-cost alternatives (Brain Training for Dogs, SpiritDog) first."],
      safety: "Publisher claims reward-based methods; no independent verification of curriculum content. Aggressive or reactive dogs still need professional in-person help.",
      confidence: "limited",
      body: `## What it is

K9 Training Institute sells the Total Transformation Masterclass — a 10-week online dog training course with weekly live Q&A calls, plus bonus classes on housebreaking, separation anxiety, and nipping prevention.

## What the evidence supports

Official enrollment pages (checked ${RETRIEVED}) list three tiers: Basic $297, Premium $387, Deluxe $687 (one-time or monthly payment options), with lifetime access to the masterclass and bonus classes, recordings of Q&A calls, and a 90-day money-back guarantee. An in-house affiliate program offers 35–50% referral fees.

## Honest limitations

This is one of the most heavily marketed programs in the niche — the sales funnel is long and the affiliate program openly advertises 'extremely high-converting' positioning, which is a prompt for editorial skepticism. At $297–$687 it costs several times more than comparable online courses. Curriculum details are thin publicly; we could not independently verify the training methods before publication.

## Safety notes

The publisher describes positive, reward-based methods, but the curriculum content is not fully public. Dogs with aggression, reactivity, or bite risk should work with an in-person professional regardless of program choice.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
    },
  },
  {
    slug: "spiritdog-training", name: "SpiritDog Training", brand: "spiritdog-training",
    brandName: "SpiritDog Training", url: "https://spiritdogtraining.com", network: "direct",
    desc: "Online dog school offering focused video courses for specific problems — reactivity, loose-leash walking, puppy raising — plus bundles, all reward-based.",
    notes: "CLAIMS (official site + independent reviews, 2026-11-27): courses $9–$149 single, bundles $197–$997 one-time, lifetime access, 30-day money-back guarantee, 148k+ students claimed, video submission for instructor feedback. LIMITATIONS: à la carte pricing fragments the curriculum; marketing claims unverifiable. SAFETY: explicitly force-free per publisher and reviews — no shock/prong content. RECALL: n/a digital. AFFILIATE: no public affiliate program found — pending.",
    feats: { format: "à la carte video courses", price_usd: "9-997", guarantee_days: "30", instructor_feedback: true, subscription_required: false },
    a: {
      verdict: "recommended",
      summary: "A force-free online school with focused courses per problem and real instructor video feedback — the most editorially comfortable of the digital programs reviewed.",
      benefits: [
        { text: "Explicitly force-free curriculum — no shock or prong collar content anywhere.", basis: "manufacturer" },
        { text: "Students can submit training videos and get feedback from certified instructors.", basis: "manufacturer" },
        { text: "Low entry price ($9+) with one-time payment and lifetime access; 30-day money-back guarantee.", basis: "manufacturer" },
      ],
      tradeoffs: [
        { text: "À la carte courses mean the 'full' education requires buying multiple items — bundles cost $197–$997.", basis: "interpretation" },
        { text: "Student-count and outcome claims on the sales pages are unverifiable marketing.", basis: "interpretation" },
        { text: "No public affiliate program located as of 2026-11-27.", basis: "interpretation" },
      ],
      suited: "Owners tackling one specific problem at a time — reactivity, loose-leash walking, puppy basics — who want reward-based instruction with optional expert feedback.",
      considerations: ["Buy the single course for your specific problem first; only bundle if multiple issues exist."],
      safety: "Force-free methods per publisher and independent reviewers. Still not a substitute for in-person help with aggression or bite risk.",
      confidence: "moderate",
      body: `## What it is

SpiritDog Training is an online dog school founded by certified trainer Steffi Trott. Rather than one giant course, it sells focused video programs for specific problems — reactivity, loose-leash walking, puppy raising, recall — plus bundles.

## What the evidence supports

The official site (checked ${RETRIEVED}) lists single courses from $9 to $149 and bundles from $197 to $997, all one-time payments with lifetime access and a 30-day money-back guarantee. The curriculum is explicitly force-free; students can submit videos for instructor feedback. Independent reviewers (2026) corroborate the reward-based approach.

## Honest limitations

The à la carte model means comprehensive coverage requires multiple purchases. Marketing claims (student counts, outcomes) are unverifiable. There is no public affiliate program — this is an editorial recommendation only.

## Safety notes

Force-free methods throughout. As always, dogs with aggression, reactivity, or bite history should start with an in-person professional.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
    },
  },
  {
    slug: "pupford-academy", name: "Pupford Academy+", brand: "pupford",
    brandName: "Pupford", url: "https://pupford.com", network: "direct",
    desc: "Pupford's paid Academy+ membership unlocks 20+ expert-led dog training courses, including Zak George's 30 Day Perfect Pup; free tier covers basics.",
    notes: "CLAIMS (official pages, 2026-11-27): 20+ courses, positive reinforcement, app + web, monthly/yearly/lifetime plans — Academy+ Lifetime listed at $99.99 (was $199.99). Free tier includes 30 Day Perfect Pup with Zak George. LIMITATIONS: subscription/membership framing; 'Pupford Promise' is reach-out support, not a numbered refund window. SAFETY: reward-based per publisher. RECALL: n/a digital. AFFILIATE: creator/affiliate program via Lasso (~15% reported, 14-day cookie — third-party, unverified).",
    feats: { format: "app + web membership", price_usd: "99.99 lifetime", subscription_required: true, free_tier: true, instructor_feedback: false },
    a: {
      verdict: "recommended_with_caveats",
      summary: "A polished app-based academy with genuinely useful free courses — the paid tier makes sense only if you'll use multiple courses; the free tier alone covers the basics.",
      benefits: [
        { text: "Real free tier: 30 Day Perfect Pup (with Zak George) and other starter courses cost nothing.", basis: "manufacturer" },
        { text: "20+ structured courses covering reactivity, barking, crate training, recall, tricks — app and web.", basis: "manufacturer" },
        { text: "Positive-reinforcement curriculum; membership includes early product access and community.", basis: "manufacturer" },
      ],
      tradeoffs: [
        { text: "Academy+ is a membership — lifetime $99.99 currently, but plan pricing changes; the 'Promise' is support access, not a guaranteed refund window.", basis: "interpretation" },
        { text: "Affiliate terms (~15% via Lasso, 14-day cookie) are third-party reported, not confirmed on Pupford's own pages.", basis: "interpretation" },
        { text: "Pre-recorded content only — no live instructor feedback.", basis: "interpretation" },
      ],
      suited: "Owners who like app-based learning and will use several courses; anyone can start free and upgrade only if needed.",
      considerations: ["Start with the free courses — they may be all you need.", "Confirm current plan pricing at checkout before subscribing."],
      safety: "Reward-based methods per publisher. Standard caution applies for aggression/reactivity cases.",
      confidence: "moderate",
      body: `## What it is

Pupford Academy+ is the paid tier of Pupford's training platform — 20+ expert-led courses covering obedience, reactivity, barking, crate training, recall, and tricks, available on iOS, Android, and web. The free tier includes genuinely useful courses, including Zak George's 30 Day Perfect Pup.

## What the evidence supports

Official pages (checked ${RETRIEVED}) list Academy+ Lifetime at $99.99 (marked down from $199.99), with monthly and yearly options, plus a free course catalog. The curriculum is positive-reinforcement based.

## Honest limitations

The membership model means you're paying for access to a library — value depends on how many courses you actually finish. The 'Pupford Promise' offers support contact, not a numbered refund guarantee. Affiliate terms are third-party reported.

## Safety notes

Reward-based methods per the publisher. Aggression, reactivity, and bite-risk cases still warrant professional in-person evaluation.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
    },
  },
  {
    slug: "doggy-dan-online-trainer", name: "The Online Dog Trainer (Doggy Dan)", brand: "doggy-dan",
    brandName: "Doggy Dan", url: "https://theonlinedogtrainer.com", network: "direct",
    desc: "Membership site of dog trainer Daniel 'Doggy Dan' Abdelnoor — 300+ training videos, community forum, and the Dog Calming Code method. Monthly subscription after a low-cost trial.",
    notes: "CLAIMS (official site + reviews, 2026-11-27): 300+ videos, forum access, Dog Calming Code, SPCA promotion reported. PRICE: ~$1 trial then ~$27–37/mo or ~$147–198/yr depending on source/date. LIMITATIONS: 'Amichien Bonding'/pack-leader ('alpha') framing — dominance-adjacent philosophy; upsell-heavy funnel per reviews; trainer certifications not prominently listed. SAFETY: no force tools advertised, but pack-leader ideology is scientifically contested — flag for editorial caution. RECALL: n/a digital. AFFILIATE: no public affiliate program found — pending.",
    feats: { format: "membership video library", price_usd: "27-37/mo", subscription_required: true, free_trial: true, live_coaching: false },
    a: {
      verdict: "hold_pending_method_review",
      summary: "HELD — not for the recommended catalogue. The program uses pack-leader/'alpha' framing that conflicts with our reward-based screen; pending primary-source review of the actual training methods before any recommendation.",
      benefits: [
        { text: "300+ real-session videos covering most behavior problems, plus an active member forum.", basis: "manufacturer" },
        { text: "Low monthly cost after a ~$1 trial — one of the cheapest entry points.", basis: "manufacturer" },
        { text: "60-day money-back guarantee reported; SPCA promotion claimed by the publisher.", basis: "manufacturer" },
      ],
      tradeoffs: [
        { text: "The '5 Golden Rules' pack-leader/'alpha' framing reflects a dominance-based philosophy that modern behavior science does not support — owners should take the technique, not the ideology.", basis: "interpretation" },
        { text: "Reviews report aggressive upselling and difficulty reaching human support.", basis: "interpretation" },
        { text: "Trainer certifications are not prominently documented on the site.", basis: "interpretation" },
      ],
      suited: "Budget-conscious owners who want a large video library for common issues and can critically separate useful techniques from outdated pack-leader ideology.",
      considerations: ["Ignore the 'alpha' framing — modern trainers recommend leadership through reinforcement, not dominance.", "Try the low-cost trial before committing to a subscription."],
      safety: "No force tools advertised, but the pack-leader philosophy is contested. For aggression or reactivity, consult a certified behavior professional (IAABC/CCPDT) instead.",
      confidence: "limited",
      body: `## What it is

The Online Dog Trainer is Daniel Abdelnoor's ("Doggy Dan") membership site — 300+ training videos drawn from real client sessions, an active forum, and the branded "Dog Calming Code" method.

## What the evidence supports

The official site (checked ${RETRIEVED}) advertises the video library, community forum, and a ~$1 trial leading to a monthly subscription (~$27–37/mo or ~$147–198/yr across sources). The publisher claims no force-based tools and reports SPCA promotion.

## Honest limitations — read this part

Doggy Dan's program is built on "pack leader" / "alpha" ideology — the idea that owners must dominate their dogs. This dominance-based framing is not supported by modern behavioral science, and we flag it explicitly. The techniques shown may still be useful for many owners, but we do not endorse the philosophy. Reviews also report heavy upselling and thin certification documentation.

## Safety notes

No shock or prong tools are advertised. For aggression, reactivity, or bite risk, a certified in-person behavior professional is the safer choice regardless of program.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
    },
  },
  {
    slug: "dunbar-academy", name: "Dunbar Academy — Top Dog Academy", brand: "dunbar",
    brandName: "Dunbar Academy", url: "https://www.dunbaracademy.com", network: "direct",
    desc: "Subscription library of dog training courses by veterinary behaviorist Dr. Ian Dunbar — hundreds of hours of video, podcasts, and live Q&A.",
    notes: "CLAIMS (official site, 2026-11-27): Top Dog Academy $20/mo subscription, 30+ courses, 100s of hours video, exclusive Facebook group, live webinars. À la carte courses $30–$500. LIMITATIONS: subscription cost; content skews puppy/adolescent; vet-behaviorist authored. SAFETY: reward-based methods per publisher. RECALL: n/a digital. AFFILIATE: no public affiliate program found — pending.",
    feats: { format: "subscription video library", price_usd: "20/mo", subscription_required: true, live_coaching: true, free_trial: true },
    a: {
      verdict: "recommended_with_caveats",
      summary: "The most academically credible option reviewed — authored by a veterinary behaviorist with decades of published research. Subscription model is the main trade-off.",
      benefits: [
        { text: "Authored by Dr. Ian Dunbar, a veterinary behaviorist with a long published research record — rare credibility in this market.", basis: "manufacturer" },
        { text: "Top Dog Academy at $20/month unlocks 30+ courses — strong value versus à la carte pricing.", basis: "manufacturer" },
        { text: "Free trial available; cancel anytime.", basis: "manufacturer" },
      ],
      tradeoffs: [
        { text: "Ongoing $20/month subscription — cost accumulates; à la carte courses run $30–$500.", basis: "interpretation" },
        { text: "Content emphasizes puppies and adolescents; adult-dog problem cases have thinner coverage.", basis: "interpretation" },
        { text: "No public affiliate program located as of 2026-11-27.", basis: "interpretation" },
      ],
      suited: "Owners who want research-backed training content, especially puppy and adolescent dogs, and don't mind a subscription.",
      considerations: ["Use the free trial before subscribing.", "Cancel if you finish the relevant courses — you keep nothing permanently."],
      safety: "Reward-based methods consistent with Dunbar's published work. Standard professional-help caveat for aggression/reactivity.",
      confidence: "moderate",
      body: `## What it is

Dunbar Academy is the online school of veterinary behaviorist Dr. Ian Dunbar. The Top Dog Academy subscription ($20/month) unlocks 30+ courses covering puppy raising, adolescence, and common behavior problems; individual courses sell à la carte for $30–$500.

## What the evidence supports

Official pages (checked ${RETRIEVED}) confirm the subscription price, course catalog, live webinars with the Dunbars, and an exclusive member community. Dunbar's research credentials are independently documented in the veterinary behavior literature.

## Honest limitations

Subscription pricing means ongoing cost for content you may finish early. Coverage skews toward puppies and adolescents. No public affiliate program exists.

## Safety notes

Methods align with reward-based learning consistent with Dunbar's published work. Aggression and reactivity cases still warrant professional in-person evaluation.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
    },
  },
  {
    slug: "zak-george-dog-training", name: "30 Day Perfect Pup (Zak George / Pupford)", brand: "zak-george",
    brandName: "Zak George", url: "https://zakgeorge.com", network: "direct",
    desc: "Free 30-day dog training course created by Zak George and hosted on the Pupford platform — 30 guided video lessons covering obedience foundations.",
    notes: "CLAIMS (official pages, 2026-11-27): free course, 30 video lessons, no card required, hosted by Pupford (app + web). IMPORTANT: this is a FREE course, not a paid product — listed for completeness of the digital catalogue; not monetizable as a standalone offer. SAFETY: reward-based per publisher. RECALL: n/a digital.",
    feats: { format: "free video course", price_usd: "0", subscription_required: false, free_tier: true },
    a: {
      verdict: "recommended",
      summary: "A genuinely free, well-structured 30-day foundation course — the best free starting point we reviewed. No purchase required.",
      benefits: [
        { text: "Completely free — 30 guided video lessons, no card required.", basis: "manufacturer" },
        { text: "Clear daily structure covering obedience, house-training, leash walking, and impulse control.", basis: "manufacturer" },
        { text: "Created by Zak George (certified trainer, media-visible) and hosted on the Pupford platform.", basis: "manufacturer" },
      ],
      tradeoffs: [
        { text: "Self-directed with no feedback — progress depends on the owner.", basis: "interpretation" },
        { text: "Foundation skills only; doesn't cover serious behavior problems.", basis: "interpretation" },
      ],
      suited: "New owners and anyone wanting a free structured foundation — especially as a precursor to paid programs.",
      considerations: ["This is free — no reason not to start here before paying for anything."],
      safety: "Reward-based methods per publisher. Standard caveat for aggression/reactivity.",
      confidence: "moderate",
      body: `## What it is

30 Day Perfect Pup is a free course created by Zak George and hosted on the Pupford platform — 30 guided video lessons covering the obedience foundations every dog needs.

## What the evidence supports

Official pages (checked ${RETRIEVED}) confirm the course is free, requires only email registration, and works on web and the Pupford app. Lessons cover attention, sit/down/stay, crate and potty training, loose-leash walking, recall, and impulse control.

## Honest limitations

It's a foundation course — not a solution for reactivity, aggression, or complex behavior problems. Self-directed with no instructor feedback.

## Safety notes

Reward-based methods per the publisher. Standard caveat applies for serious behavior issues.

${"RECALL: digital product — no physical goods, recall check not applicable."}`,
    },
  },
];

// ---------- Baxter & Bella deliberately EXCLUDED ----------
// Independent reviews report dominance-based techniques; HELD pending
// primary-source verification of the training methods — not published with
// caveats per owner directive. Zak George's Dog Training is free
// (30 Day Perfect Pup, hosted by Pupford) — not a paid product; covered under
// pupford-academy instead of a separate paid listing.

let productsCreated = 0, itemsCreated = 0, skipped = 0;
for (const p of PROGRAMS) {
  // brand
  let { data: b } = await sb.from("brands").select("id").eq("slug", p.brand).maybeSingle();
  if (!b) {
    const { data, error } = await sb.from("brands").insert({
      slug: p.brand, name: p.brandName, official_url: p.url,
    }).select("id").single();
    if (error) throw new Error(`brand ${p.brand}: ${error.message}`);
    b = data;
  }
  // product
  let { data: prod } = await sb.from("products").select("id").eq("slug", p.slug).maybeSingle();
  if (!prod) {
    const { data, error } = await sb.from("products").insert({
      slug: p.slug, name: p.name, brand_id: b.id, pet_type_id: dog.id,
      product_type: "digital", lifecycle_status: "draft", editorial_status: "draft",
      research_status: "not_started", safety_review_status: "not_started",
      official_url: p.url, short_description: p.desc, summary: p.desc,
      manufacturer_ref: p.name, is_digital_download: true,
    }).select("id").single();
    if (error) throw new Error(`product ${p.slug}: ${error.message}`);
    prod = data;
    await sb.from("product_categories").upsert(
      { product_id: prod.id, category_id: catId.training, is_primary: true },
      { onConflict: "product_id,category_id" });
    productsCreated++;
  }
  // merchant + program + draft offer (NULL affiliate_url — no fake links)
  let { data: m } = await sb.from("merchants").select("id").eq("slug", p.slug).maybeSingle();
  if (!m) {
    const { data, error } = await sb.from("merchants").insert({
      slug: p.slug, name: p.name, website_url: p.url, status: "discovered",
      notes: `Digital training provider; affiliate program: ${p.network}.`,
    }).select("id").single();
    if (error) throw new Error(`merchant ${p.slug}: ${error.message}`);
    m = data;
  }
  const netId = p.network === "clickbank" ? cbNet.id : directNet.id;
  let { data: prog } = await sb.from("affiliate_programs").select("id")
    .eq("merchant_id", m.id).eq("key", `${p.slug}-${p.network}`).maybeSingle();
  if (!prog) {
    const { data, error } = await sb.from("affiliate_programs").insert({
      merchant_id: m.id, key: `${p.slug}-${p.network}`, name: `${p.name} (${p.network})`,
      network_id: netId, status: "draft", partner_status: "discovered",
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
      verification_source: `pending — official price checked ${RETRIEVED}; affiliate link awaiting program approval`,
    });
  }
  // evidence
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
  // features
  for (const [k, v] of Object.entries(p.feats)) {
    const row = { product_id: prod.id, feature_key: k, value_type: typeof v === "boolean" ? "boolean" : typeof v === "number" ? "number" : "text" };
    if (typeof v === "boolean") row.value_boolean = v;
    else if (typeof v === "number") row.value_number = v;
    else row.value_text = String(v);
    await sb.from("product_features").upsert(row, { onConflict: "product_id,feature_key" });
  }
  await sb.from("products").update({ description: p.desc }).eq("id", prod.id);

  // assessment draft (same shape as draft-assessments.mjs)
  const aSlug = `assessment-${p.slug}`;
  const { data: exItem } = await sb.from("content_items").select("id")
    .eq("kind", "product_assessment").eq("slug", aSlug).maybeSingle();
  if (exItem) { skipped++; continue; }
  const { data: item, error: iErr } = await sb.from("content_items").insert({
    kind: "product_assessment", slug: aSlug,
    title: `${p.name} — Milo's Assessment`, excerpt: p.a.summary,
    workflow_status: "draft", pet_type_id: dog.id, ai_assisted: true,
    ai_notes: `Digital training program draft ${RETRIEVED}: official-page facts + pricing verified; no hands-on enrollment; pending human editorial review.`,
  }).select("id").single();
  if (iErr) throw new Error(`content_items ${aSlug}: ${iErr.message}`);
  const { data: ver, error: vErr } = await sb.from("content_versions").insert({
    content_item_id: item.id, version_number: 1,
    title: `${p.name} — Milo's Assessment`, excerpt: p.a.summary,
    body_markdown: p.a.body, status: "draft",
  }).select("id").single();
  if (vErr) throw new Error(`content_versions ${aSlug}: ${vErr.message}`);
  await sb.from("content_products").insert({ content_version_id: ver.id, product_id: prod.id, role: "subject" });
  const { data: ev } = await sb.from("evidence_items").select("id,source_id")
    .eq("product_id", prod.id).limit(1);
  const citations = [
    ev?.[0]?.id && { evidence_id: ev[0].id, citation_label: "Official program page + editorial evidence record" },
    ev?.[0]?.source_id && { source_id: ev[0].source_id, citation_label: `${p.name} official site` },
  ].filter(Boolean);
  for (const c of citations) {
    await sb.from("content_citations").insert({ content_version_id: ver.id, ...c });
  }
  const { error: pErr } = await sb.from("product_assessment_profiles").insert({
    content_version_id: ver.id, verdict: p.a.verdict, assessment_summary: p.a.summary,
    key_benefits: p.a.benefits, trade_offs: p.a.tradeoffs,
    best_suited_for: [p.a.suited], important_considerations: p.a.considerations,
    safety_notes: [p.a.safety],
    evidence_confidence: p.a.confidence,
  });
  if (pErr) throw new Error(`profiles ${aSlug}: ${pErr.message}`);
  itemsCreated++;
  console.log(`DONE ${p.slug} (product=${prod.id} assessment=${aSlug})`);
}
console.log(`done: ${productsCreated} products, ${itemsCreated} assessments, ${skipped} skipped`);
