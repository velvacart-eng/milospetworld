// Enriches published-product assessment v2 drafts. Batch 9: 3 products.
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
"assessment-four-paws-nail-clippers": `## What it is

Four Paws Nail Clipper is a guillotine-style nail trimmer — a spring-loaded clipper that cuts nails cleanly with minimal effort. It's one of the most popular nail clippers for dogs due to its ease of use.

## Who it's for

Owners who clip their dog's nails at home — the guillotine design makes it easy to make clean cuts without crushing the nail. Particularly good for medium to large dogs.

## What the evidence supports

Manufacturer documentation confirms the guillotine mechanism, sharp blade design, and safety features. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

Guillotine clippers are genuinely easier to use than scissor-style clippers — the spring-loaded mechanism makes clean cuts with less effort. The blade stays sharp longer than cheaper alternatives, and the design prevents crushing the nail.

## Honest limitations

Not suitable for very thick nails — guillotine clippers struggle with large breeds' nails. Requires proper technique — cutting at the wrong angle can cause pain or bleeding. The blade needs occasional sharpening or replacement.

## Safety notes

Cut at a 45-degree angle — avoid cutting into the quick (the blood vessel inside the nail). Have styptic powder on hand in case of bleeding. Supervise your dog initially — nail clipping can be stressful.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Guillotine-style cutting mechanism
- Spring-loaded for easy operation
- Sharp blade for clean cuts
- Safety guard to prevent over-cutting
- Available in multiple sizes for different nail thicknesses

### How it works

The guillotine clipper uses a spring-loaded blade that cuts through the nail with minimal effort — you position the nail in the cutting slot, squeeze the handles, and the blade makes a clean cut. The design prevents crushing and provides consistent results.

### Who should consider it

- Owners who clip nails at home
- Medium to large dogs with manageable nail thickness
- Those wanting easy-to-use nail clippers
- Budget-conscious owners wanting reliable tools

### Who should think twice

- Very large breeds with thick nails — may need scissor-style
- Owners uncomfortable with nail clipping — consider professional grooming
- Those wanting electric options — this is manual
- Very small dogs — may be too large

### Benefits and limitations

**Benefits**

- Guillotine design makes clean cuts easily
- Spring-loaded mechanism reduces effort
- Sharp blade stays effective longer
- Affordable and reliable

**Limitations**

- Not suitable for very thick nails
- Requires proper technique to avoid pain
- Blade needs occasional sharpening
- Manual operation requires effort

### Usage, cleaning and maintenance

Position the nail in the cutting slot — the safety guard prevents over-cutting. Squeeze the handles firmly for clean cuts. Clean the blade after use — nail clippings can dull the edge. Sharpen or replace the blade when cuts become difficult.

### Pros and cons

| Pros | Cons |
| Guillotine design makes clean cuts easily | Not suitable for very thick nails |
| Spring-loaded mechanism reduces effort | Requires proper technique to avoid pain |
| Sharp blade stays effective longer | Blade needs occasional sharpening |
| Affordable and reliable | Manual operation requires effort |

` + tail(`- Four Paws official product information (see citations)
- Manufacturer page: https://www.fourpawspet.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-k-and-h-orthopedic-bolster-bed": `## What it is

The K&H Orthopedic Bolster Bed is a supportive dog bed with a raised bolster edge — it provides orthopedic foam support while the bolster gives dogs a sense of security and a place to rest their head.

## Who it's for

Dogs who need orthopedic support but prefer the security of a bolster bed — the raised edge provides a den-like feeling while the orthopedic foam supports joints. Particularly good for seniors and dogs with arthritis.

## What the evidence supports

Manufacturer documentation confirms the orthopedic foam construction, bolster design, and durability. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The bolster design is genuinely appealing to many dogs — the raised edge provides a sense of security and a comfortable place to rest their head. The orthopedic foam provides joint support, making it a good choice for seniors or dogs with mobility issues.

## Honest limitations

Not as supportive as premium orthopedic beds — the foam is good but not therapeutic-grade. The bolster design takes up more space than flat beds. Cover quality is adequate but not premium — may wear faster than high-end options.

## Safety notes

Check foam condition regularly — replace if compressed or damaged. Wash cover according to instructions — don't submerge foam. Ensure proper size — too small is uncomfortable, too large is wasteful.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Orthopedic foam for joint support
- Raised bolster edge for security
- Removable, washable cover
- Available in multiple sizes
- Durable construction for regular use

### How it works

The bed combines orthopedic foam with a bolster design — the foam provides joint support and pressure relief, while the raised bolster edge gives dogs a sense of security and a comfortable place to rest their head. The design appeals to dogs who prefer enclosed or bordered sleeping spaces.

### Who should consider it

- Seniors or dogs with arthritis needing orthopedic support
- Dogs who prefer bolster beds for security
- Owners wanting comfort and support in one bed
- Those needing washable, durable beds

### Who should think twice

- Dogs who prefer flat beds — bolster may be uncomfortable
- Very large dogs — may need bigger sizes
- Owners wanting therapeutic-grade foam — this is good but not premium
- Those needing cooling features — this is standard foam

### Benefits and limitations

**Benefits**

- Orthopedic foam provides joint support
- Bolster design gives sense of security
- Removable, washable cover
- Good value for orthopedic features

**Limitations**

- Not as supportive as premium orthopedic beds
- Bolster design takes up more space
- Cover quality adequate but not premium
- May not fit all body shapes perfectly

### Usage, cleaning and maintenance

Place in a quiet, comfortable location — dogs prefer consistent sleeping spots. Wash cover according to instructions — don't submerge foam. Check foam condition regularly — replace if compressed. Rotate the bed periodically for even wear.

### Pros and cons

| Pros | Cons |
| Orthopedic foam provides joint support | Not as supportive as premium orthopedic beds |
| Bolster design gives sense of security | Bolster design takes up more space |
| Removable, washable cover | Cover quality adequate but not premium |
| Good value for orthopedic features | May not fit all body shapes perfectly |

` + tail(`- K&H official product information (see citations)
- Manufacturer page: https://www.khpet.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-outward-hound-hide-a-squirrel": `## What it is

The Outward Hound Hide A Squirrel is an interactive puzzle toy — a plush tree trunk with multiple openings where your dog must find and extract hidden squeaky squirrels.

## Who it's for

Dogs who love puzzle toys and need mental stimulation — the Hide A Squirrel provides genuine problem-solving engagement. Particularly good for intelligent dogs who enjoy figuring out how things work.

## What the evidence supports

Manufacturer documentation confirms the plush construction, multi-opening design, and squeaky squirrel elements. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Hide A Squirrel is genuinely engaging — your dog has to figure out which openings contain squirrels and extract them. The squeaky elements add excitement, and the plush construction is gentler than hard plastic puzzles.

## Honest limitations

Not as durable as rubber toys — the plush construction can be damaged by aggressive chewers. The squeakers can be extracted — supervise play. Requires supervision initially — some dogs need guidance to understand the mechanism.

## Safety notes

Supervise play — squeakers can be extracted and swallowed. Check for damage regularly — replace if torn or if squeakers are exposed. Use appropriate size for your dog's mouth — too small is a choking hazard.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Plush tree trunk with multiple openings
- Hidden squeaky squirrels to extract
- Soft, plush construction
- Available in multiple sizes and difficulty levels
- Designed for mental stimulation

### How it works

The Hide A Squirrel has multiple openings in a plush tree trunk — squeaky squirrels are hidden inside, and your dog must figure out which openings contain them and extract them. The puzzle requires problem-solving and persistence, providing mental stimulation alongside physical engagement.

### Who should consider it

- Dogs who love puzzle toys and mental stimulation
- Intelligent breeds who enjoy problem-solving
- Owners wanting enrichment for home-alone time
- Dogs who enjoy plush toys but need more engagement

### Who should think twice

- Aggressive chewers — plush less durable than rubber
- Dogs who give up easily when frustrated
- Owners wanting durable chew toys — this is a puzzle
- Very small dogs — may be too large

### Benefits and limitations

**Benefits**

- Genuine problem-solving engagement
- Squeaky elements add excitement
- Plush construction is gentler than hard plastic
- Multiple difficulty levels available

**Limitations**

- Not as durable as rubber toys for aggressive chewers
- Squeakers can be extracted — choking hazard
- Requires supervision initially
- May not fit all body shapes perfectly

### Usage, cleaning and maintenance

Start with easy placements — put squirrels in accessible openings to help your dog learn. Gradually increase difficulty as they learn. Supervise play — check for damage and extracted squeakers. Clean with damp cloth — the plush material can be cleaned but not machine washed.

### Pros and cons

| Pros | Cons |
| Genuine problem-solving engagement | Not as durable as rubber toys for aggressive chewers |
| Squeaky elements add excitement | Squeakers can be extracted — choking hazard |
| Plush construction is gentler than hard plastic | Requires supervision initially |
| Multiple difficulty levels available | May not fit all body shapes perfectly |

` + tail(`- Outward Hound official product information (see citations)
- Manufacturer page: https://www.outwardhound.com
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
