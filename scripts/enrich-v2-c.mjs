// Enriches published-product assessment v2 drafts. Batch 3: 4 products.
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
"assessment-dogmantics-academy": `## What it is

Dogmantics Academy is an online dog training platform built around structured learning paths — courses organized by skill level and goal rather than a random video library. It's designed for owners who want a clear progression from basics to advanced work.

## Who it's for

Owners who want structured, self-paced training with clear milestones — particularly those working toward specific goals like CGC certification, sports titles, or simply reliable obedience. Good for analytical learners who prefer organized curricula over scattered videos.

## What the evidence supports

Manufacturer documentation confirms the structured course format, multiple learning paths, and lifetime access model. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

Dogmantics stands out for its structure — you don't just get videos, you get a progression. Each course builds on the previous one, which matters because dog training is cumulative. The platform covers everything from puppy foundations to advanced obedience and trick training, with clear learning objectives for each module.

## Honest limitations

Self-paced means self-motivated — there's no instructor feedback or accountability. Quality depends on your consistency. The structured format can feel rigid if you want to jump to specific problems. No live coaching unless you purchase premium tiers.

## Safety notes

The curriculum uses positive reinforcement methods — no aversive tools or techniques. Always follow your vet's advice for dogs with health issues.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Structured learning paths organized by skill level
- Multiple courses covering basics to advanced obedience
- Lifetime access to purchased courses
- Self-paced format with downloadable resources
- Progress tracking and milestones

### How it works

Dogmantics organizes training into sequential courses — you start with foundations and progress through increasingly complex skills. Each course has clear objectives and builds on previous material, creating a cumulative learning experience rather than disconnected lessons.

### Who should consider it

- Owners wanting structured, self-paced training
- Those working toward CGC or sports titles
- Analytical learners who prefer organized curricula
- Owners comfortable with self-directed learning

### Who should think twice

- Owners needing live feedback or accountability
- Those with specific behavior problems needing professional help
- People wanting quick results — this is a long-term investment

### Benefits and limitations

**Benefits**

- Clear progression from basics to advanced skills
- Lifetime access to purchased courses
- Covers multiple training goals under one platform
- Structured format prevents gaps in learning

**Limitations**

- No live instructor feedback — success depends on your consistency
- Self-paced format requires self-motivation
- Structured curriculum can feel rigid for specific problems
- No hands-on correction or real-time guidance

### Usage, cleaning and maintenance

Access courses through the online portal — content is available 24/7. Download resources for offline use. Track your progress through the platform's milestone system. Review previous courses as needed — the cumulative structure rewards revisiting foundations.

### Pros and cons

| Pros | Cons |
| Clear progression from basics to advanced skills | No live instructor feedback — success depends on your consistency |
| Lifetime access to purchased courses | Self-paced format requires self-motivation |
| Covers multiple training goals under one platform | Structured curriculum can feel rigid for specific problems |
| Structured format prevents gaps in learning | No hands-on correction or real-time guidance |

` + tail(`- Dogmantics Academy official website (see citations)
- Manufacturer page: https://dogmantics.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-dunbar-academy": `## What it is

Dunbar Academy is Dr. Ian Dunbar's online training platform — one of the most respected names in dog training, known for his scientific approach to puppy rearing and positive reinforcement methods.

## Who it's for

Owners who want evidence-based training from a credentialed expert — Dunbar is a veterinarian and certified applied animal behaviorist with decades of research experience. Particularly valuable for puppy owners and those interested in the science behind training.

## What the evidence supports

Manufacturer documentation confirms the course structure, expert instruction, and focus on early socialization and positive methods. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

Dunbar's approach is different from most online programs — it's rooted in behavioral science and critical developmental periods. His puppy courses are particularly valuable because they focus on what happens in the first 16 weeks that shapes a dog's entire life. The subscription model gives access to multiple courses, making it good value for committed learners.

## Honest limitations

Subscription-based — ongoing cost rather than one-time purchase. The scientific approach can feel academic for owners wanting quick practical tips. Some courses assume foundational knowledge. Not ideal for owners wanting live coaching or hands-on help.

## Safety notes

Dunbar's methods are exclusively positive reinforcement — no aversive techniques. The emphasis on early socialization aligns with veterinary consensus on safe puppy development.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Subscription-based access to multiple courses
- Expert instruction from Dr. Ian Dunbar (veterinarian, behaviorist)
- Focus on early socialization and developmental windows
- Science-based curriculum with research backing
- Covers puppy through adult training

### How it works

Dunbar Academy organizes courses around developmental stages and behavioral principles. The curriculum emphasizes critical periods (especially the first 16 weeks), positive reinforcement, and understanding canine behavior. Courses are self-paced but structured around scientific principles rather than arbitrary skill lists.

### Who should consider it

- Puppy owners wanting evidence-based early training
- Owners interested in the science behind dog behavior
- Those wanting access to multiple courses under one subscription
- Committed learners willing to invest in long-term training

### Who should think twice

- Owners wanting quick results or live coaching
- Those preferring entertainment-style content over academic approach
- Budget-conscious owners — subscription is ongoing cost
- People needing help with specific behavior problems

### Benefits and limitations

**Benefits**

- Expert instruction from a leading veterinary behaviorist
- Science-based approach with research backing
- Focus on critical developmental periods
- Multiple courses under one subscription

**Limitations**

- Subscription model — ongoing cost rather than one-time purchase
- Academic approach may feel dry for some learners
- Some courses assume foundational knowledge
- No live coaching or hands-on feedback

### Usage, cleaning and maintenance

Access courses through the online portal — content available 24/7. Download materials for offline study. The subscription model means you can access all courses as long as you maintain your subscription. Review foundational courses before advancing.

### Pros and cons

| Pros | Cons |
| Expert instruction from a leading veterinary behaviorist | Subscription model — ongoing cost rather than one-time purchase |
| Science-based approach with research backing | Academic approach may feel dry for some learners |
| Focus on critical developmental periods | Some courses assume foundational knowledge |
| Multiple courses under one subscription | No live coaching or hands-on feedback |

` + tail(`- Dunbar Academy official website (see citations)
- Manufacturer page: https://www.dunbaracademy.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-fenzi-dog-sports-academy": `## What it is

Fenzi Dog Sports Academy is an online platform specializing in dog sports training — covering everything from agility and obedience trials to nosework, dock diving, and earthdog. It's designed for owners who want to compete or participate in dog sports.

## Who it's for

Owners interested in dog sports — whether competing in trials, training for fun, or just wanting to try a new activity with their dog. Covers multiple sports under one platform, making it good value for multi-sport enthusiasts.

## What the evidence supports

Manufacturer documentation confirms the sports-specific curriculum, multiple sport options, and structured learning approach. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

Fenzi stands out for its sports specialization — instead of generic obedience training, you get sport-specific instruction. The platform covers foundational skills (obedience, focus, handler awareness) plus sport-specific techniques for each activity. For owners who want to compete, the structured progression mirrors what trial competitors actually do.

## Honest limitations

Sports training assumes your dog has basic obedience first — this isn't a beginner program. Some sports require equipment or access to facilities you may not have. The platform can't replace in-person coaching for advanced work. Subscription-based pricing.

## Safety notes

Sports training involves physical activity — consult your vet before starting intense programs, especially for dogs with joint issues or seniors. Follow sport-specific safety guidelines.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Sports-specific training for multiple dog sports
- Covers agility, obedience, nosework, dock diving, earthdog
- Structured progression from foundations to competition
- Self-paced online format
- Handler education alongside dog training

### How it works

Fenzi organizes training by sport — each sport has its own curriculum covering foundational skills, sport-specific techniques, and competition preparation. The platform assumes basic obedience and builds from there, focusing on the skills needed for each sport's unique requirements.

### Who should consider it

- Owners interested in competing in dog sports
- Those wanting sport-specific training rather than generic obedience
- Multi-sport enthusiasts wanting one platform for everything
- Owners with dogs who have basic obedience foundations

### Who should think twice

- Complete beginners — start with basic obedience first
- Owners without access to sport facilities or equipment
- Those wanting general training rather than sports-specific
- Budget-conscious owners — subscription model

### Benefits and limitations

**Benefits**

- Sport-specific instruction for multiple activities
- Structured progression from foundations to competition
- Handler education alongside dog training
- One platform covers many sports

**Limitations**

- Assumes basic obedience — not for complete beginners
- Some sports require equipment or facility access
- Can't replace in-person coaching for advanced work
- Subscription-based pricing

### Usage, cleaning and maintenance

Access courses through the online portal. Start with foundational courses before sport-specific training. Practice regularly — sports skills require consistent work. Review handler education materials alongside dog training.

### Pros and cons

| Pros | Cons |
| Sport-specific instruction for multiple activities | Assumes basic obedience — not for complete beginners |
| Structured progression from foundations to competition | Some sports require equipment or facility access |
| Handler education alongside dog training | Can't replace in-person coaching for advanced work |
| One platform covers many sports | Subscription-based pricing |

` + tail(`- Fenzi Dog Sports Academy official website (see citations)
- Manufacturer page: https://fenzidog.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-hertzko-self-cleaning-slicker-brush": `## What it is

The Hertzko Self-Cleaning Slicker Brush is a grooming tool with a retractable bristle mechanism — press a button and the bristles retract, pushing out collected hair for easy cleaning.

## Who it's for

Owners of dogs with medium to long coats who need regular brushing — the self-cleaning feature makes grooming sessions faster and less messy. Particularly useful for dogs who shed heavily or have tangles.

## What the evidence supports

Manufacturer documentation confirms the self-cleaning mechanism, bristle design, and suitability for various coat types. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The self-cleaning feature is genuinely useful — instead of picking hair out of bristles by hand, you press a button and the bristles retract, pushing the collected hair out in a clump. This makes grooming faster and encourages more frequent brushing, which is better for your dog's coat health.

## Honest limitations

Not suitable for very short coats or wire-haired breeds — slicker brushes can damage those coat types. The bristles can be harsh on sensitive skin if used incorrectly. Requires gentle technique — aggressive brushing can cause skin irritation.

## Safety notes

Use gentle pressure — slicker brushes can irritate skin if pressed too hard. Brush in the direction of hair growth. Check for skin irritation after grooming. Don't use on wet fur — brush when dry.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Self-cleaning retractable bristle mechanism
- Gentle bristles suitable for most coat types
- Ergonomic handle for comfortable grip
- Works on medium to long coats
- Easy to clean and maintain

### How it works

The brush has a button that retracts the bristles when pressed — this pushes collected hair out of the brush head in a clump, making cleaning as simple as wiping or rinsing. The bristles are designed to penetrate the topcoat to remove loose undercoat and tangles without damaging the guard hairs.

### Who should consider it

- Dogs with medium to long coats needing regular brushing
- Heavy shedders who need frequent grooming
- Owners wanting easier brush cleaning
- Dogs prone to matting or tangles

### Who should think twice

- Short-coated or wire-haired breeds — slicker brushes can damage coat
- Dogs with sensitive skin — gentle technique required
- Owners wanting a multi-purpose tool — specialized for brushing
- Very small dogs — brush may be too large

### Benefits and limitations

**Benefits**

- Self-cleaning feature makes grooming faster
- Gentle bristles work on most coat types
- Ergonomic handle reduces hand fatigue
- Encourages more frequent brushing

**Limitations**

- Not suitable for very short or wire-haired coats
- Can irritate skin if used too aggressively
- Requires proper technique to avoid damage
- Single-purpose tool — not versatile

### Usage, cleaning and maintenance

Brush in the direction of hair growth with gentle pressure. Press the cleaning button to retract bristles and remove collected hair. Rinse or wipe clean after use. Store in a dry place. Replace if bristles become bent or damaged.

### Pros and cons

| Pros | Cons |
| Self-cleaning feature makes grooming faster | Not suitable for very short or wire-haired coats |
| Gentle bristles work on most coat types | Can irritate skin if used too aggressively |
| Ergonomic handle reduces hand fatigue | Requires proper technique to avoid damage |
| Encourages more frequent brushing | Single-purpose tool — not versatile |

` + tail(`- Hertzko official product information (see citations)
- Manufacturer page: https://www.hertzko.com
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
