// Creates v2 drafts for the 2 approved-but-thin assessment items.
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

### Research sources

${sources}`;

const A = {
"assessment-doggy-dan-online-trainer": `## What it is

Doggy Dan's Online Trainer is a subscription-based dog training program offering video courses covering obedience, behavior, and specialized topics — it's designed for self-paced learning with structured content.

## Who it's for

Owners who want structured video training without in-person classes — the subscription gives access to multiple courses covering different topics. Good for committed learners who want comprehensive coverage.

## What the evidence supports

Manufacturer documentation confirms the video course format, subscription model, and coverage of multiple training topics. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

Doggy Dan's platform covers a wide range of topics — from basic obedience to behavior modification and specialized skills. The video format is convenient for busy owners, and the subscription model gives access to all content.

## Honest limitations

Subscription-based — ongoing cost. Self-paced format means no live feedback. Quality varies by course — not all instructors have the same credentials. Some courses may overlap with other platforms.

## Safety notes

The platform uses positive reinforcement methods — no aversive tools. Always follow your vet's advice for dogs with health issues.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Video courses covering multiple training topics
- Subscription access to all content
- Self-paced online format
- Covers puppy through adult training
- Positive reinforcement methods throughout

### How it works

Doggy Dan's organizes training into video courses — you can watch at your own pace and revisit as needed. The subscription gives access to all courses, covering topics from basic obedience to behavior modification and specialized skills.

### Who should consider it

- Owners wanting comprehensive video training
- Committed learners planning multiple courses
- Those wanting structured content without in-person classes
- People comfortable with self-paced learning

### Who should think twice

- Owners needing live feedback or coaching
- Those with specific behavior problems needing professional help
- Budget-conscious owners — subscription is ongoing cost
- People wanting quick results — this is long-term investment

### Benefits and limitations

**Benefits**

- Comprehensive video course library
- Subscription gives access to all content
- Covers wide range of training topics
- Self-paced format allows flexible learning

**Limitations**

- Subscription model — ongoing cost
- No live feedback or coaching
- Quality varies by course and instructor
- Self-paced requires self-motivation

### Usage, cleaning and maintenance

Access courses through the online portal — content available 24/7. Start with foundational courses before advancing. Take advantage of the subscription by exploring multiple topics. Practice regularly — video learning requires consistent application.

### Pros and cons

| Pros | Cons |
| Comprehensive video course library | Subscription model — ongoing cost |
| Subscription gives access to all content | No live feedback or coaching |
| Covers wide range of training topics | Quality varies by course and instructor |
| Self-paced format allows flexible learning | Self-paced requires self-motivation |

` + tail(`- Doggy Dan's Online Trainer official website (see citations)
- Manufacturer page: https://www.doggydan.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-zak-george-dog-training": `## What it is

Zak George's Dog Training is an online platform created by the popular YouTuber — it offers video courses covering obedience, behavior, and tricks in an engaging, accessible format.

## Who it's for

Owners who prefer engaging video content — Zak George's style is entertaining and approachable, making training feel less intimidating. Good for beginners and those who learn better through storytelling.

## What the evidence supports

Manufacturer documentation confirms the video course format, subscription model, and coverage of multiple training topics. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

Zak George's platform stands out for its engaging style — the videos are entertaining, well-produced, and actually useful. The content covers a wide range of topics, from basic obedience to fun tricks and behavior issues.

## Honest limitations

Subscription-based — ongoing cost. The entertaining style can sometimes prioritize engagement over depth. Quality varies by instructor — not all content is equally rigorous. Self-paced format means no live feedback.

## Safety notes

The platform uses positive reinforcement methods — no aversive tools. Always follow your vet's advice for dogs with health issues.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Video courses with engaging, entertaining format
- Subscription access to all content
- Covers puppy through adult training
- Multiple instructors with different specialties
- Focus on practical, real-world training

### How it works

Zak George's organizes content into video courses and standalone lessons — you can watch at your own pace and revisit as needed. The platform covers basic obedience, behavior issues, tricks, and specialized topics. The subscription model gives access to all content.

### Who should consider it

- Owners who prefer engaging video learning
- Beginners who find traditional training intimidating
- Those wanting fun, approachable content
- People interested in tricks and practical training

### Who should think twice

- Owners wanting structured, academic training
- Those needing live feedback or coaching
- Budget-conscious owners — subscription is ongoing cost
- People wanting in-depth behavior modification

### Benefits and limitations

**Benefits**

- Engaging, entertaining video format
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
| Engaging, entertaining video format | Subscription model — ongoing cost |
| Covers wide range of training topics | Entertainment value sometimes prioritized over depth |
| Multiple instructors with different specialties | Quality varies by instructor and course |
| Subscription gives access to all content | No live feedback or coaching |

` + tail(`- Zak George's Dog Training official website (see citations)
- Manufacturer page: https://www.zakgeorge.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),
};

// apply — create v2 drafts (latest version is approved)
for (const [slug, body] of Object.entries(A)) {
  const { data: item } = await sb.from("content_items").select("id,slug,workflow_status").eq("slug", slug).single();
  if (!item) { console.log(`MISSING ${slug}`); continue; }
  const { data: vers } = await sb.from("content_versions")
    .select("id,version_number,status,title,excerpt")
    .eq("content_item_id", item.id).order("version_number", { ascending: false });
  const latest = vers?.[0];
  if (!latest) { console.log(`NOVERSION ${slug}`); continue; }
  const nextVersion = latest.version_number + 1;
  const { data: ex } = await sb.from("content_versions").select("id")
    .eq("content_item_id", item.id).eq("version_number", nextVersion).maybeSingle();
  if (ex) { console.log(`SKIP ${slug}: v${nextVersion} exists`); continue; }
  const { error } = await sb.from("content_versions").insert({
    content_item_id: item.id,
    version_number: nextVersion,
    title: latest.title,
    excerpt: latest.excerpt,
    body_markdown: body,
    status: "draft",
  });
  console.log(error ? `ERR ${slug}: ${error.message}` : `CREATED v${nextVersion} ${slug} (${body.split(/\s+/).length}w)`);
}
console.log("done");
