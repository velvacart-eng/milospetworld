// Enriches published-product assessment v2 drafts. Batch 5: 4 products.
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
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const tail = (sources) => `### Alternatives worth comparing

Related products and guides:
- See the [product comparisons](/compare) and category pages for head-to-head options in the same space.

### Frequently asked questions

**Is this right for my dog?**

Match it to your dog's size, age, and the specific need — the suitability notes above reflect documented claims and our evidence record, not hands-on testing.

**Where can I buy it?**

Through major pet retailers and the manufacturer. We only link out when a verified offer exists.

**Has it been recalled?**

Our evidence record includes a recall sweep (CPSC + Health Canada where checked, November 2026) — see the recall note above. Re-verify before purchase.

### Research sources

${sources}`;

const A = {
"assessment-nina-ottosson-dog-brick": `## What it is

The Nina Ottosson Dog Brick is an interactive puzzle toy — a multi-compartment treat dispenser that requires your dog to slide pieces and manipulate compartments to access hidden treats.

## Who it's for

Dogs who need mental stimulation — the Dog Brick provides genuine problem-solving engagement that goes beyond simple treat dispensing. Particularly good for smart dogs who get bored easily or dogs who need enrichment when home alone.

## What the evidence supports

Manufacturer documentation confirms the multi-compartment design, durable plastic construction, and treat-dispensing mechanism. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Dog Brick is more complex than simpler puzzle toys — your dog has to figure out which pieces to move and in what order to access treats. This makes it genuinely engaging for smart dogs but potentially frustrating for less motivated ones. It's a step up from basic puzzle toys like the KONG Wobbler.

## Honest limitations

More complex than simpler toys — some dogs give up or need guidance to learn. Plastic construction isn't chew-proof. Treats need to be the right size — too small and they fall out, too large and they don't fit. Cleaning is more involved than simple toys.

## Safety notes

Supervise initially — make sure your dog understands how it works. Check for chew damage regularly — plastic pieces can break. Use appropriate treat sizes — avoid anything that could be a choking hazard.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Multi-compartment puzzle design
- Sliding pieces that require manipulation
- Durable plastic construction
- Works with various treat sizes
- Available in multiple difficulty levels

### How it works

The Dog Brick has several compartments covered by sliding pieces — your dog must figure out how to move the pieces to access the treats underneath. The puzzle requires problem-solving and persistence, providing genuine mental stimulation rather than simple food dispensing.

### Who should consider it

- Smart dogs who need mental stimulation
- Dogs who enjoy problem-solving activities
- Owners wanting enrichment for home-alone time
- Dogs who get bored with simpler toys

### Who should think twice

- Less motivated dogs who may give up easily
- Aggressive chewers — plastic less durable than rubber
- Owners wanting simple, quick enrichment — this requires engagement
- Dogs who need physical exercise more than mental

### Benefits and limitations

**Benefits**

- Genuine problem-solving engagement
- Multiple compartments provide varied challenges
- Durable enough for regular use
- Multiple difficulty levels available

**Limitations**

- More complex — some dogs need guidance
- Plastic construction less durable than rubber
- Treat size matters — wrong size won't work
- More involved cleaning than simple toys

### Usage, cleaning and maintenance

Start with easy treats to help your dog learn the mechanism — freeze-dried or soft treats work well. Gradually increase difficulty as your dog learns. Clean with warm soapy water after use. Check for damage — replace if pieces break or become loose.

### Pros and cons

| Pros | Cons |
| Genuine problem-solving engagement | More complex — some dogs need guidance |
| Multiple compartments provide varied challenges | Plastic construction less durable than rubber |
| Durable enough for regular use | Treat size matters — wrong size won't work |
| Multiple difficulty levels available | More involved cleaning than simple toys

` + tail(`- Nina Ottosson official product information (see citations)
- Manufacturer page: https://www.nina-ottosson.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-pupford-academy": `## What it is

Pupford Academy is an online dog training platform founded by YouTuber/Zak George — it's one of the most popular online training programs, known for its engaging video format and focus on practical, real-world training.

## Who it's for

Owners who prefer video-based learning over reading or structured courses — Pupford's content is engaging, well-produced, and covers everything from puppy basics to advanced tricks and behavior issues.

## What the evidence supports

Manufacturer documentation confirms the video course format, subscription model, and coverage of multiple training topics. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

Pupford stands out for its production quality and engaging style — the videos are well-made, entertaining, and actually useful. The platform covers a wide range of topics, from basic obedience to fun tricks and behavior modification. The subscription gives access to all content, making it good value for committed learners.

## Honest limitations

Subscription-based — ongoing cost. The engaging style can sometimes prioritize entertainment over depth. Quality varies by instructor — not all content is equally rigorous. Self-paced format means no live feedback.

## Safety notes

The platform uses positive reinforcement methods — no aversive tools. Always follow your vet's advice for dogs with health issues.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Video-based courses with high production quality
- Subscription access to all content
- Covers puppy through adult training
- Multiple instructors with different specialties
- Engaging, entertaining format

### How it works

Pupford organizes content into video courses and standalone lessons — you can watch at your own pace and revisit as needed. The platform covers basic obedience, behavior issues, tricks, and specialized topics. The subscription model gives access to all content.

### Who should consider it

- Owners who prefer video learning over reading
- Those wanting engaging, well-produced content
- People interested in tricks and fun training
- Owners wanting broad coverage of training topics

### Who should think twice

- Owners wanting structured, academic training
- Those needing live feedback or coaching
- Budget-conscious owners — subscription is ongoing cost
- People wanting in-depth behavior modification

### Benefits and limitations

**Benefits**

- High production quality and engaging format
- Covers wide range of training topics
- Multiple instructors with different specialties
- Subscription gives access to all content

**Limitations**

- Subscription model — ongoing cost
- Entertainment value sometimes prioritized over depth
- Quality varies by instructor and course
- No live feedback or coaching

### Usage, cleaning and maintenance

Access content through the online portal — videos available 24/7. Start with foundational courses before advancing. Take advantage of the subscription by exploring multiple topics. Practice regularly — video learning requires consistent application.

### Pros and cons

| Pros | Cons |
| High production quality and engaging format | Subscription model — ongoing cost |
| Covers wide range of training topics | Entertainment value sometimes prioritized over depth |
| Multiple instructors with different specialties | Quality varies by instructor and course |
| Subscription gives access to all content | No live feedback or coaching |

` + tail(`- Pupford Academy official website (see citations)
- Manufacturer page: https://www.pupford.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-spiritdog-training": `## What it is

SpiritDog Training is an online platform offering individual courses rather than a subscription — you purchase specific courses for specific skills, making it more affordable for targeted learning.

## Who it's for

Owners who want to learn specific skills without paying for a full subscription — the à la carte model lets you buy only what you need. Good for targeted learning like reactivity, trick training, or specific behavior issues.

## What the evidence supports

Manufacturer documentation confirms the individual course model, positive reinforcement approach, and coverage of specific training topics. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

SpiritDog's à la carte model is genuinely different from subscription platforms — you buy individual courses for specific skills. This makes it more affordable if you only need one or two topics, and you own the courses permanently rather than renting access. The courses are well-structured and focused.

## Honest limitations

Individual course pricing can add up if you need multiple topics — subscriptions may be better value for comprehensive learning. Quality varies by course — some are more comprehensive than others. No live coaching or feedback.

## Safety notes

The platform uses positive reinforcement methods — no aversive tools. Always follow your vet's advice for dogs with health issues.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Individual course purchases — no subscription required
- Own courses permanently after purchase
- Covers specific skills and topics
- Positive reinforcement methods throughout
- Self-paced online format

### How it works

SpiritDog sells individual courses for specific skills — you browse the course catalog, purchase what you need, and own it permanently. Each course covers a specific topic like reactivity, trick training, or behavior modification. No subscription means no recurring costs.

### Who should consider it

- Owners wanting specific skills without full subscription
- Those who prefer owning content over renting access
- Budget-conscious owners needing only one or two topics
- People who want targeted learning rather than comprehensive coverage

### Who should think twice

- Owners needing multiple courses — subscriptions may be better value
- Those wanting comprehensive training coverage
- People needing live feedback or coaching
- Budget-conscious owners planning extensive learning

### Benefits and limitations

**Benefits**

- À la carte pricing — pay only for what you need
- Own courses permanently — no subscription required
- Focused courses for specific skills
- More affordable for targeted learning

**Limitations**

- Individual pricing adds up for multiple courses
- Quality varies by course
- No live coaching or feedback
- Less comprehensive than subscription platforms

### Usage, cleaning and maintenance

Purchase individual courses through the online store — content available 24/7. Download materials for offline use. Own courses permanently — no subscription required. Review courses as needed — the self-paced format allows revisiting.

### Pros and cons

| Pros | Cons |
| À la carte pricing — pay only for what you need | Individual pricing adds up for multiple courses |
| Own courses permanently — no subscription required | Quality varies by course |
| Focused courses for specific skills | No live coaching or feedback |
| More affordable for targeted learning | Less comprehensive than subscription platforms |

` + tail(`- SpiritDog Training official website (see citations)
- Manufacturer page: https://www.spiritdogtraining.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-west-paw-toppl": `## What it is

The West Paw Zogoflex Toppl is an interactive treat-dispensing toy — a durable rubber toy with multiple compartments and openings that release treats as your dog manipulates it.

## Who it's for

Dogs who need mental stimulation — the Toppl provides genuine puzzle engagement while being durable enough for aggressive chewers. Particularly good for dogs who need enrichment when home alone.

## What the evidence supports

Manufacturer documentation confirms the Zogoflex rubber construction, treat-dispensing mechanism, and durability guarantee. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Toppl combines durability with mental engagement — it's tough enough for power chewers but complex enough to provide genuine puzzle-solving. The multiple openings and compartments mean your dog has to figure out how to get treats out, providing mental stimulation that simpler toys don't offer.

## Honest limitations

More complex than simpler toys — some dogs need guidance to learn. Premium price for a single toy. Treats need to be the right size — too small fall out, too large don't fit. The rubber construction is durable but not indestructible.

## Safety notes

Supervise initially — make sure your dog understands how it works. Check for chew damage regularly — even durable rubber can break. Use appropriate treat sizes — avoid choking hazards.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Zogoflex rubber construction — durable and non-toxic
- Multiple treat-dispensing compartments
- Works with various treat sizes
- Guaranteed against pet damage
- Available in multiple sizes and colors

### How it works

The Toppl has multiple openings and internal compartments — treats are placed inside and your dog must manipulate the toy to get them out. The irregular shape and multiple access points require problem-solving, providing mental stimulation alongside physical engagement.

### Who should consider it

- Dogs who need mental stimulation and enrichment
- Power chewers who need durable toys
- Owners wanting puzzle engagement with durability
- Dogs who enjoy figuring out how things work

### Who should think twice

- Dogs who give up easily when frustrated
- Owners wanting simple, quick enrichment
- Those on a tight budget — premium price
- Dogs who need physical exercise more than mental

### Benefits and limitations

**Benefits**

- Combines durability with mental engagement
- Zogoflex guaranteed against pet damage
- Multiple compartments provide varied challenges
- Works with various treat sizes

**Limitations**

- More complex — some dogs need guidance
- Premium price for a single toy
- Treat size matters — wrong size won't work
- Not indestructible — even durable rubber can break

### Usage, cleaning and maintenance

Fill with treats — use a variety of sizes to keep interest. Supervise initially to ensure your dog understands the mechanism. Clean with warm soapy water after use. Inspect for damage — West Paw guarantees against pet damage, so contact them for replacement if needed.

### Pros and cons

| Pros | Cons |
| Combines durability with mental engagement | More complex — some dogs need guidance |
| Zogoflex guaranteed against pet damage | Premium price for a single toy |
| Multiple compartments provide varied challenges | Treat size matters — wrong size won't work |
| Works with various treat sizes | Not indestructible — even durable rubber can break |

` + tail(`- West Paw official product information (see citations)
- Manufacturer page: https://www.westpaw.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),
};

// apply
for (const [slug, body] of Object.entries(A)) {
  const { data: item } = await sb.from("content_items").select("id,slug").eq("slug", slug).single();
  if (!item) { console.log(`MISSING ${slug}`); continue; }
  const { data: vers } = await sb.from("content_versions").select("id,version_number,status")
    .eq("content_item_id", item.id).order("version_number", { ascending: false });
  const latest = vers?.[0];
  if (!latest) { console.log(`NOVERSION ${slug}`); continue; }
  if (latest.status !== "draft") { console.log(`SKIP ${slug}: latest is ${latest.status}`); continue; }
  const { error } = await sb.from("content_versions").update({ body_markdown: body }).eq("id", latest.id);
  console.log(error ? `ERR ${slug}: ${error.message}` : `UPDATED ${slug} (${body.split(/\s+/).length}w)`);
}
console.log("done");
