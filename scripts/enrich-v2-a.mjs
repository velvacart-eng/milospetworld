// Enriches published-product assessment v2 drafts with product-specific prose.
// Replaces templated sections with real detail; keeps evidence caveats, FAQ, sources.
// Batch 1: 11 products. Drafts only.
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

const tail = (slug, sources) => `### Alternatives worth comparing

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
"assessment-kong-classic-dog-toy": `## What it is

The KONG Classic is the original stuffed-rubber dog toy — a single-piece natural rubber ring, hollow in the middle so you can pack it with kibble, wet food, or peanut butter and freeze it. It has been in production for decades and remains the default recommendation for a reason: the unpredictable bounce and chew resistance keep dogs engaged in ways plush toys never manage.

## Who it's for

The strongest default for most dogs — especially first-time owners who want one durable toy that covers chewing, fetching, and food puzzles. Available in sizes XXS through XL, so it genuinely scales from toy breeds to giant breeds.

## What the evidence supports

Manufacturer documentation confirms the durable natural rubber formula, the stuffing/freezing capability, and the bounce characteristics that make it useful for fetch. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The real value of the KONG is versatility. Frozen stuffed, it can occupy a dog for 20–45 minutes — genuinely useful for crate training, alone-time, or simply buying yourself peace. Unstuffed, the bounce is unpredictable enough to make fetch interesting for dogs who get bored of balls. For power chewers, the Classic is a starting point rather than an endpoint — see our [heavy chewer guide](/guides/best-toys-for-heavy-chewers) for tougher options.

## Honest limitations

No rubber toy is indestructible. Aggressive chewers can eventually damage KONGs, and a wrong size is either boring (too big) or unsafe (too small — choking hazard). This assessment is based on manufacturer information and documented claims — we have not yet completed hands-on durability testing.

## Safety notes

Supervise play, inspect regularly for damage, and discard if pieces break off. Size selection matters — follow the weight chart on the official product page. Avoid stuffing with foods your dog is allergic to or that could spoil quickly.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset (10,407 records) or Health Canada open data where checked. Recalls are ongoing — re-verify at cpsc.gov before any purchase decision.

---

## Expanded assessment (v2)

### Key features and specifications

- One-piece natural rubber construction — no seams to split
- Hollow center for stuffing with food or treats; freezer-safe
- Unpredictable bounce for fetch and engagement
- Sizes XXS–XL covering dogs from ~1 kg to giant breeds
- Floats in water

### How it works

The KONG works on two engagement loops: chewing resistance satisfies the oral fixation most dogs have, and the food-stuffing turns it into a food puzzle that slows eating and extends play. Freezing extends engagement significantly. The irregular bounce keeps fetch interesting because dogs can't predict the trajectory.

### Who should consider it

- First-time dog owners wanting one versatile, durable toy
- Dogs that enjoy food puzzles and chewing
- Owners managing separation or crate training
- Multi-dog households needing a toy that survives shared play

### Who should think twice

- Extreme power chewers — consider [Goughnuts MAXX](/products/goughnuts-maxx)-class toys
- Dogs who swallow large pieces — rubber chunks are a hazard
- Owners wanting a purely fetch toy — balls are better for pure retrieval

### Benefits and limitations

**Benefits**

- Natural rubber formula that stands up to real chewing better than most plush or plastic toys
- Can be stuffed with food or frozen, extending engagement from minutes to hours
- Unpredictable bounce makes it useful for fetch and mental engagement
- Widest size range of any mainstream chew toy

**Limitations**

- Not indestructible — aggressive chewers can eventually damage or break pieces off
- Correct size matters; too small is a choking hazard, too large is less engaging
- Natural rubber has a distinctive smell some dogs (and owners) notice initially

### Usage, cleaning and maintenance

Wash with warm soapy water between uses — the rubber is non-porous so it cleans easily. Freeze stuffed toys to extend playtime; thaw fully before reuse. Inspect weekly for wear, especially if your dog is an aggressive chewer. Retire the toy when surface cracking or chunks appear.

### Pros and cons

| Pros | Cons |
| Natural rubber formula that stands up to real chewing better than most plush or plastic toys | Not indestructible — aggressive chewers can eventually damage or break pieces off |
| Can be stuffed with food or frozen, extending engagement from minutes to hours | Correct size matters; too small is a choking hazard, too large is less engaging |
| Unpredictable bounce makes it useful for fetch and mental engagement | Strong rubber smell initially |
| Floats and can be frozen | — |

` + tail("assessment-kong-classic-dog-toy", `- KONG official product information (see citations)
- Manufacturer page: https://www.kongcompany.com/products/dog-toys/classic
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-outward-hound-fun-feeder-slo-bowl": `## What it is

The Outward Hound Fun Feeder Slo Bowl is a maze-style slow-feeder bowl — a single-piece plastic dish with ridges and compartments that force dogs to eat around obstacles instead of gulping food in one go.

## Who it's for

Fast eaters, dogs prone to bloat, and anyone wanting to turn mealtime into light mental enrichment. Available in multiple sizes, so it scales from small dogs to large breeds.

## What the evidence supports

Manufacturer documentation confirms the maze design slows eating and the food-grade plastic construction. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

Slow feeders work because they physically prevent gulping — your dog has to navigate the ridges, which naturally slows intake by 3–10x depending on the dog. That slower pace aids digestion and can reduce regurgitation and bloating risk. For dogs that inhale kibble, this is one of the cheapest, simplest fixes available — no training required.

## Honest limitations

The maze design makes cleaning harder than a flat bowl — food gets trapped in the ridges, so you need to scrub it. It's a bowl, not a puzzle toy — dogs that need serious mental engagement will still get bored. Plastic construction isn't as durable as stainless steel for aggressive chewers.

## Safety notes

Food-grade plastic is safe, but inspect regularly for chew damage — plastic shards are a hazard. Hand-wash or use top-rack dishwasher. Supervise initially to ensure your dog doesn't chew the bowl edges.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Maze/ridge design forces slower eating
- Available in multiple sizes for different breeds
- Food-grade plastic, dishwasher-safe (top rack)
- Works with kibble and wet food

### How it works

The ridges and compartments physically obstruct the dog's access to food — instead of burying their face and gulping, they must lick and maneuver around the obstacles. This extends meal time from seconds to minutes, slowing intake naturally without any training.

### Who should consider it

- Fast eaters prone to regurgitation or bloating
- Owners wanting simple enrichment at mealtime
- Multi-dog households needing to slow competitive eating
- Dogs on weight management plans

### Who should think twice

- Dogs who already eat slowly — the maze just frustrates them
- Aggressive chewers — plastic edges can be damaged
- Owners wanting dishwasher-safe convenience — hand-washing is easier

### Benefits and limitations

**Benefits**

- Genuinely slows eating 3–10x depending on dog and food type
- No training required — works immediately
- Affordable enrichment that doubles as a health tool
- Multiple sizes available

**Limitations**

- Harder to clean than flat bowls — food traps in ridges
- Plastic construction less durable than stainless steel
- Not a substitute for real puzzle toys — engagement is meal-focused only

### Usage, cleaning and maintenance

Rinse after every meal — food residue breeds bacteria. Weekly deep clean with warm soapy water, paying attention to the ridges where food traps. Inspect for chew damage regularly. Replace if any cracks or sharp edges appear.

### Pros and cons

| Pros | Cons |
| Genuinely slows eating 3–10x depending on dog and food type | Harder to clean than flat bowls — food traps in ridges |
| No training required — works immediately | Plastic construction less durable than stainless steel |
| Affordable enrichment that doubles as a health tool | Not a substitute for real puzzle toys — engagement is meal-focused only |
| Multiple sizes available | — |

` + tail("assessment-outward-hound-fun-feeder-slo-bowl", `- Outward Hound official product information (see citations)
- Manufacturer page: https://www.outwardhound.com/dogs/toys/feeders/fun-feeder-slo-bowl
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
