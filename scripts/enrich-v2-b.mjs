// Enriches published-product assessment v2 drafts. Batch 2: 4 products.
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
"assessment-petmate-replendish-gravity-feeder": `## What it is

The Petmate Replendish Gravity Feeder is a gravity-fed automatic pet feeder — a clear food reservoir that dispenses kibble as the bowl empties, keeping food available around the clock without batteries or programming.

## Who it's for

Owners of free-fed dogs, multi-dog households wanting portion consistency, and anyone who wants fresh food available without multiple daily fill-ups. Particularly useful for dogs who eat small amounts frequently rather than one or two large meals.

## What the evidence supports

Manufacturer documentation confirms the gravity-feed mechanism, the moisture-resistant design, and the capacity options. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

Gravity feeders solve a specific problem: food that's always available without you being home for every meal. The clear reservoir lets you see when food is low, and the gravity mechanism is simple enough that there are no parts to break. For dogs who self-regulate well, this works fine. For dogs who overeat, the always-available food can actually worsen the problem — use measured portions in a timed feeder instead.

## Honest limitations

No portion control — the dog eats as much as they want whenever they want. Not suitable for dogs on strict diets or weight management. The plastic construction isn't chew-proof. Food can get stale if left too long — clean regularly.

## Safety notes

Place on a stable surface — a knocked-over feeder wastes food and can attract pests. Clean the bowl and reservoir weekly. Don't use with wet food — it's designed for dry kibble only.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Gravity-fed mechanism — no batteries or programming required
- Clear food reservoir for easy monitoring
- Multiple capacity sizes available
- Moisture-resistant design keeps kibble fresh
- Simple two-part construction (reservoir + bowl)

### How it works

The feeder uses gravity: kibble sits in the reservoir and flows down into the bowl as the dog eats. When the bowl empties, more food dispenses automatically. No electronics, no timers — just a simple mechanical system that works as long as there's food in the reservoir.

### Who should consider it

- Free-fed dogs who self-regulate portion size
- Multi-dog households wanting consistent food access
- Owners who travel frequently or have irregular schedules
- Dogs who prefer grazing over meal feeding

### Who should think twice

- Overweight dogs or those on strict diets — no portion control
- Dogs who gulp food — gravity feeders don't slow eating
- Owners wanting scheduled meals — use a timed feeder instead

### Benefits and limitations

**Benefits**

- Always-available food without daily refills
- No batteries, programming, or mechanical parts to fail
- Clear reservoir makes monitoring easy
- Affordable and durable

**Limitations**

- No portion control — dog eats as much as they want
- Not suitable for weight management or strict diets
- Food can sit stale if not consumed quickly
- Plastic construction less durable than metal alternatives

### Usage, cleaning and maintenance

Fill the reservoir with dry kibble only — wet food will clog the mechanism. Clean the bowl and reservoir weekly with warm soapy water. Check food freshness daily — discard if it looks or smells off. Replace if any cracks appear.

### Pros and cons

| Pros | Cons |
| Always-available food without daily refills | No portion control — dog eats as much as they want |
| No batteries, programming, or mechanical parts to fail | Not suitable for weight management or strict diets |
| Clear reservoir makes monitoring easy | Food can sit stale if not consumed quickly |
| Affordable and durable | Plastic construction less durable than metal alternatives |

` + tail(`- Petmate official product information (see citations)
- Manufacturer page: https://www.petmate.com/pet-products/replendish-feeder
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-petsafe-clik-r-clicker": `## What it is

The PetSafe Clik-R Clicker is a classic box clicker — a small plastic device that makes a consistent, distinct sound when pressed. It's one of the most popular clickers for dog training because it's simple, reliable, and inexpensive.

## Who it's for

Anyone starting clicker training or positive reinforcement work — the Clik-R is the standard entry-level clicker that most trainers recommend for beginners. Suitable for all breeds and experience levels.

## What the evidence supports

Manufacturer documentation confirms the clicker produces a consistent sound and is designed for repeated use. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

Clicker training works because the sound is a precise marker — you can tell your dog exactly when they've done the right thing, at the exact moment it happens. The Clik-R's click is loud enough to be heard clearly but not startling. The box design is ergonomic and durable enough for daily use.

## Honest limitations

A clicker is just a tool — it doesn't teach your dog anything by itself. You still need to pair it with treats and consistent training. Some dogs are sensitive to the click sound initially — desensitize gradually. The plastic construction isn't indestructible.

## Safety notes

The clicker is safe for all dogs — it's just a sound maker. Store it away from your dog when not in use to prevent accidental clicking (which can confuse training). Replace if the click becomes inconsistent.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Classic box clicker design — ergonomic and easy to press
- Consistent, distinct click sound
- Durable plastic construction
- Wrist strap for easy access during training
- No batteries required

### How it works

The clicker produces a consistent sound that serves as a marker — it tells your dog "you did the right thing" at the exact moment the behavior occurs. You pair the click with a reward (usually a treat) until the dog understands the click predicts something good.

### Who should consider it

- Beginners learning clicker training
- Owners wanting a simple, reliable marker
- Trainers working with multiple dogs
- Anyone using positive reinforcement methods

### Who should think twice

- Dogs sensitive to sudden sounds — desensitize gradually
- Owners expecting instant results — clicker training takes practice
- Those wanting a hands-free option — consider a verbal marker instead

### Benefits and limitations

**Benefits**

- Simple, reliable, and inexpensive
- Consistent sound that's easy for dogs to learn
- No batteries or electronics to fail
- Industry-standard tool for positive reinforcement

**Limitations**

- Just a tool — requires proper training technique to be effective
- Some dogs need desensitization to the click sound
- Can be lost or damaged if not stored properly
- Doesn't replace treats or positive reinforcement

### Usage, cleaning and maintenance

Use the clicker consistently — the sound must be the same every time. Pair it with treats initially, then fade treats as the dog learns. Clean with a damp cloth if needed. Store in a safe place when not training.

### Pros and cons

| Pros | Cons |
| Simple, reliable, and inexpensive | Just a tool — requires proper training technique to be effective |
| Consistent sound that's easy for dogs to learn | Some dogs need desensitization to the click sound |
| No batteries or electronics to fail | Can be lost or damaged if not stored properly |
| Industry-standard tool for positive reinforcement | Doesn't replace treats or positive reinforcement |

` + tail(`- PetSafe official product information (see citations)
- Manufacturer page: https://www.petsafe.net/cat/dog-training/clickers
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-petsafe-gentle-leader-headcollar": `## What it is

The PetSafe Gentle Leader is a headcollar-style training collar that guides your dog's head to redirect pulling — it's one of the most popular no-pull solutions for dogs who respond poorly to harnesses.

## Who it's for

Strong pullers, reactive dogs, and owners who need more control than a standard collar or harness provides. Particularly effective for dogs who pull inconsistently or lunge toward distractions.

## What the evidence supports

Manufacturer documentation confirms the headcollar design redirects attention and reduces pulling. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Gentle Leader works by controlling the head, not the body — when your dog pulls, the collar gently guides their head back toward you. This is more effective than harnesses for strong pullers because it gives you mechanical advantage without choking or restricting breathing. Most dogs adapt within a few walks, though some need desensitization.

## Honest limitations

Some dogs resist headcollars initially — proper fitting and gradual introduction are essential. Not a replacement for training — it manages pulling but doesn't teach loose-leash walking. The nose loop can rub if fitted incorrectly. Not suitable for dogs with neck or spinal issues.

## Safety notes

Fit properly — the collar should sit high on the neck, not low. Never leave a headcollar on unsupervised — it's a safety risk if caught on something. Check fit regularly as your dog grows or gains/loses weight.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Headcollar design — controls head direction, not just body
- Nose loop + neck strap for secure fit
- Quick-release buckles for easy on/off
- Padded nose loop for comfort
- Available in multiple sizes

### How it works

The headcollar works on the principle that where the head goes, the body follows. When your dog pulls, the collar applies gentle pressure to the nose and neck, redirecting their head back toward you. This gives you more control than a body harness because you're guiding the dog's direction, not just restraining their body.

### Who should consider it

- Strong pullers who respond poorly to harnesses
- Reactive dogs who lunge toward distractions
- Owners needing maximum control on walks
- Dogs who pull inconsistently or unpredictably

### Who should think twice

- Dogs with neck, spinal, or breathing issues — consult your vet
- Puppies under 6 months — wait until they're older
- Owners wanting a hands-free solution — requires active management
- Dogs who panic or panic when restrained

### Benefits and limitations

**Benefits**

- More effective than harnesses for strong pullers
- Doesn't restrict breathing or choke like prong collars
- Gives you mechanical advantage without force
- Most dogs adapt within a few walks

**Limitations**

- Some dogs resist initially — requires proper introduction
- Not a training tool — manages pulling but doesn't teach walking
- Nose loop can rub if fitted incorrectly
- Not suitable for unsupervised use or dogs with health issues

### Usage, cleaning and maintenance

Fit the collar properly — it should sit high on the neck, just behind the ears. Introduce gradually — let your dog wear it for short periods before walking. Clean with damp cloth after walks. Check fit regularly — the collar should be snug but not tight.

### Pros and cons

| Pros | Cons |
| More effective than harnesses for strong pullers | Some dogs resist initially — requires proper introduction |
| Doesn't restrict breathing or choke like prong collars | Not a training tool — manages pulling but doesn't teach walking |
| Gives you mechanical advantage without force | Nose loop can rub if fitted incorrectly |
| Most dogs adapt within a few walks | Not suitable for unsupervised use or dogs with health issues |

` + tail(`- PetSafe official product information (see citations)
- Manufacturer page: https://www.petsafe.net/cat/dog-training/collars/gentle-leader
- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)`),

"assessment-ruffwear-front-range-harness": `## What it is

The Ruffwear Front Range is a padded no-pull harness designed for everyday walking — it has both front and back leash attachment points, giving you versatility for different training situations.

## Who it's for

Dogs who pull occasionally, owners who want a durable everyday harness, and anyone needing a versatile harness that works for both training and casual walks.

## What the evidence supports

Manufacturer documentation confirms the padded design, dual leash clips, and durable construction. Our recall sweep (CPSC full dataset + Health Canada where checked, 2026-11-27) found no matching records.

## In practice

The Front Range is the "do everything" harness — front clip for training pullers, back clip for relaxed walking, padded straps for comfort on long walks. The padding is genuinely better than budget harnesses, which matters for dogs who walk daily or have sensitive skin. The dual-clip design means you don't need to buy separate harnesses for training and everyday use.

## Honest limitations

Not as specialized as dedicated no-pull harnesses — it helps but doesn't eliminate pulling entirely. The padding adds bulk — not ideal for hot weather or very active dogs. Price is mid-range — not the cheapest option.

## Safety notes

Check fit regularly — the harness should be snug but not restrictive. Inspect padding and straps for wear. The front clip is for training — use the back clip for casual walks to avoid overcorrection.

Recall check 2026-11-27: no matching record in the full official CPSC recall dataset or Health Canada open data where checked. Re-verify before purchase.

---

## Expanded assessment (v2)

### Key features and specifications

- Padded chest and belly straps for comfort
- Dual leash clips — front for training, back for walking
- Four adjustment points for custom fit
- Reflective trim for low-light visibility
- Durable construction with reinforced stitching

### How it works

The Front Range uses a dual-clip system: the front clip redirects pulling dogs sideways (mechanical advantage), while the back clip is for relaxed walking. The padding distributes pressure evenly, making it comfortable for long walks. The four adjustment points allow a precise fit for different body shapes.

### Who should consider it

- Dogs who pull occasionally and need training support
- Owners wanting one harness for multiple purposes
- Long walks where padding matters
- Dogs with sensitive skin who need soft materials

### Who should think twice

- Extreme pullers needing maximum control — consider headcollars
- Very hot climates — padding adds heat
- Owners wanting the cheapest option — mid-range price

### Benefits and limitations

**Benefits**

- Padded design is comfortable for long walks
- Dual clips provide versatility for training and walking
- Durable construction with reflective trim
- Four adjustment points for custom fit

**Limitations**

- Not as specialized as dedicated no-pull harnesses
- Padding adds bulk — warmer in hot weather
- Mid-range price — not the cheapest option
- May not fit all body shapes perfectly

### Usage, cleaning and maintenance

Adjust all four points for a snug but comfortable fit — you should fit two fingers under the straps. Use the front clip for training sessions, back clip for casual walks. Machine wash cold, air dry. Inspect padding and straps regularly for wear.

### Pros and cons

| Pros | Cons |
| Padded design is comfortable for long walks | Not as specialized as dedicated no-pull harnesses |
| Dual clips provide versatility for training and walking | Padding adds bulk — warmer in hot weather |
| Durable construction with reflective trim | Mid-range price — not the cheapest option |
| Four adjustment points for custom fit | May not fit all body shapes perfectly |

` + tail(`- Ruffwear official product information (see citations)
- Manufacturer page: https://ruffwear.com/products/front-range-dog-harness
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
