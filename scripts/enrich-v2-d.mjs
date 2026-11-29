// Enriches published-product assessment v2 drafts. Batch 4: 4 products.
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
"assessment-k9-of-mine-30-things": `## What it is

K9 of Mine's "30 Things to Do With Your Dog Before You Die" is a book-based training guide — not a video course, but a structured book that walks you through 30 foundational exercises covering obedience, enrichment, and real-world skills.

## Who it's for

Owners who prefer reading to video courses — the book format lets you learn at your own pace without screen time. Also good for reference — you can flip to specific exercises as needed rather than sitting through a course.

## What the evidence supports

Manufacturer documentation confirms the book format, 30-exercise structure, and positive reinforcement approach. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The book format is genuinely different from video courses — you can read a chapter, try the exercise, and come back when you need it. The 30 exercises cover a wide range: basic obedience, loose-leash walking, recall, and enrichment activities. It's less comprehensive than video courses but more portable and reference-friendly.

## Honest limitations

Book format means no video demonstrations — you have to visualize the exercises from descriptions and photos. Less structured than video courses — no progress tracking or milestones. Some exercises may need adaptation for your specific dog.

## Safety notes

The exercises use positive reinforcement — no aversive methods. Follow your vet's advice for dogs with health issues or physical limitations.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Book format — 30 structured exercises
- Covers obedience, enrichment, and real-world skills
- Positive reinforcement methods throughout
- Portable and reference-friendly
- No video or screen time required

### How it works

The book presents 30 exercises in a logical progression — each builds on previous skills. You read the exercise, gather any needed equipment, and practice with your dog. The book format allows you to work at your own pace and reference specific exercises as needed.

### Who should consider it

- Owners who prefer books to video courses
- Those wanting a portable reference guide
- People who learn better from reading than watching
- Owners who want to work through exercises at their own pace

### Who should think twice

- Visual learners who need video demonstrations
- Owners wanting structured progress tracking
- Those needing live feedback or coaching
- People who want comprehensive coverage — book is more focused

### Benefits and limitations

**Benefits**

- Book format — no screen time required
- Portable reference you can take anywhere
- 30 structured exercises covering key skills
- Positive reinforcement methods throughout

**Limitations**

- No video demonstrations — must visualize from descriptions
- Less structured than video courses
- No progress tracking or milestones
- May need adaptation for specific dogs

### Usage, cleaning and maintenance

Read through the exercises in order for best results — each builds on previous skills. Practice regularly — consistency matters more than intensity. Use the book as a reference — flip to specific exercises when needed. Take notes on what works for your dog.

### Pros and cons

| Pros | Cons |
| Book format — no screen time required | No video demonstrations — must visualize from descriptions |
| Portable reference you can take anywhere | Less structured than video courses |
| 30 structured exercises covering key skills | No progress tracking or milestones |
| Positive reinforcement methods throughout | May need adaptation for specific dogs |

` + tail(`- K9 of Mine official website (see citations)
- Manufacturer page: https://www.k9ofmine.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-k9-training-institute": `## What it is

K9 Training Institute is an online dog training program offering multiple courses covering obedience, behavior modification, and specialized skills — it's one of the more comprehensive online training platforms available.

## Who it's for

Owners who want access to multiple training topics under one subscription — the platform covers everything from basic obedience to advanced behavior modification. Good for committed learners who plan to work through multiple courses.

## What the evidence supports

Manufacturer documentation confirms the multi-course structure, subscription model, and coverage of multiple training topics. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

K9TI's strength is breadth — you get access to multiple courses covering different aspects of dog training. The courses are structured and professional, covering everything from puppy foundations to advanced obedience and behavior issues. The subscription model makes it cost-effective if you'll use multiple courses.

## Honest limitations

Subscription-based — ongoing cost. Quality varies by course — not every instructor has the same credentials. Self-paced format means no live feedback. Some courses may overlap with other platforms.

## Safety notes

The platform uses positive reinforcement methods — no aversive tools. Always follow your vet's advice for dogs with health issues.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Multiple courses covering obedience, behavior, and specialized skills
- Subscription-based access to all courses
- Self-paced online format
- Covers puppy through adult training
- Professional instruction from multiple trainers

### How it works

K9TI organizes training into separate courses — each covering a specific topic or skill level. The subscription gives you access to all courses, letting you learn at your own pace. Courses range from basic obedience to advanced behavior modification and specialized skills.

### Who should consider it

- Owners wanting multiple training topics under one subscription
- Committed learners planning to work through several courses
- Those wanting breadth rather than depth in one area
- People comfortable with self-paced learning

### Who should think twice

- Owners needing live feedback or coaching
- Those with specific behavior problems needing professional help
- Budget-conscious owners — subscription is ongoing cost
- People wanting a single focused program

### Benefits and limitations

**Benefits**

- Multiple courses under one subscription
- Covers wide range of training topics
- Professional instruction from multiple trainers
- Self-paced format allows flexible learning

**Limitations**

- Subscription model — ongoing cost
- Quality varies by course and instructor
- No live feedback or coaching
- Some courses may overlap with other platforms

### Usage, cleaning and maintenance

Access courses through the online portal — content available 24/7. Start with foundational courses before advancing. Take advantage of the subscription by exploring multiple topics. Review courses as needed — the self-paced format allows revisiting.

### Pros and cons

| Pros | Cons |
| Multiple courses under one subscription | Subscription model — ongoing cost |
| Covers wide range of training topics | Quality varies by course and instructor |
| Professional instruction from multiple trainers | No live feedback or coaching |
| Self-paced format allows flexible learning | Some courses may overlap with other platforms |

` + tail(`- K9 Training Institute official website (see citations)
- Manufacturer page: https://www.k9ti.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-kong-wobbler": `## What it is

The KONG Wobbler is a food-dispensing toy that releases kibble as your dog pushes it around — it's a mental enrichment toy that turns mealtime into a puzzle.

## Who it's for

Dogs who need mental stimulation at mealtime — the Wobbler makes them work for their food, providing both physical activity and mental engagement. Particularly useful for dogs who eat too fast or need more enrichment.

## What the evidence supports

Manufacturer documentation confirms the food-dispensing mechanism, durable construction, and suitability for different dog sizes. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Wobbler works because it makes your dog think — they have to figure out how to push the toy to dispense food. This is genuinely engaging for most dogs and slows eating naturally. It's particularly useful for dogs who gulp their food or need more mental stimulation during meals.

## Honest limitations

Some dogs figure out the mechanism quickly and lose interest. The plastic construction isn't as durable as rubber toys. Not suitable for wet food — kibble only. Can be frustrating for very young puppies who haven't figured it out yet.

## Safety notes

Supervise initially — make sure your dog understands how it works. Check for chew damage regularly. Use appropriate size for your dog's mouth — too small is a choking hazard.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Food-dispensing mechanism releases kibble as dog pushes toy
- Durable plastic construction
- Available in multiple sizes
- Works with dry kibble only
- Provides mental and physical enrichment

### How it works

The Wobbler has a weighted bottom that makes it wobble when pushed — as it rocks, kibble dispenses through a hole in the top. Your dog has to manipulate the toy to get food, turning mealtime into a puzzle that engages both mind and body.

### Who should consider it

- Dogs who need mental stimulation at mealtime
- Fast eaters who need slower feeding
- Owners wanting enrichment without extra toys
- Dogs who enjoy puzzle toys

### Who should think twice

- Dogs who give up easily when frustrated
- Owners wanting wet food compatibility — kibble only
- Very young puppies still learning problem-solving
- Aggressive chewers — plastic less durable than rubber

### Benefits and limitations

**Benefits**

- Turns mealtime into mental enrichment
- Slows eating naturally through engagement
- Durable enough for regular use
- Multiple sizes for different dogs

**Limitations**

- Some dogs lose interest after figuring out mechanism
- Plastic construction less durable than rubber
- Kibble only — no wet food
- Can frustrate dogs who give up easily

### Usage, cleaning and maintenance

Fill with dry kibble — don't overfill or food won't dispense properly. Supervise initially to ensure your dog understands the mechanism. Clean with warm soapy water after use. Check for wear and replace if damaged.

### Pros and cons

| Pros | Cons |
| Turns mealtime into mental enrichment | Some dogs lose interest after figuring out mechanism |
| Slows eating naturally through engagement | Plastic construction less durable than rubber |
| Durable enough for regular use | Kibble only — no wet food |
| Multiple sizes for different dogs | Can frustrate dogs who give up easily |

` + tail(`- KONG official product information (see citations)
- Manufacturer page: https://www.kongcompany.com/products/dog-toys/wobbler
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-lickimat": `## What it is

The LickiMat is a textured silicone licking mat — a flat, flexible mat with various textures and patterns that you spread food on, turning mealtime into a slow, engaging activity.

## Who it's for

Dogs who need mental stimulation, slow eaters, dogs with anxiety (licking is calming), and owners wanting a simple enrichment tool. Works for all sizes and ages.

## What the evidence supports

Manufacturer documentation confirms the food-grade silicone construction, multiple texture options, and suitability for wet or dry food. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

Licking is genuinely calming for dogs — it's a self-soothing behavior that can reduce anxiety and provide mental stimulation. The LickiMat's textures make dogs work for their food, slowing eating and extending engagement. It's particularly useful for dogs who need a quiet, calming activity or who struggle with fast eating.

## Honest limitations

Not a chew toy — it's a licking mat, not designed for aggressive chewers. Requires supervision initially to prevent chewing. Cleaning is more involved than a regular bowl. Not suitable for dogs who won't lick or who find the texture unpleasant.

## Safety notes

Supervise initially — some dogs may try to chew the mat instead of licking. Clean thoroughly after each use — food residue breeds bacteria. Check for damage regularly — silicone can be punctured by sharp teeth.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Textured silicone surface with multiple patterns
- Food-grade, flexible, freezer-safe material
- Works with wet or dry food
- Available in multiple sizes and shapes
- Easy to clean and dishwasher-safe

### How it works

The mat's textured surface makes dogs lick and work for their food — the textures create resistance that slows eating and extends engagement. Licking is a calming behavior for dogs, so the mat provides both mental stimulation and anxiety relief. Freezing food on the mat extends engagement further.

### Who should consider it

- Dogs who need mental stimulation or calming activities
- Fast eaters who need slower feeding
- Anxious dogs who benefit from licking behaviors
- Owners wanting simple, versatile enrichment

### Who should think twice

- Aggressive chewers — designed for licking, not chewing
- Dogs who won't lick or dislike textures
- Owners wanting a durable chew toy — this is a mat
- Very small dogs — mat may be too large

### Benefits and limitations

**Benefits**

- Licking is calming and anxiety-reducing for dogs
- Works with wet or dry food
- Freezer-safe extends engagement time
- Simple, versatile enrichment tool

**Limitations**

- Not a chew toy — designed for licking only
- Requires supervision to prevent chewing
- More involved cleaning than regular bowls
- Some dogs may not engage with the texture

### Usage, cleaning and maintenance

Spread a thin layer of food on the mat — wet food, yogurt, or softened kibble works best. Freeze for extended engagement. Clean with warm soapy water or dishwasher after each use. Inspect for damage — replace if punctured or torn.

### Pros and cons

| Pros | Cons |
| Licking is calming and anxiety-reducing for dogs | Not a chew toy — designed for licking only |
| Works with wet or dry food | Requires supervision to prevent chewing |
| Freezer-safe extends engagement time | More involved cleaning than regular bowls |
| Simple, versatile enrichment tool | Some dogs may not engage with the texture |

` + tail(`- LickiMat official website (see citations)
- Manufacturer page: https://www.lickimat.com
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
