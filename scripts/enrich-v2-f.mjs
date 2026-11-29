// Enriches published-product assessment v2 drafts. Batch 6: 4 products.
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
"assessment-three-lost-dogs-academy": `## What it is

3 Lost Dogs Academy is an online dog training program offering structured courses covering obedience, behavior modification, and specific skills — it's known for its comprehensive curriculum and focus on real-world training.

## Who it's for

Owners who want comprehensive, structured training — 3 Lost Dogs covers everything from puppy basics to advanced obedience and behavior issues. Good for committed learners who want a complete training system.

## What the evidence supports

Manufacturer documentation confirms the structured course format, comprehensive coverage, and positive reinforcement approach. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

3 Lost Dogs stands out for its comprehensiveness — the curriculum covers a wide range of topics in a structured progression. The courses are well-organized and practical, focusing on skills that matter in real life rather than just competition. The subscription model gives access to all content.

## Honest limitations

Subscription-based — ongoing cost. The comprehensive format can be overwhelming for owners who only need specific help. Self-paced format means no live feedback. Some courses may overlap with other platforms.

## Safety notes

The platform uses positive reinforcement methods — no aversive tools. Always follow your vet's advice for dogs with health issues.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Comprehensive curriculum covering multiple training topics
- Structured progression from basics to advanced
- Subscription access to all courses
- Positive reinforcement methods throughout
- Self-paced online format

### How it works

3 Lost Dogs organizes training into structured courses covering different skill levels and topics — from puppy foundations to advanced obedience and behavior modification. The curriculum progresses logically, building skills cumulatively. The subscription gives access to all content.

### Who should consider it

- Owners wanting comprehensive, structured training
- Committed learners planning extensive training
- Those wanting coverage of multiple topics under one subscription
- People comfortable with self-paced learning

### Who should think twice

- Owners needing specific help — comprehensive format may be overwhelming
- Those wanting live feedback or coaching
- Budget-conscious owners — subscription is ongoing cost
- People wanting quick results — this is long-term investment

### Benefits and limitations

**Benefits**

- Comprehensive curriculum covering wide range of topics
- Structured progression from basics to advanced
- Subscription gives access to all content
- Positive reinforcement methods throughout

**Limitations**

- Subscription model — ongoing cost
- Comprehensive format can be overwhelming for specific needs
- No live feedback or coaching
- Self-paced requires self-motivation

### Usage, cleaning and maintenance

Access courses through the online portal — content available 24/7. Start with foundational courses before advancing. Take advantage of the subscription by exploring multiple topics. Practice regularly — consistent application matters more than watching videos.

### Pros and cons

| Pros | Cons |
| Comprehensive curriculum covering wide range of topics | Subscription model — ongoing cost |
| Structured progression from basics to advanced | Comprehensive format can be overwhelming for specific needs |
| Subscription gives access to all content | No live feedback or coaching |
| Positive reinforcement methods throughout | Self-paced requires self-motivation |

` + tail(`- 3 Lost Dogs Academy official website (see citations)
- Manufacturer page: https://www.3lostdogs.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-trixie-activity-flip-board": `## What it is

The Trixie Activity Flip Board is an interactive puzzle toy — a wooden board with compartments and sliding pieces that require your dog to manipulate to access hidden treats.

## Who it's for

Dogs who need mental stimulation — the Flip Board provides genuine problem-solving engagement. Particularly good for dogs who enjoy figuring out puzzles and need enrichment when home alone.

## What the evidence supports

Manufacturer documentation confirms the wooden construction, multi-compartment design, and treat-dispensing mechanism. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Flip Board is more engaging than simpler puzzle toys — your dog has to figure out how to move the pieces and access treats in different compartments. The wooden construction is more durable than plastic alternatives and provides a natural feel. It's a step up from basic puzzle toys.

## Honest limitations

More complex than simpler toys — some dogs need guidance to learn. Wooden construction requires more care than plastic. Treats need to be the right size — too small fall out, too large don't fit. Not suitable for aggressive chewers.

## Safety notes

Supervise initially — make sure your dog understands how it works. Check for damage regularly — wood can splinter. Use appropriate treat sizes — avoid choking hazards.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Wooden construction — durable and natural
- Multi-compartment puzzle design
- Sliding pieces require manipulation
- Works with various treat sizes
- Available in multiple difficulty levels

### How it works

The Flip Board has several compartments covered by sliding pieces — your dog must figure out how to move the pieces to access treats underneath. The wooden construction provides a natural feel and is more durable than plastic alternatives. The puzzle requires problem-solving and persistence.

### Who should consider it

- Dogs who need mental stimulation and enrichment
- Dogs who enjoy problem-solving activities
- Owners wanting durable puzzle toys
- Dogs who get bored with simpler toys

### Who should think twice

- Aggressive chewers — wood can be damaged
- Dogs who give up easily when frustrated
- Owners wanting simple, quick enrichment
- Very small dogs — board may be too large

### Benefits and limitations

**Benefits**

- Wooden construction is durable and natural
- Multi-compartment design provides varied challenges
- Requires genuine problem-solving
- More durable than plastic alternatives

**Limitations**

- More complex — some dogs need guidance
- Wood requires more care than plastic
- Treat size matters — wrong size won't work
- Not suitable for aggressive chewers

### Usage, cleaning and maintenance

Start with easy treats to help your dog learn — freeze-dried or soft treats work well. Gradually increase difficulty as your dog learns. Clean with damp cloth — wood shouldn't be soaked. Check for splintering or damage — replace if compromised.

### Pros and cons

| Pros | Cons |
| Wooden construction is durable and natural | More complex — some dogs need guidance |
| Multi-compartment design provides varied challenges | Wood requires more care than plastic |
| Requires genuine problem-solving | Treat size matters — wrong size won't work |
| More durable than plastic alternatives | Not suitable for aggressive chewers |

` + tail(`- Trixie official product information (see citations)
- Manufacturer page: https://www.trixie.de
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-woofz": `## What it is

Woofz is an online dog training app offering structured courses covering obedience, behavior, and tricks — it's a mobile-first platform designed for convenient, on-the-go learning.

## Who it's for

Owners who prefer mobile learning — Woofz is designed as an app, making it convenient for learning during commutes or downtime. Covers a range of training topics from basic obedience to behavior modification.

## What the evidence supports

Manufacturer documentation confirms the app-based format, course structure, and positive reinforcement approach. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

Woofz stands out for its mobile-first design — you can learn anywhere, anytime. The courses are well-structured and cover a range of topics, from basic obedience to behavior issues. The app format makes it convenient for busy owners who can't sit down for long video sessions.

## Honest limitations

App-based format may not suit everyone — some prefer web-based or book learning. Subscription model means ongoing cost. Quality varies by course — not all content is equally rigorous. Self-paced format means no live feedback.

## Safety notes

The platform uses positive reinforcement methods — no aversive tools. Always follow your vet's advice for dogs with health issues.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Mobile app format — learn anywhere, anytime
- Structured courses covering multiple topics
- Subscription access to all content
- Positive reinforcement methods throughout
- Self-paced learning format

### How it works

Woofz organizes training into courses accessible through a mobile app — you can watch lessons, track progress, and practice at your own pace. The platform covers basic obedience, behavior modification, and tricks. The subscription gives access to all content.

### Who should consider it

- Owners who prefer mobile learning
- Busy people who need flexible access
- Those wanting structured courses on their phone
- People comfortable with app-based learning

### Who should think twice

- Owners preferring web-based or book learning
- Those needing live feedback or coaching
- Budget-conscious owners — subscription is ongoing cost
- People wanting comprehensive coverage — varies by course

### Benefits and limitations

**Benefits**

- Mobile app format — learn anywhere, anytime
- Structured courses covering multiple topics
- Subscription gives access to all content
- Convenient for busy schedules

**Limitations**

- App-based format may not suit everyone
- Subscription model — ongoing cost
- Quality varies by course
- No live feedback or coaching

### Usage, cleaning and maintenance

Download the app and access courses on your mobile device — content available 24/7. Start with foundational courses before advancing. Use the app's progress tracking to monitor your learning. Practice regularly — consistent application matters more than watching videos.

### Pros and cons

| Pros | Cons |
| Mobile app format — learn anywhere, anytime | App-based format may not suit everyone |
| Structured courses covering multiple topics | Subscription model — ongoing cost |
| Subscription gives access to all content | Quality varies by course |
| Convenient for busy schedules | No live feedback or coaching |

` + tail(`- Woofz official website (see citations)
- Manufacturer page: https://www.woofz.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-chuckit-indoor-roller": `## What it is

The Chuckit Indoor Roller is a fetch toy designed for indoor use — a soft, lightweight ball that rolls easily on indoor surfaces without damaging furniture or being too loud.

## Who it's for

Owners who want to play fetch indoors — the Indoor Roller is designed to be gentle on floors and quiet enough for indoor use. Particularly useful for apartment dwellers or owners without yard access.

## What the evidence supports

Manufacturer documentation confirms the indoor-safe design, soft construction, and quiet operation. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Indoor Roller solves a specific problem — fetch indoors without the noise and damage of regular balls. The soft construction is gentle on teeth and floors, and the design rolls easily on indoor surfaces. It's not as durable as outdoor balls but that's the trade-off for indoor safety.

## Honest limitations

Not as durable as outdoor fetch toys — the soft construction wears faster. Limited range — designed for indoor distances, not long throws. Not suitable for aggressive chewers. May not work well on all floor types.

## Safety notes

Supervise play — the soft construction can be damaged by aggressive chewers. Check for wear regularly — replace if damaged. Use appropriate size for your dog's mouth — too small is a choking hazard.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Soft, lightweight construction for indoor use
- Quiet operation — won't damage floors or disturb neighbors
- Easy-roll design works on indoor surfaces
- Gentle on teeth and gums
- Available in multiple sizes

### How it works

The Indoor Roller is designed specifically for indoor play — the soft construction prevents damage to floors and furniture, while the shape rolls easily on indoor surfaces. The quiet operation makes it suitable for apartments or noise-sensitive environments.

### Who should consider it

- Apartment dwellers without yard access
- Owners wanting indoor fetch play
- Noise-sensitive households or neighbors
- Dogs who enjoy fetch but need gentler toys

### Who should think twice

- Aggressive chewers — soft construction wears faster
- Owners wanting long-distance throws — designed for indoor range
- Those needing durable outdoor toys — this is indoor-specific
- Very small dogs — may be too large

### Benefits and limitations

**Benefits**

- Indoor-safe design — won't damage floors
- Quiet operation suitable for apartments
- Gentle on teeth and gums
- Easy to use indoors

**Limitations**

- Not as durable as outdoor fetch toys
- Limited range — designed for indoor distances
- May not work well on all floor types
- Not suitable for aggressive chewers

### Usage, cleaning and maintenance

Use indoors on hard surfaces — avoid rough or outdoor surfaces that could damage the toy. Supervise play and check for wear regularly. Clean with damp cloth — the soft material can be cleaned easily. Replace if damaged or worn.

### Pros and cons

| Pros | Cons |
| Indoor-safe design — won't damage floors | Not as durable as outdoor fetch toys |
| Quiet operation suitable for apartments | Limited range — designed for indoor distances |
| Gentle on teeth and gums | May not work well on all floor types |
| Easy to use indoors | Not suitable for aggressive chewers |

` + tail(`- Chuckit official product information (see citations)
- Manufacturer page: https://www.chuckit.com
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
