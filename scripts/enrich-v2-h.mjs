// Enriches published-product assessment v2 drafts. Batch 8: 5 products.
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
"assessment-kong-wubba": `## What it is

The KONG Wubba is a hybrid toy — part squeaker, part tug toy, part fetch toy. It's designed for interactive play, combining the engagement of squeaky toys with the durability of rubber construction.

## Who it's for

Dogs who love interactive play — the Wubba's squeaker and tug-friendly design makes it great for bonding and play sessions. Particularly good for dogs who enjoy shaking and "killing" toys.

## What the evidence supports

Manufacturer documentation confirms the hybrid design, squeaker placement, and durable construction. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Wubba fills a specific niche — it's not a chew toy (like the Classic KONG) or a pure fetch toy (like the Flyer), but an interactive play toy. The squeaker provides engagement, and the shape is designed for tug-of-war and shaking games.

## Honest limitations

Not as durable as the Classic KONG for aggressive chewers — the squeaker mechanism is a weak point. Not suitable for solo chewing — it's designed for interactive play. The squeaker can be a choking hazard if extracted — supervise play.

## Safety notes

Supervise play — the squeaker can be extracted and swallowed. Check for damage regularly — replace if squeaker is exposed or toy is torn. Use appropriate size for your dog's mouth.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Hybrid design — squeaker, tug toy, and fetch toy
- Durable rubber construction
- Squeaker provides engagement
- Designed for interactive play
- Available in multiple sizes

### How it works

The Wubba combines multiple play styles — the squeaker engages dogs who love noise-making toys, the shape is designed for tug-of-war, and the lightweight construction allows for fetching. It's designed for interactive play between dog and owner rather than solo chewing.

### Who should consider it

- Dogs who love interactive play and bonding
- Owners wanting versatile toys for play sessions
- Dogs who enjoy squeaky toys and tug-of-war
- Those needing toys for supervised play

### Who should think twice

- Aggressive chewers — squeaker is a weak point
- Dogs who need solo toys — designed for interactive play
- Owners wanting durable chew toys — this isn't one
- Very small dogs — may be too large

### Benefits and limitations

**Benefits**

- Hybrid design combines multiple play styles
- Squeaker provides engagement and excitement
- Designed for interactive play and bonding
- Durable enough for supervised play

**Limitations**

- Not as durable as Classic KONG for aggressive chewers
- Squeaker can be extracted — choking hazard
- Designed for interactive play, not solo chewing
- Not suitable for unsupervised play

### Usage, cleaning and maintenance

Use for supervised interactive play — tug-of-war, fetch, and shaking games. Clean with warm soapy water after use. Check squeaker regularly — replace if exposed or damaged. Inspect for tears — retire if compromised.

### Pros and cons

| Pros | Cons |
| Hybrid design combines multiple play styles | Not as durable as Classic KONG for aggressive chewers |
| Squeaker provides engagement and excitement | Squeaker can be extracted — choking hazard |
| Designed for interactive play and bonding | Designed for interactive play, not solo chewing |
| Durable enough for supervised play | Not suitable for unsupervised play |

` + tail(`- KONG official product information (see citations)
- Manufacturer page: https://www.kongcompany.com/products/dog-toys/wubba
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-kurgo-tru-fit-smart-harness": `## What it is

The Kurgo Tru-Fit Smart Harness is a padded no-pull harness designed for everyday walking — it combines comfort with practical features like dual leash clips and reflective trim.

## Who it's for

Dogs who pull occasionally — the Tru-Fit provides front-clip control without sacrificing comfort. Particularly good for owners who want a harness that works for both training and casual walks.

## What the evidence supports

Manufacturer documentation confirms the padded design, dual leash clips, and durable construction. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Tru-Fit is designed for everyday use — it's padded enough for long walks but functional enough for training. The dual-clip design lets you switch between front and back attachment depending on your training stage or walking style.

## Honest limitations

Not as specialized as dedicated no-pull harnesses — it helps but doesn't eliminate pulling entirely. The padding is good but not as premium as Ruffwear. Mid-range price — not the cheapest or most expensive option.

## Safety notes

Check fit regularly — the harness should be snug but not restrictive. Inspect padding and straps for wear. Use front clip for training, back clip for casual walks.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Padded chest and belly straps for comfort
- Dual leash clips — front for training, back for walking
- Reflective trim for low-light visibility
- Durable construction with reinforced stitching
- Available in multiple sizes

### How it works

The Tru-Fit uses a dual-clip system — the front clip redirects pulling dogs sideways (mechanical advantage), while the back clip is for relaxed walking. The padding distributes pressure evenly, making it comfortable for extended walks.

### Who should consider it

- Dogs who pull occasionally and need training support
- Owners wanting one harness for multiple purposes
- Long walks where padding matters
- Dogs with sensitive skin who need soft materials

### Who should think twice

- Extreme pullers needing maximum control — consider headcollars
- Very hot climates — padding adds heat
- Owners wanting the cheapest option — mid-range price
- Those needing crash-tested car safety — this isn't one

### Benefits and limitations

**Benefits**

- Padded design is comfortable for long walks
- Dual clips provide versatility for training and walking
- Durable construction with reflective trim
- Good value for the features offered

**Limitations**

- Not as specialized as dedicated no-pull harnesses
- Padding adds bulk — warmer in hot weather
- Mid-range price — not the cheapest option
- May not fit all body shapes perfectly

### Usage, cleaning and maintenance

Adjust all straps for a snug but comfortable fit — you should fit two fingers under the straps. Use front clip for training sessions, back clip for casual walks. Machine wash cold, air dry. Inspect padding and straps regularly for wear.

### Pros and cons

| Pros | Cons |
| Padded design is comfortable for long walks | Not as specialized as dedicated no-pull harnesses |
| Dual clips provide versatility for training and walking | Padding adds bulk — warmer in hot weather |
| Durable construction with reflective trim | Mid-range price — not the cheapest option |
| Good value for the features offered | May not fit all body shapes perfectly |

` + tail(`- Kurgo official product information (see citations)
- Manufacturer page: https://www.kurgo.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-petsafe-easy-walk-harness": `## What it is

The PetSafe Easy Walk Harness is one of the most popular no-pull harnesses — it features a front-clip design that gently redirects pulling dogs and a martingale-style loop that prevents escape.

## Who it's for

Dogs who pull — the Easy Walk is specifically designed to reduce pulling through its front-clip design. Particularly popular for its effectiveness and affordability.

## What the evidence supports

Manufacturer documentation confirms the front-clip design, martingale loop, and padded construction. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Easy Walk is genuinely effective for many pullers — the front clip redirects their attention sideways, and the martingale loop prevents escape without choking. It's one of the most affordable effective no-pull harnesses available.

## Honest limitations

The front clip can cause the harness to sit awkwardly on some dogs' shoulders. The martingale loop can be confusing for some dogs initially. Not as padded as premium harnesses — long walks may cause chafing.

## Safety notes

Fit properly — the harness should sit snug but not tight. Check the martingale loop regularly — it should tighten gently, not choke. Inspect for wear — replace if damaged.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Front-clip design redirects pulling sideways
- Martingale-style loop prevents escape
- Padded chest and belly straps
- Four adjustment points for custom fit
- Available in multiple sizes and colors

### How it works

The Easy Walk uses a front-clip system — when your dog pulls, the leash attachment at the chest redirects their attention sideways, reducing pulling. The martingale loop at the back provides gentle tension that prevents escape without choking.

### Who should consider it

- Dogs who pull and need training support
- Owners wanting affordable no-pull solutions
- Those needing escape prevention
- Budget-conscious owners wanting effective harnesses

### Who should think twice

- Dogs with shoulder or chest issues — front clip may rub
- Very strong pullers — may need more control
- Owners wanting maximum padding — this is mid-range
- Those needing crash-tested car safety — this isn't one

### Benefits and limitations

**Benefits**

- Front-clip design effectively reduces pulling
- Martingale loop prevents escape
- Affordable price for effective design
- Padded construction for comfort

**Limitations**

- Front clip can sit awkwardly on some dogs
- Martingale loop may confuse some dogs initially
- Not as padded as premium harnesses
- May not fit all body shapes perfectly

### Usage, cleaning and maintenance

Adjust all four points for a snug but comfortable fit. Use the front clip for training sessions. Check the martingale loop regularly — it should tighten gently. Machine wash cold, air dry. Inspect for wear — replace if damaged.

### Pros and cons

| Pros | Cons |
| Front-clip design effectively reduces pulling | Front clip can sit awkwardly on some dogs |
| Martingale loop prevents escape | Martingale loop may confuse some dogs initially |
| Affordable price for effective design | Not as padded as premium harnesses |
| Padded construction for comfort | May not fit all body shapes perfectly |

` + tail(`- PetSafe official product information (see citations)
- Manufacturer page: https://www.petsafe.net/cat/dog-training/harnesses/easy-walk
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-petsafe-healthy-pet-simply-feed": `## What it is

The PetSafe Healthy Pet Simply Feed is a programmable automatic feeder — it dispenses scheduled portions of dry food at set times, ensuring your dog gets consistent meals even when you're not home.

## Who it's for

Owners who need scheduled feeding — the Simply Feed lets you program up to 12 meals per day with portion control. Particularly useful for dogs on strict diets, weight management, or owners with irregular schedules.

## What the evidence supports

Manufacturer documentation confirms the programmable feeding schedule, portion control, and reliability. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Simply Feed solves the problem of inconsistent feeding — you can program exact portions at exact times, which is essential for weight management and dietary control. The reliability is good, and the portion control is precise.

## Honest limitations

Requires power — not battery-operated, so power outages affect feeding. Kibble only — not suitable for wet food. The plastic construction isn't chew-proof. Some dogs learn to trigger the feeder early.

## Safety notes

Place in a secure location — some dogs learn to trigger the feeder. Check food freshness regularly — don't leave food out too long. Ensure proper portion sizes — overfeeding is as bad as underfeeding.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Programmable feeding schedule — up to 12 meals per day
- Portion control for precise feeding amounts
- Reliable mechanical dispensing
- Works with dry kibble only
- Requires power — not battery-operated

### How it works

The Simply Feed uses a programmable timer to dispense scheduled portions of dry food at set times. You program the feeding schedule and portion sizes, and the feeder dispenses food automatically at the designated times.

### Who should consider it

- Dogs on strict diets or weight management
- Owners with irregular schedules
- Those needing precise portion control
- Multi-dog households needing scheduled feeding

### Who should think twice

- Owners wanting wet food compatibility — kibble only
- Those in areas with frequent power outages
- Dogs who learn to trigger feeders early
- Budget-conscious owners — requires power and maintenance

### Benefits and limitations

**Benefits**

- Precise portion control and scheduling
- Reliable mechanical dispensing
- Up to 12 meals per day
- Essential for weight management

**Limitations**

- Requires power — not battery-operated
- Kibble only — no wet food
- Plastic construction not chew-proof
- Some dogs learn to trigger early

### Usage, cleaning and maintenance

Program the feeding schedule and portion sizes through the control panel. Place in a secure location — some dogs learn to trigger the feeder. Clean the dispensing mechanism regularly. Check food freshness — don't leave food out too long.

### Pros and cons

| Pros | Cons |
| Precise portion control and scheduling | Requires power — not battery-operated |
| Reliable mechanical dispensing | Kibble only — no wet food |
| Up to 12 meals per day | Plastic construction not chew-proof |
| Essential for weight management | Some dogs learn to trigger early |

` + tail(`- PetSafe official product information (see citations)
- Manufacturer page: https://www.petsafe.net/cat/feeding/automatic-feeders
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-brain-training-for-dogs": `## What it is

Brain Training for Dogs is an online training program created by certified dog trainer Ace Capacetti — it focuses on mental stimulation and problem-solving games rather than traditional obedience.

## Who it's for

Owners who want to engage their dog's mind — Brain Training focuses on games and puzzles that challenge your dog's problem-solving abilities. Particularly good for intelligent breeds or dogs who need mental stimulation.

## What the evidence supports

Manufacturer documentation confirms the game-based curriculum, structured progression, and focus on mental stimulation. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

Brain Training is genuinely different from obedience programs — it focuses on games and puzzles that challenge your dog's mind. The games are structured to progress from simple to complex, building your dog's problem-solving skills while providing mental stimulation.

## Honest limitations

Not a traditional obedience program — doesn't cover basic commands or behavior issues. Requires consistent play sessions — not a set-and-forget program. Some games require specific equipment or setup.

## Safety notes

The games use positive reinforcement — no aversive methods. Follow your vet's advice for dogs with health issues or physical limitations.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Game-based curriculum focused on mental stimulation
- Structured progression from simple to complex games
- Covers problem-solving and cognitive skills
- Created by certified dog trainer
- Online format with downloadable resources

### How it works

Brain Training organizes games into structured levels — you start with simple games and progress to more complex challenges. Each game targets specific cognitive skills like problem-solving, memory, and impulse control. The curriculum builds skills cumulatively.

### Who should consider it

- Owners wanting mental stimulation for their dogs
- Intelligent breeds who need cognitive challenges
- Those interested in games and puzzles
- Owners wanting to bond through interactive play

### Who should think twice

- Owners wanting traditional obedience training
- Those needing behavior modification help
- People wanting set-and-forget programs — requires active play
- Budget-conscious owners — not free

### Benefits and limitations

**Benefits**

- Focuses on mental stimulation and problem-solving
- Structured progression from simple to complex
- Games are engaging and fun for most dogs
- Builds cognitive skills alongside bonding

**Limitations**

- Not a traditional obedience program
- Requires consistent play sessions
- Some games require specific equipment
- Doesn't cover behavior issues or basic commands

### Usage, cleaning and maintenance

Access games through the online portal — content available 24/7. Start with simple games and progress gradually. Practice regularly — mental stimulation requires consistent engagement. Adapt games for your dog's size and abilities.

### Pros and cons

| Pros | Cons |
| Focuses on mental stimulation and problem-solving | Not a traditional obedience program |
| Structured progression from simple to complex | Requires consistent play sessions |
| Games are engaging and fun for most dogs | Some games require specific equipment |
| Builds cognitive skills alongside bonding | Doesn't cover behavior issues or basic commands |

` + tail(`- Brain Training for Dogs official website (see citations)
- Manufacturer page: https://www.braintrainingfordogs.com
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-chuckit-ultra-ball": `## What it is

The Chuckit Ultra Ball is a durable rubber fetch ball — it's designed to be thrown farther, bounce higher, and last longer than standard balls. It's the standard ball for use with Chuckit launchers.

## Who it's for

Dogs who love fetch — the Ultra Ball is designed for maximum distance and durability. Particularly good for high-energy dogs who need serious exercise through fetch.

## What the evidence supports

Manufacturer documentation confirms the durable rubber construction, high-bounce design, and compatibility with Chuckit launchers. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Ultra Ball is genuinely durable — it survives regular fetch sessions better than most balls. The high-bounce design makes it more engaging for dogs, and the compatibility with Chuckit launchers means you can throw it much farther.

## Honest limitations

Not indestructible — aggressive chewers can damage it. The high bounce may be too much for some dogs — can be hard on joints. Not suitable for water play — it floats but is hard to see. Requires supervision — high-speed throws can be dangerous.

## Safety notes

Supervise play — high-speed balls can be dangerous if they hit someone. Check ball condition regularly — replace if cracked or damaged. Use appropriate size for your dog's mouth — too small is a choking hazard.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Durable rubber construction for regular use
- High-bounce design for engaging fetch
- Compatible with Chuckit launchers
- Available in multiple sizes and colors
- Floats in water

### How it works

The Ultra Ball is designed for maximum performance — the rubber construction provides durability, the shape allows for high bounces, and the size is optimized for Chuckit launcher compatibility. It's designed to be thrown farther and bounce higher than standard balls.

### Who should consider it

- Dogs who love fetch and need exercise
- High-energy dogs who need intense play
- Owners with Chuckit launchers
- Those wanting durable fetch toys

### Who should think twice

- Aggressive chewers — not indestructible
- Dogs with joint issues — high bounce can be hard
- Owners wanting gentle toys — this is high-performance
- Very small dogs — may be too large

### Benefits and limitations

**Benefits**

- Durable rubber construction survives regular use
- High-bounce design is more engaging
- Compatible with Chuckit launchers for distance
- Available in multiple sizes and colors

**Limitations**

- Not indestructible — aggressive chewers can damage it
- High bounce may be too much for some dogs
- Not suitable for water play — hard to see
- Requires supervision for high-speed throws

### Usage, cleaning and maintenance

Throw gently at first — let your dog learn to catch. Gradually increase distance as they improve. Clean with warm soapy water after use. Check for damage — replace if cracked or torn. Store in a safe place when not in use.

### Pros and cons

| Pros | Cons |
| Durable rubber construction survives regular use | Not indestructible — aggressive chewers can damage it |
| High-bounce design is more engaging | High bounce may be too much for some dogs |
| Compatible with Chuckit launchers for distance | Not suitable for water play — hard to see |
| Available in multiple sizes and colors | Requires supervision for high-speed throws |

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
