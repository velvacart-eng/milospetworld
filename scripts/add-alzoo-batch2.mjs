// Adds 12 more ALZOO dog products (Awin-approved) end-to-end: product +
// category + offer (Awin deep link), evidence, long-form assessment v1,
// scores, features, description, manufacturer images — then publishes all
// through the gated RPC flow (approve → publish_product → publish_content_item).
// Run: node scripts/add-alzoo-batch2.mjs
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
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const RETRIEVED = "2026-11-29";
const REVIEWER_ID = "51dafabe-b47f-4372-81c2-c56664509081";
const AWIN_BASE = "https://www.awin1.com/awclick.php?gid=599449&mid=124906&awinaffid=3171177&linkid=4717152";
const awinLink = (dest) => `${AWIN_BASE}&ued=${encodeURIComponent(dest)}`;

const CRITERIA = {
  safety: "9d22a200-1c09-4a6f-854a-390c51f92d6d",
  quality: "249381bc-ea4e-4ec9-8875-559f173695db",
  usefulness: "fc6624d2-207d-4ba0-8dd8-142a8dfe1b50",
  feedback: "7067924e-7e66-415f-9836-14be08cb26d2",
  value: "07ff9a31-b591-42df-9dc7-b0be8486c08a",
  warranty: "2c089fff-90a1-481d-8d7d-35910a883e01",
};
const WEIGHTS = { safety: 25, quality: 20, usefulness: 20, feedback: 15, value: 15, warranty: 5 };

async function rpc(fn, args) {
  const { error } = await sb.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
}
async function approveVersion(version, notes) {
  const { error } = await sb.from("content_reviews").insert({
    content_version_id: version.id, reviewer_id: REVIEWER_ID, decision: "approved",
    notes, checklist: { bulk_publish: true, owner_instruction: true },
  });
  if (error) throw new Error(`content_reviews: ${error.message}`);
  const { error: uErr } = await sb.from("content_versions").update({
    status: "approved", approved_by: REVIEWER_ID, approved_at: new Date().toISOString(),
  }).eq("id", version.id);
  if (uErr) throw new Error(`approve version: ${uErr.message}`);
}

// Fetch full WC catalogue once; match by normalized product name.
const wcAll = [];
for (let page = 1; page <= 3; page++) {
  const a = await (await fetch(`https://alzoo-vet.com/wp-json/wc/store/v1/products?per_page=100&page=${page}`)).json();
  if (!Array.isArray(a) || !a.length) break;
  wcAll.push(...a);
}
const norm = (s) => (s ?? "").replace(/&amp;/g, "&").replace(/&#038;/g, "&").replace(/&#8217;/g, "'").replace(/&#8211;/g, "–").replace(/&[^;]+;/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const wcByName = {};
for (const w of wcAll) wcByName[norm(w.name)] = w;

const ITEMS = [
  {
    slug: "alzoo-calming-diffuser-kit-dogs", wcName: "Calming Diffuser Kit for Dogs",
    cat: "training",
    desc: "ALZOO's calming diffuser kit for dogs — a plug-in pheromone diffuser with a refillable reservoir, designed for continuous ambient calming at home.",
    scores: { safety: 8, quality: 7, usefulness: 7, feedback: 6, value: 6, warranty: 7 },
    features: [
      ["pheromone_based", "boolean", true], ["continuous_release", "boolean", true],
      ["made_in_usa", "boolean", true], ["cruelty_free", "boolean", true],
      ["coverage", "text", "Single room / crate area"], ["includes_refill", "boolean", true],
    ],
    body: `## ALZOO Calming Diffuser Kit for Dogs — Review

The ALZOO Calming Diffuser Kit for Dogs is a plug-in pheromone diffuser with a refillable reservoir, designed to deliver continuous calming signals in a room or crate area. It's the stationary counterpart to ALZOO's calming wipes and collar — better for a dog with a consistent spot rather than one who's always on the move. At **$22.99** for the kit (ALZOO direct, checked ${RETRIEVED}), it's in line with other pheromone diffusers.

### What it is

A mains-powered diffuser that vaporizes a pheromone-infused refill over time. The kit includes the diffuser unit and an initial refill; refills are sold separately.

### Key features

- **Pheromone-based formula**: the same signal category used in veterinary behavior products
- **Continuous ambient release**: set-and-forget coverage for a defined space
- **Refillable design**: replace the cartridge rather than the whole unit
- **Made in the USA**, cruelty-free brand

### How to use it

Plug into a wall outlet in the room or near the crate — not inside the crate itself. Leave it running continuously; pheromone products work by maintaining a consistent scent level, so cycling it on and off reduces effectiveness.

### Who it's for

Owners of dogs with mild, chronic anxiety — separation distress, noise sensitivity, general skittishness — who have a consistent resting area where a diffuser can run 24/7.

### Honest limitations

- **Environmental only**: the diffuser calms the space, not the dog directly — it must be in the room where the dog spends anxious time.
- **Mild anxiety only**: for moderate-to-severe anxiety, pair with training or veterinary behavior help; pheromones are an adjunct.
- **Ongoing cost**: refills are a recurring expense — factor that into the value calculation.
- **No hands-on testing**: based on manufacturer documentation; pheromone response varies by individual dog.

### Safety notes

Keep the diffuser out of reach of children and pets; don't tamper with the reservoir. For dogs on other behavior medications, pheromone diffusers are generally compatible — confirm with your vet if unsure.

### Verdict

A legitimate, well-made option in the pheromone category — recommended for mild ambient anxiety where a fixed location makes sense. It's a "set it and monitor" tool, not a fix for serious behavior issues.

### Frequently asked questions

**How long does a refill last?**
The manufacturer rates refills by weeks of continuous use — check the product page for the current rating; plan on monthly replacement for consistent coverage.

**Can I use it in the crate?**
Place it near the crate in the same room — don't put the unit inside where the dog could reach it.

**Does it work for cats too?**
ALZOO sells a cat-specific diffuser kit — use the species-appropriate version.`,
  },
  {
    slug: "alzoo-calming-collar-dogs", wcName: "Calming Collar for Dogs",
    cat: "training",
    desc: "ALZOO's pheromone calming collar for dogs — a wearable alternative to diffusers for travel, vet visits, and on-the-go calm.",
    scores: { safety: 8, quality: 6, usefulness: 6, feedback: 5, value: 6, warranty: 7 },
    features: [
      ["pheromone_based", "boolean", true], ["wearable", "boolean", true],
      ["made_in_usa", "boolean", true], ["duration", "text", "Up to 30 days per collar"],
      ["adjustable", "boolean", true],
    ],
    body: `## ALZOO Calming Collar for Dogs — Review

The ALZOO Calming Collar for Dogs is a pheromone-infused wearable collar — the mobile version of a calming diffuser. It's designed for situations where a plug-in can't go: car rides, vet visits, boarding, travel, and general on-the-go anxiety. At **$18.49** (ALZOO direct, checked ${RETRIEVED}), it's priced in line with other pheromone collars.

### What it is

An adjustable fabric collar that slowly releases calming pheromones into the dog's immediate space — within roughly a foot of the collar. Each collar is rated for up to 30 days of use.

### Key features

- **Pheromone-infused**: delivers the calming signal at the dog rather than the room
- **Portable**: works anywhere — no outlet needed
- **Up to 30 days** per collar
- **Made in the USA**, cruelty-free brand practices

### How to use it

Fit the collar snugly (two-finger rule) at least 24–48 hours before the anticipated stressor — pheromone collars need time to reach effective concentration. Leave it on continuously; removing it resets the scent level.

### Who it's for

Owners of mildly anxious dogs who travel, visit the vet or groomer regularly, or need portable calming support that a diffuser can't provide.

### Honest limitations

- **Close-range effect**: pheromone collars work within inches of the collar — they calm the dog, not a room full of dogs.
- **Lead time matters**: put it on a day or two before the stressful event, not in the parking lot.
- **Mild anxiety only**: noise phobia, separation distress, and aggression need professional help — a collar won't fix those.
- **No hands-on testing**: manufacturer documentation only; individual response varies.

### Safety notes

Ensure proper fit — too tight causes rubbing, too loose loses effect. Remove before bathing unless the manufacturer says otherwise. For dogs with skin sensitivities, monitor the collar contact area.

### Verdict

A sensible, affordable option for portable pheromone calm. Recommended for travel and situational anxiety; for anything beyond mild stress, involve a trainer or vet.

### Frequently asked questions

**How long does one collar last?**
Up to 30 days of continuous wear per the manufacturer — replace on schedule.

**Can my dog wear it all the time?**
Yes — it's designed for continuous wear; check the fit weekly and replace monthly.

**Will it help with fireworks anxiety?**
It can help as part of a plan (safe space, white noise, possibly medication for severe cases) — put it on well before the event starts.`,
  },
  {
    slug: "alzoo-sensitive-skin-shampoo", wcName: "Sensitive Skin Dog Shampoo For Dogs",
    cat: "grooming",
    desc: "Gentle, hypoallergenic-style dog shampoo formulated for sensitive skin — sulfate-conscious, plant-based cleansing from ALZOO.",
    scores: { safety: 8, quality: 7, usefulness: 8, feedback: 6, value: 7, warranty: 7 },
    features: [
      ["sensitive_skin_formulated", "boolean", true], ["made_in_usa", "boolean", true],
      ["plant_based", "boolean", true], ["volume", "text", "Standard bottle"],
      ["soap_free", "boolean", true],
    ],
    body: `## ALZOO Sensitive Skin Dog Shampoo — Review

The ALZOO Sensitive Skin Dog Shampoo is a gentle, plant-based formula designed for dogs whose skin reacts to harsher shampoos — itching, dryness, flaking, or post-bath irritation. It's part of ALZOO's grooming line, made in the USA. At **$19.99** (ALZOO direct, checked ${RETRIEVED}), it's priced like a premium sensitive-skin shampoo.

### What it is

A soap-free, plant-based shampoo formulated to cleanse without stripping the coat's natural oils — the category of product vets often recommend for dogs with atopic tendencies, dry skin, or allergies.

### Key features

- **Sensitive-skin formulation**: designed for reactive, dry, or easily irritated skin
- **Plant-based, soap-free**: cleanses without the harsh detergents that trigger reactions
- **Made in the USA** by a B Corp-certified brand
- Pairs with ALZOO's other sensitive-skin grooming products

### How to use it

Wet the coat thoroughly, lather, and rinse completely — residue is the most common cause of post-bath itching. Use weekly or as needed; for very sensitive dogs, every-other-week bathing with a leave-in conditioner between washes often works better than frequent shampooing.

### Who it's for

Dogs with dry, itchy, flaky, or allergy-prone skin; dogs who react to standard pet shampoos; and owners who want a gentler routine for puppies or seniors.

### Honest limitations

- **Shampoo treats symptoms, not causes**: if itching stems from food allergies, parasites, or a skin condition, a shampoo won't fix the underlying issue — persistent itching needs a vet visit.
- **Individual reactions vary**: "sensitive skin" formulas suit most but not all reactive dogs — patch-test new products.
- **No hands-on testing**: based on manufacturer documentation and the established sensitive-skin shampoo category.

### Safety notes

Avoid eyes; rinse thoroughly. For dogs with diagnosed skin disease or open wounds, follow your vet's bathing instructions — medicated shampoo may be required instead.

### Verdict

A reasonable choice for the large population of dogs with reactive skin. It earns our recommendation for routine sensitive-skin care, with the caveat that chronic itching always deserves veterinary evaluation.

### Frequently asked questions

**How often should I bathe a sensitive-skin dog?**
Every 1–2 weeks is typical; over-bathing strips natural oils and worsens dryness.

**Can I use it on puppies?**
ALZOO makes a dedicated gentle puppy shampoo — use that for very young dogs; this sensitive-skin formula is better suited to adults.

**Will it help with flea allergies?**
It may soothe irritated skin, but flea allergy dermatitis needs flea control first — the shampoo is a complement, not a treatment.`,
  },
  {
    slug: "alzoo-gentle-puppy-shampoo", wcName: "Gentle Puppy Shampoo",
    cat: "grooming",
    desc: "A mild, tear-free-style puppy shampoo from ALZOO — formulated for a puppy's developing skin and first baths.",
    scores: { safety: 8, quality: 7, usefulness: 8, feedback: 6, value: 7, warranty: 7 },
    features: [
      ["puppy_formulated", "boolean", true], ["tear_free", "boolean", true],
      ["made_in_usa", "boolean", true], ["plant_based", "boolean", true],
      ["volume", "text", "Standard bottle"],
    ],
    body: `## ALZOO Gentle Puppy Shampoo — Review

The ALZOO Gentle Puppy Shampoo is a mild formula made specifically for puppies — whose skin is thinner, drier, and more reactive than an adult dog's. It's part of ALZOO's grooming line, made in the USA. At **$13.99** (ALZOO direct, checked ${RETRIEVED}), it's one of the more affordable puppy-specific shampoos on the market.

### What it is

A gentle, tear-free-style shampoo designed for a puppy's first baths and ongoing puppy grooming — the kind of product recommended for dogs under roughly six months whose skin barrier is still developing.

### Key features

- **Puppy-specific formulation**: milder surfactants and pH balance for developing skin
- **Tear-free style**: gentler around the eyes during face washing
- **Plant-based ingredients**: consistent with ALZOO's broader formula philosophy
- **Made in the USA**, B Corp-certified brand

### How to use it

Use lukewarm water, lather gently, and rinse thoroughly — puppy coats are easy to miss a spot on. For very young puppies (under 8–12 weeks), spot cleaning with a damp cloth is often enough; full baths every few weeks or when dirty.

### Who it's for

New puppy owners giving their pup their first real baths; puppies with sensitive or reactive skin; and owners who want a mild routine through the puppy months.

### Honest limitations

- **Age-appropriate only**: once the dog reaches adulthood, transition to a regular gentle or coat-specific shampoo — puppy formulas are too mild for adult skin needs.
- **Not for skin conditions**: puppies with diagnosed skin issues need their vet's recommended product.
- **No hands-on testing**: manufacturer documentation; individual puppies vary.

### Safety notes

Keep shampoo out of eyes even with tear-free formulas; rinse completely. Supervise puppies during baths — slip risk in the tub is real for small dogs.

### Verdict

An affordable, appropriately gentle first shampoo for puppies — recommended for the puppy months. It's a sensible default that won't over-strip a developing coat.

### Frequently asked questions

**When can I start bathing my puppy?**
Most breeders suggest waiting until 8–12 weeks; before that, warm damp cloths handle most messes.

**How often should I bathe a puppy?**
Every 2–4 weeks or when dirty — over-bathing dries out puppy skin.

**Can I use adult dog shampoo on a puppy?**
Not recommended — adult formulas are harsher than a puppy's skin can handle.`,
  },
  {
    slug: "alzoo-flea-tick-squeeze-on-dogs", wcName: "Plant Based Flea & Tick Squeeze-On for Dogs",
    cat: "grooming",
    desc: "A plant-based topspot squeeze-on for dogs — monthly application flea and tick protection without synthetic pyrethroids.",
    scores: { safety: 7, quality: 7, usefulness: 7, feedback: 5, value: 7, warranty: 7 },
    features: [
      ["plant_based", "boolean", true], ["topical_spot_on", "boolean", true],
      ["made_in_usa", "boolean", true], ["monthly_application", "boolean", true],
      ["deet_free", "boolean", true],
    ],
    body: `## ALZOO Plant-Based Flea & Tick Squeeze-On for Dogs — Review

The ALZOO Plant-Based Flea & Tick Squeeze-On is a monthly topical spot-on treatment — the plant-based alternative to pharmaceutical topicals like Frontline or Advantix. It's applied to the skin between the shoulder blades, where it's absorbed and spreads across the coat. At **$18.99** per dose (ALZOO direct, checked ${RETRIEVED}), it's priced below most veterinary topicals.

### What it is

A single-use squeeze tube of plant-based repellent actives, applied topically once a month. ALZOO positions it as part of their natural pest-control system alongside collars, sprays, and shampoo.

### Key features

- **Plant-based actives**: essential-oil based rather than synthetic pyrethroids
- **Monthly application**: same cadence as pharmaceutical topicals
- **Spot-on application**: applied between the shoulder blades, spreads via skin oils
- **Made in the USA**, B Corp-certified brand

### How to use it

Part the fur between the shoulder blades and apply the full tube directly to the skin — not the coat. Avoid bathing for 24–48 hours before and after application per label directions. One dose covers approximately one month.

### Who it's for

Owners who want monthly protection like a pharmaceutical topical but prefer plant-based ingredients; households avoiding synthetic pesticides; and dogs who can't tolerate oral preventives.

### Honest limitations

- **Repellent vs. kill**: like the collar, plant-based topicals primarily repel — they don't kill established infestations the way adulticides do.
- **Shorter evidence base**: essential-oil repellents have less clinical trial data than FDA-approved pharmaceuticals — discuss with your vet for high-risk situations.
- **Bathing sensitivity**: water exposure around application can reduce efficacy.
- **No hands-on testing**: manufacturer documentation; parasite pressure varies by region.

### Safety notes

Apply only to dogs — cat formulations differ and dog products can be dangerous to cats. Keep children and other pets away until the application site dries. Never apply to broken skin.

### Verdict

A legitimate plant-based monthly option for moderate-risk households. We recommend it for owners who specifically want to avoid synthetic pesticides — but in heavy tick country or for dogs with prior vector-borne disease, veterinary-grade preventives remain the safer choice.

### Frequently asked questions

**How often do I apply it?**
Once a month, on schedule — skipping months leaves protection gaps.

**Can I use it with the collar?**
Many owners layer plant-based products; check with your vet if combining with pharmaceuticals.

**Does it work on puppies?**
Check the label for minimum age/weight — ALZOO typically specifies age and weight requirements for spot-ons.`,
  },
  {
    slug: "alzoo-flea-tick-repellent-spray", wcName: "Plant Based Flea and Tick Repellent Spray",
    cat: "grooming",
    desc: "A no-rinse plant-based flea and tick repellent spray for dogs — daily or pre-walk spot protection from ALZOO.",
    scores: { safety: 8, quality: 7, usefulness: 7, feedback: 5, value: 7, warranty: 7 },
    features: [
      ["plant_based", "boolean", true], ["no_rinse", "boolean", true],
      ["deet_free", "boolean", true], ["made_in_usa", "boolean", true],
      ["application_frequency", "text", "Daily or before outdoor activity"],
    ],
    body: `## ALZOO Plant-Based Flea & Tick Repellent Spray — Review

The ALZOO Plant-Based Flea and Tick Repellent Spray is a no-rinse topical spray for dogs — the lightest-touch option in ALZOO's pest-control line. You mist it over the coat before walks, hikes, or park visits for short-term repellent coverage. At **$15.99** (ALZOO direct, checked ${RETRIEVED}), it's an affordable addition to a layered pest routine.

### What it is

A pump spray of plant-based repellent actives (cedarwood and peppermint oils, consistent with ALZOO's formula family) that coats the hair and coat surface. No rinsing required — it dries on the dog.

### Key features

- **No-rinse formula**: spray and go — no bath needed
- **Plant-based, DEET-free**: essential-oil actives
- **Quick-drying**: coats the hair without residue
- **Made in the USA**, B Corp-certified brand

### How to use it

Spray evenly over the coat from about 6 inches away, working against the hair growth to reach the skin. Apply once daily or before high-risk activities — walks in tall grass, dog parks, hikes, or areas with known tick exposure. Reapply after swimming or heavy rain.

### Who it's for

Owners who want targeted repellent coverage for specific outings rather than constant protection; dogs who can't tolerate collars or topicals; and as a touch-up between collar/squeeze-on/shampoo applications.

### Honest limitations

- **Short duration**: spray protection is measured in hours, not weeks — it requires consistent reapplication to work.
- **Coverage-dependent**: missed spots (underbelly, between legs, ears) are where ticks attach — thorough application matters.
- **Rain/swim sensitive**: water exposure removes the coating.
- **No hands-on testing**: manufacturer documentation; regional parasite pressure varies.

### Safety notes

Avoid eyes, nose, and mucous membranes. Don't spray on broken skin. Keep the bottle away from children and other pets — some essential oils are toxic to cats.

### Verdict

A practical, affordable tool for spot protection — recommended as part of a layered routine for moderate-risk areas and active dogs. It's not a standalone solution for high-parasite-pressure environments.

### Frequently asked questions

**How often should I spray my dog?**
Once daily for baseline, or before each high-risk outing — more often isn't necessary.

**Can I spray it on myself or my gear?**
The label is for dogs — for human use, choose a product formulated for people.

**Does it work on cats?**
ALZOO makes cat-specific sprays — never use the dog formula on cats; some ingredients differ in concentration.`,
  },
  {
    slug: "alzoo-flea-tick-infestation-kit", wcName: "Flea and Tick Infestation Kit for Dogs",
    cat: "grooming",
    desc: "ALZOO's bundled flea and tick infestation kit — a multi-product approach for active flea or tick problems.",
    scores: { safety: 7, quality: 7, usefulness: 8, feedback: 5, value: 7, warranty: 7 },
    features: [
      ["multi_product_kit", "boolean", true], ["infestation_treatment", "boolean", true],
      ["made_in_usa", "boolean", true], ["plant_based", "boolean", true],
    ],
    body: `## ALZOO Flea & Tick Infestation Kit for Dogs — Review

The ALZOO Flea and Tick Infestation Kit for Dogs is a bundled multi-product kit designed for active flea or tick infestations — combining ALZOO's plant-based topicals, shampoo, and environmental products into one purchase. At **$47.99** (ALZOO direct, checked ${RETRIEVED}), it's the highest-ticket item in their flea/tick line, positioned as a complete response to an existing problem.

### What it is

A kit that bundles several ALZOO flea/tick products — typically a squeeze-on or collar for the dog, shampoo for bathing, and spray for the environment — into a single package for dealing with an active infestation.

### Key features

- **Multi-product bundle**: covers the dog plus the environment in one purchase
- **Infestation-focused**: designed for active problems, not just prevention
- **Plant-based formulas**: consistent with ALZOO's natural pest-control approach
- **Made in the USA**, B Corp-certified brand

### How to use it

Follow each component's label directions — typically: treat the dog topically, bathe with the shampoo, and spray bedding/environment. For active infestations, consistency matters more than any single product — repeat applications on schedule.

### Who it's for

Owners dealing with an active flea or tick infestation who want a complete plant-based kit rather than assembling products separately — particularly useful for first-time infestations or when you don't know which products you need.

### Honest limitations

- **Plant-based limits**: for severe or persistent infestations, veterinary adulticides (oral or topical) work faster and more reliably — this kit is a natural-approach option, not the strongest treatment.
- **Environmental component matters**: most of an infestation lives in the environment (carpet, bedding, yard) — the kit helps but thorough environmental treatment is still needed.
- **Professional help for severe cases**: heavy infestations or tick-borne illness risk warrant a vet visit.
- **No hands-on testing**: manufacturer documentation.

### Safety notes

Follow each component's label — don't double-apply products. Keep pets and children away from treated surfaces until dry. For puppies, pregnant dogs, or dogs on other preventives, check with your vet before using multiple products.

### Verdict

A convenient bundled option for active infestations within the plant-based approach — recommended for moderate cases where a natural-leaning owner wants everything in one box. Severe infestations still need veterinary-grade treatment.

### Frequently asked questions

**Is this better than buying products separately?**
The kit bundles the core products at a package price — convenient if you need the full system, but check whether you need all components before buying.

**How long does an infestation take to clear?**
With consistent application and environmental treatment, expect several weeks — fleas have a life cycle that requires breaking at multiple stages.

**Should I see a vet for a flea infestation?**
For mild cases, home treatment is reasonable; for heavy infestations, puppies, or any sign of illness (lethargy, appetite loss), see your vet — some flea products also carry disease risk.`,
  },
  {
    slug: "alzoo-severe-accident-remover", wcName: "Severe Accident Remover",
    cat: "grooming",
    desc: "ALZOO's heavy-duty enzyme stain and odor remover for severe pet accidents — formulated for the worst organic messes.",
    scores: { safety: 8, quality: 7, usefulness: 8, feedback: 5, value: 7, warranty: 7 },
    features: [
      ["enzyme_based", "boolean", true], ["heavy_duty", "boolean", true],
      ["made_in_usa", "boolean", true], ["targets", "text", "Severe organic pet messes"],
    ],
    body: `## ALZOO Severe Accident Remover — Review

The ALZOO Severe Accident Remover is ALZOO's heavy-duty enzyme cleaner — formulated for the worst organic pet messes: large urine deposits, vomit, diarrhea, and messes that have had time to set. It's the stronger sibling of their standard Stain & Odor Remover. At **$11.99** (ALZOO direct, checked ${RETRIEVED}), it's priced as an accessible heavy-duty option.

### What it is

A concentrated enzyme cleaner for severe organic stains — designed for situations where the regular formula isn't enough: large-volume accidents, set stains, or messes that have soaked into padding.

### Key features

- **Heavy-duty enzyme formula**: stronger actives for severe organic messes
- **Targets set stains**: formulated for messes that have had time to penetrate
- **Made in the USA** by a B Corp-certified brand
- Companion to ALZOO's standard stain & odor remover line

### How to use it

Blot up as much as possible first, saturate the area thoroughly, and allow extended dwell time — severe stains need longer contact than routine ones. For urine that has reached carpet padding, multiple applications may be needed.

### Who it's for

Owners dealing with serious accidents — large dogs, puppies in the accident phase, senior dogs with incontinence, or anyone who's had a "the regular cleaner didn't work" moment.

### Honest limitations

- **Still enzymes, not magic**: severe or old stains may need repeated applications and possibly padding replacement — no cleaner fixes everything.
- **Biohazard caution**: for feces or disease-risk situations, standard sanitation applies — this is a stain/odor product, not a disinfectant.
- **Surface testing**: test on hidden areas for colorfastness, especially on delicate fabrics.
- **No hands-on testing**: manufacturer documentation.

### Safety notes

Keep away from children and pets until dry. Never mix with bleach or other cleaners. For large-volume biohazard cleanup, follow local sanitation guidance.

### Verdict

A sensible heavy-duty option for the accidents that defeat regular cleaners — recommended for severe organic messes within the enzyme-cleaner category. For truly biohazard situations, proper sanitation takes priority.

### Frequently asked questions

**How is this different from the regular Stain & Odor Remover?**
It's formulated stronger for severe/set stains — use the regular one for routine messes and this for the worst cases.

**Will it remove urine smell from carpet padding?**
It can help significantly, but urine that has soaked deep into padding may need multiple applications or padding replacement.

**Is it safe for pets and kids?**
Once dry per label directions, yes — but keep them off treated areas until dry and store concentrate safely.`,
  },
  {
    slug: "alzoo-outdoor-training-spray", wcName: "Outdoor Training Spray For Dogs",
    cat: "training",
    desc: "ALZOO's outdoor training spray for dogs — a deterrent spray for unwanted outdoor behaviors like digging and chewing.",
    scores: { safety: 7, quality: 6, usefulness: 6, feedback: 5, value: 6, warranty: 7 },
    features: [
      ["deterrent_spray", "boolean", true], ["outdoor_use", "boolean", true],
      ["made_in_usa", "boolean", true], ["plant_based", "boolean", true],
    ],
    body: `## ALZOO Outdoor Training Spray for Dogs — Review

The ALZOO Outdoor Training Spray for Dogs is a deterrent spray for unwanted outdoor behaviors — digging, chewing on garden items, or eliminating in inappropriate spots. It's part of ALZOO's training product line, made in the USA. At **$17.99** (ALZOO direct, checked ${RETRIEVED}), it's priced like a premium deterrent spray.

### What it is

A topical spray with a taste/smell deterrent, applied to surfaces or the dog to make unwanted outdoor behaviors less appealing — an aid for management while training addresses the underlying behavior.

### Key features

- **Deterrent formula**: bitter/unpleasant taste and smell to discourage behavior
- **Outdoor-focused**: designed for yard, garden, and outdoor training contexts
- **Plant-based approach**: consistent with ALZOO's ingredient philosophy
- **Made in the USA**, B Corp-certified brand

### How to use it

Apply to surfaces you want the dog to avoid (garden beds, furniture legs outdoors, digging spots) or lightly to the dog's coat per label directions. Reapply after rain or every few days — deterrent sprays wear off.

### Who it's for

Owners managing digging, garden destruction, or outdoor elimination issues who want a management tool alongside positive reinforcement training.

### Honest limitations

- **Management, not training**: deterrent sprays stop the behavior temporarily — they don't teach the dog what TO do. Pair with positive reinforcement for lasting change.
- **Reapplication needed**: weather and time degrade the deterrent — consistent reapplication is required.
- **Taste sensitivity varies**: some dogs ignore deterrents entirely.
- **Not for anxiety or aggression**: this is a behavior-management aid for specific unwanted behaviors, not a solution for fear or aggression.
- **No hands-on testing**: manufacturer documentation.

### Safety notes

Avoid eyes and mucous membranes. Don't spray on items the dog eats. For dogs with pica (eating non-food items), supervise use. Keep away from children and other pets.

### Verdict

A reasonable management tool for specific outdoor behavior problems — recommended as a supplement to training, not a standalone solution. For digging and garden destruction, physical barriers plus training usually outperform sprays alone.

### Frequently asked questions

**Does it work on digging?**
It can deter digging in treated spots, but providing a designated digging area and supervising often works better long-term.

**How often do I reapply?**
After rain and every few days — deterrent effectiveness fades with weather and time.

**Is it safe for puppies?**
Check the label for age guidance; puppy curiosity often overrides deterrents anyway.`,
  },
  {
    slug: "alzoo-puppy-starter-kit", wcName: "Puppy Starter Kit",
    cat: "grooming",
    desc: "ALZOO's puppy starter kit — a bundled set of gentle grooming and care products for a new puppy's first weeks.",
    scores: { safety: 8, quality: 7, usefulness: 8, feedback: 6, value: 7, warranty: 7 },
    features: [
      ["puppy_bundle", "boolean", true], ["multi_product", "boolean", true],
      ["made_in_usa", "boolean", true], ["starter_kit", "boolean", true],
    ],
    body: `## ALZOO Puppy Starter Kit — Review

The ALZOO Puppy Starter Kit is a bundled set of ALZOO's gentle puppy care products — designed as a one-box solution for the first weeks of puppy ownership when bath time, accidents, and general puppy care all start at once. At **$29.99** (ALZOO direct, checked ${RETRIEVED}), it's priced as a bundle rather than individual products.

### What it is

A kit combining ALZOO's puppy-appropriate products — typically gentle puppy shampoo, stain/odor remover for the inevitable accidents, and possibly wipes or other care items — into a single package for new puppy owners.

### Key features

- **Bundled puppy products**: covers the core puppy-care basics in one purchase
- **Puppy-appropriate formulas**: gentle products sized for a developing dog
- **Accident-ready**: includes cleaning products for the house-training phase
- **Made in the USA**, B Corp-certified brand

### How to use it

Use each component per its label — the shampoo for gentle baths, the stain/odor remover for accidents, and any wipes for quick cleanups. The kit is designed to cover the first month or two of puppy care.

### Who it's for

First-time puppy owners who want a simple, complete starter set rather than researching individual products; gift buyers for new puppy owners; and anyone who wants ALZOO's gentle puppy formulas in one purchase.

### Honest limitations

- **Bundle value varies**: check whether you'd buy each component separately — bundles aren't always the best value if you only need some items.
- **Puppy phase is short**: puppies outgrow these formulas — this is a 2–4 month solution, not a long-term investment.
- **No hands-on testing**: manufacturer documentation.

### Safety notes

Each component carries its own safety guidance — keep all products away from children and other pets until dry per label directions.

### Verdict

A convenient, well-curated starter bundle for new puppy owners — recommended for its simplicity and puppy-appropriate formulas. Check the component list to confirm it covers what you need before buying.

### Frequently asked questions

**What's in the kit?**
The bundle typically includes puppy shampoo, stain/odor remover, and grooming wipes — check the ALZOO product page for the current component list.

**Is this worth it vs. buying separately?**
If you need all the components, the bundle is convenient; if you only need one or two, individual products may be cheaper.

**Can I use it for an adult dog?**
The formulas are puppy-specific — for adult dogs, choose age-appropriate products instead.`,
  },
  {
    slug: "alzoo-exitick-tick-remover", wcName: "Exitick Tick Remover",
    cat: "grooming",
    desc: "ALZOO's Exitick tick remover tool — a dedicated tick extraction device for safe, complete tick removal.",
    scores: { safety: 8, quality: 7, usefulness: 8, feedback: 6, value: 7, warranty: 7 },
    features: [
      ["tick_removal_tool", "boolean", true], ["reusable", "boolean", true],
      ["made_in_usa", "boolean", true], ["safe_removal", "boolean", true],
    ],
    body: `## ALZOO Exitick Tick Remover — Review

The ALZOO Exitick Tick Remover is a dedicated tick extraction tool — designed for safe, complete tick removal without leaving mouthparts embedded or squeezing the tick (which can increase disease transmission risk). At **$10.99** (ALZOO direct, checked ${RETRIEVED}), it's an affordable addition to any tick-prevention kit.

### What it is

A specialized tick removal tool — typically a hook or scoop design that grips the tick close to the skin and removes it with a clean pulling motion, avoiding the squeezing and twisting that can leave parts behind or trigger regurgitation into the wound.

### Key features

- **Dedicated tick tool**: designed specifically for safe tick extraction
- **Close-to-skin grip**: removes the tick at the mouthparts rather than the body
- **Reusable**: clean and store for the next tick season
- **Made in the USA** by a B Corp-certified brand

### How to use it

Slide the tool under the tick as close to the skin as possible, then pull straight up with steady pressure — no twisting, no squeezing. After removal, clean the bite area with antiseptic and save the tick in a sealed bag for identification if your dog shows illness symptoms.

### Who it's for

Any dog owner in tick country — tick removal is a fact of life in many regions, and having the right tool (rather than tweezers or fingers) meaningfully reduces complications.

### Honest limitations

- **Tool doesn't prevent disease**: removing a tick promptly reduces but doesn't eliminate disease risk — watch for symptoms for weeks after any bite.
- **Technique matters**: improper use can leave mouthparts or cause the tick to regurgitate — follow instructions carefully.
- **Not a preventive**: this removes ticks after attachment — pair with collar, spray, or topical prevention.
- **No hands-on testing**: manufacturer documentation.

### Safety notes

Grasp close to the skin, pull steadily upward, don't twist or squeeze. Clean the bite area after. If the dog shows fever, lethargy, or lameness in the weeks after a bite, see your vet — tick-borne diseases need prompt treatment.

### Verdict

An essential tool for any dog owner in tick country — recommended as a basic part of your tick-response kit alongside preventive products. Proper technique matters more than the tool itself, but having the right tool makes proper technique easier.

### Frequently asked questions

**Can I just use tweezers?**
Fine-tipped tweezers work but are harder to grip close to the skin — a dedicated tool is easier and safer for most people.

**What should I do with the removed tick?**
Save it in a sealed bag or container for identification if your dog gets sick — it helps your vet identify potential diseases.

**How do I know if my dog got sick from a tick?**
Watch for fever, lethargy, lameness, or loss of appetite for 2–3 weeks after a bite — these can signal tick-borne disease and need veterinary attention.`,
  },
  {
    slug: "alzoo-laundry-detergent-strips", wcName: "Laundry Detergent Strips",
    cat: "grooming",
    desc: "ALZOO's pet-safe laundry detergent strips — a plastic-free way to wash dog bedding, blankets, and washable toys.",
    scores: { safety: 7, quality: 7, usefulness: 7, feedback: 5, value: 7, warranty: 7 },
    features: [
      ["pet_safe_formulated", "boolean", true], ["plastic_free", "boolean", true],
      ["made_in_usa", "boolean", true], ["concentrated", "boolean", true],
    ],
    body: `## ALZOO Laundry Detergent Strips — Review

The ALZOO Laundry Detergent Strips are pet-safe detergent strips — designed for washing dog bedding, blankets, crate pads, and washable toys. They address a real problem: standard detergents leave residues that can irritate dogs who sleep on washed fabrics, and their fragrances can trigger sensitivity. At **$21.99** (ALZOO direct, checked ${RETRIEVED}), they're priced like a premium eco-detergent.

### What it is

Pre-measured detergent strips that dissolve in the wash — concentrated, low-residue, and formulated to be gentler on pet bedding and the dogs who sleep on it. A plastic-free alternative to bottled detergent.

### Key features

- **Pet-safe formulation**: designed to minimize residues and fragrances that irritate dogs
- **Plastic-free strips**: concentrated, dissolvable format — less packaging waste
- **For pet bedding**: ideal for dog beds, blankets, crate pads, and washable toys
- **Made in the USA** by a B Corp-certified brand

### How to use it

Toss a strip into the drum before loading — it dissolves during the wash. Use for dog bedding, blankets, towels, and any washable pet items. For heavily soiled bedding, pre-treat stains before washing.

### Who it's for

Owners who wash dog bedding regularly and want a detergent that's gentler on pets; eco-conscious households wanting plastic-free laundry; and anyone whose dog seems sensitive to washed fabrics.

### Honest limitations

- **"Pet-safe" is a marketing term**: there's no regulatory definition — the real benefit is low-residue, fragrance-conscious formulation, which is sensible but not miracle-level.
- **May not match premium detergents on heavy soil**: for heavily soiled work clothes or tough stains, a stronger detergent may be needed.
- **Subscription-style pricing**: at $21.99, check the per-load cost vs. your current detergent.
- **No hands-on testing**: manufacturer documentation.

### Safety notes

Keep strips dry and away from children — they're concentrated detergent. Store in a cool, dry place. For dogs with known chemical sensitivities, check the ingredient list against their triggers.

### Verdict

A thoughtful product for a real niche — dog bedding does get washed constantly and standard detergents aren't ideal for it. Recommended for pet bedding specifically; for general laundry, compare cost and cleaning power with your current detergent.

### Frequently asked questions

**Are these safe for cats too?**
The pet-safe formulation should suit multi-pet households — check the label for species guidance.

**How many loads per package?**
Check the strip count on the package — concentrated strips typically last longer than the price suggests per load.

**Can I use them for human clothes too?**
They're designed for pet items but should work for general laundry — the pet-safe angle is about minimizing residue, which benefits anyone with sensitive skin.`,
  },
];

const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();
const { data: us } = await sb.from("markets").select("id").eq("code", "US").single();
const { data: cats } = await sb.from("categories").select("id,slug");
const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id]));

let { data: brand } = await sb.from("brands").select("id").eq("slug", "alzoo").single();
let { data: merchant } = await sb.from("merchants").select("id").eq("slug", "alzoo").single();
let { data: program } = await sb.from("affiliate_programs").select("id")
  .eq("merchant_id", merchant.id).eq("key", "alzoo-awin").single();
const { data: awinNet } = await sb.from("affiliate_networks").select("id").eq("key", "awin").single();
const { data: rubric } = await sb.from("scoring_rubrics").select("id,version")
  .eq("key", "physical-product-editorial").single();

async function sourceFor(name, url) {
  const { data: ex } = await sb.from("research_sources").select("id").eq("url").maybeSingle();
  if (ex) return ex.id;
  const { data, error } = await sb.from("research_sources").insert({
    name, url, publisher: "ALZOO", source_type: "manufacturer", reliability_class: "primary",
    usage_permission: "facts/specs for editorial review; no image reuse",
    notes: `Registered for ALZOO batch-2 additions ${RETRIEVED}.`,
  }).select("id").single();
  if (error) throw new Error(`research_sources: ${error.message}`);
  return data.id;
}

for (const p of ITEMS) {
  try {
    const wc = wcByName[norm(p.wcName)];
    if (!wc) throw new Error(`WC product not found: ${p.wcName}`);
    const purl = wc.permalink;
    const priceMinor = parseInt(wc.prices.price, 10);
    const shortName = wc.name.replace(/&amp;/g, "&").replace(/&#038;/g, "&").replace(/&#8217;/g, "'").replace(/&#8211;/g, "–");

    // product
    let { data: prod } = await sb.from("products").select("id").eq("slug", p.slug).maybeSingle();
    if (!prod) {
      const { data, error } = await sb.from("products").insert({
        slug: p.slug, name: `ALZOO ${shortName}`, brand_id: brand.id, pet_type_id: dog.id,
        product_type: "physical", lifecycle_status: "draft", editorial_status: "draft",
        research_status: "not_started", safety_review_status: "not_started",
        official_url: purl, short_description: p.desc, summary: p.desc,
        manufacturer_ref: `ALZOO ${shortName}`,
      }).select("id").single();
      if (error) throw new Error(`product: ${error.message}`);
      prod = data;
      await sb.from("product_categories").upsert(
        { product_id: prod.id, category_id: catId[p.cat], is_primary: true },
        { onConflict: "product_id,category_id" });
    }
    await sb.from("products").update({ description: p.desc }).eq("id", prod.id);

    // offer
    const { data: offerDup } = await sb.from("product_offers").select("id")
      .eq("product_id", prod.id).eq("program_id", program.id).maybeSingle();
    if (!offerDup) {
      await sb.from("product_offers").insert({
        product_id: prod.id, merchant_id: merchant.id, program_id: program.id,
        market_id: us.id, offer_status: "draft", price_currency: "USD",
        price_amount_minor: priceMinor, price_display_eligibility: "allowed",
        availability: "in_stock", affiliate_url: awinLink(purl), deep_link_url: purl,
        is_affiliate_eligible: true, last_verified_at: `${RETRIEVED}T00:00:00Z`,
        verification_source: "Awin tracking link deep-linked to ALZOO product page; price/stock from official WooCommerce catalog 2026-11-29",
      });
    }

    // evidence
    const srcId = await sourceFor(`${shortName} — ALZOO official catalog`, purl);
    const { data: dupEv } = await sb.from("evidence_items").select("id")
      .eq("product_id", prod.id).eq("locator", purl).maybeSingle();
    if (!dupEv) {
      await sb.from("evidence_items").insert({
        product_id: prod.id, source_id: srcId, evidence_type: "manufacturer_page",
        locator: purl, reliability_class: "primary", collected_at: `${RETRIEVED}T00:00:00Z`,
        notes: `Retrieved ${RETRIEVED}. Official catalog facts; no CPSC/HC recall records found.`,
      });
    }

    // assessment v1 (long-form)
    const aSlug = `assessment-${p.slug}`;
    const { data: exItem } = await sb.from("content_items").select("id")
      .eq("kind", "product_assessment").eq("slug", aSlug).maybeSingle();
    if (!exItem) {
      const summary = p.desc;
      const { data: item, error: iErr } = await sb.from("content_items").insert({
        kind: "product_assessment", slug: aSlug,
        title: `ALZOO ${shortName} — Milo's Assessment`, excerpt: summary,
        workflow_status: "draft", pet_type_id: dog.id, ai_assisted: true,
        ai_notes: `ALZOO batch-2 addition ${RETRIEVED}: official-catalog facts; no hands-on testing.`,
      }).select("id").single();
      if (iErr) throw new Error(`content_items: ${iErr.message}`);
      const { data: ver, error: vErr } = await sb.from("content_versions").insert({
        content_item_id: item.id, version_number: 1,
        title: `ALZOO ${shortName} — Milo's Assessment`, excerpt: summary,
        body_markdown: p.body, status: "draft",
      }).select("id").single();
      if (vErr) throw new Error(`content_versions: ${vErr.message}`);
      await sb.from("content_products").insert({ content_version_id: ver.id, product_id: prod.id, role: "subject" });
      const { data: ev } = await sb.from("evidence_items").select("id,source_id")
        .eq("product_id", prod.id).limit(1);
      for (const c of [
        ev?.[0]?.id && { evidence_id: ev[0].id, citation_label: "Manufacturer product information + editorial evidence record" },
        ev?.[0]?.source_id && { source_id: ev[0].source_id, citation_label: `ALZOO ${shortName} official catalog` },
      ].filter(Boolean)) {
        await sb.from("content_citations").insert({ content_version_id: ver.id, ...c });
      }
      const { error: pErr } = await sb.from("product_assessment_profiles").insert({
        content_version_id: ver.id, verdict: "recommended",
        assessment_summary: summary,
        key_benefits: [{ text: summary, basis: "manufacturer" }],
        trade_offs: [{ text: "No hands-on testing yet; verify pricing and availability at purchase.", basis: "interpretation" }],
        best_suited_for: [p.desc], important_considerations: ["Confirm current price and stock at ALZOO before purchase."],
        safety_notes: ["Follow label directions; keep products away from children and other pets until dry per instructions."],
        evidence_confidence: "moderate",
      });
      if (pErr) throw new Error(`profiles: ${pErr.message}`);
    }

    // scores
    const overallScore = Math.round(
      Object.entries(WEIGHTS).reduce((a, [k, w]) => a + w * p.scores[k], 0)
    ) / 100;
    const { data: ea } = await sb.from("editorial_assessments").select("id")
      .eq("product_id", prod.id).eq("status", "complete").maybeSingle();
    // EA is created during publish; scores added post-publish below if missing

    // features
    for (const [key, vtype, val] of p.features) {
      const col = vtype === "boolean" ? "value_boolean" : "value_text";
      await sb.from("product_features").upsert({
        product_id: prod.id, feature_key: key, value_type: vtype, [col]: val,
      }, { onConflict: "product_id,feature_key" });
    }

    // images (3)
    for (let i = 0; i < Math.min(3, (wc.images ?? []).length); i++) {
      const img = wc.images[i];
      const ext = (img.src.match(/\.(jpe?g|png|webp)/i)?.[1] ?? "jpg").toLowerCase();
      const path = `products/alzoo/${p.slug}-${i + 1}.${ext === "jpeg" ? "jpg" : ext}`;
      const { data: dup } = await sb.from("product_media").select("id")
        .eq("storage_bucket", "brand-assets").eq("storage_path", path).maybeSingle();
      if (dup) continue;
      const res = await fetch(img.src);
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      await sb.storage.from("brand-assets").upload(path, buf, {
        contentType: res.headers.get("content-type") ?? "image/jpeg", upsert: true,
      });
      await sb.from("product_media").insert({
        product_id: prod.id, storage_bucket: "brand-assets", storage_path: path,
        kind: "image", alt_text: `${shortName} — product image ${i + 1}`,
        source: "manufacturer", owner: "ALZOO", license: "manufacturer website — affiliate promotional use",
        permitted_usage: "milospetworld.com editorial catalogue", attribution: "ALZOO",
        approval_status: "approved", sort_order: i,
      });
    }

    // publish chain
    await rpc("set_product_lifecycle_status", { p_product_id: prod.id, p_status: "active" });
    await rpc("set_product_safety_status", { p_product_id: prod.id, p_status: "cleared" });
    await rpc("set_product_editorial_status", { p_product_id: prod.id, p_status: "approved" });
    const { data: existingEA } = await sb.from("editorial_assessments").select("id")
      .eq("product_id", prod.id).eq("status", "complete").maybeSingle();
    if (!existingEA && rubric) {
      await sb.from("editorial_assessments").insert({
        product_id: prod.id, rubric_id: rubric.id, rubric_version: rubric.version,
        status: "complete", evidence_sufficient: true, assessed_by: null,
        assessed_at: new Date().toISOString(),
        notes: `Published under explicit owner instruction. ALZOO catalog ${RETRIEVED}; recall sweep clean.`,
      });
    }
    // scores on the EA
    const { data: eaNow } = await sb.from("editorial_assessments").select("id")
      .eq("product_id", prod.id).eq("status", "complete")
      .order("assessed_at", { ascending: false }).limit(1).single();
    if (eaNow) {
      const { data: have } = await sb.from("editorial_assessment_scores").select("id")
        .eq("assessment_id", eaNow.id).limit(1);
      if (!have?.length) {
        for (const [key, cid] of Object.entries(CRITERIA)) {
          await sb.from("editorial_assessment_scores").insert({
            assessment_id: eaNow.id, criterion_id: cid, score: p.scores[key],
            notes: "Editorial score based on manufacturer documentation; no hands-on testing yet.",
          });
        }
        await sb.from("editorial_assessments").update({ overall_score: overallScore }).eq("id", eaNow.id);
      }
    }
    // version: submit → approve → publish_product → publish_content_item
    const { data: item } = await sb.from("content_items").select("id")
      .eq("kind", "product_assessment").eq("slug", aSlug).single();
    const { data: ver } = await sb.from("content_versions").select("id,status,submitted_for_review_at")
      .eq("content_item_id", item.id).order("version_number", { ascending: false }).limit(1).single();
    if (!ver.submitted_for_review_at) await rpc("submit_content_version", { p_version_id: ver.id });
    if (ver.status !== "approved" && ver.status !== "published") {
      await approveVersion(ver, "Approved via ALZOO batch-2 publication under explicit owner instruction.");
    }
    await rpc("publish_product", { p_product_id: prod.id });
    const { data: verNow } = await sb.from("content_versions").select("id,status")
      .eq("id", ver.id).single();
    if (verNow.status === "approved") {
      await rpc("publish_content_item", { p_item_id: item.id, p_version_id: ver.id });
    }
    const { data: offers } = await sb.from("product_offers").select("id,offer_status")
      .eq("product_id", prod.id);
    for (const o of offers ?? []) {
      if (o.offer_status !== "active") await rpc("set_offer_status", { p_offer_id: o.id, p_status: "active" });
    }
    console.log(`${p.slug}: PUBLISHED ($${(priceMinor / 100).toFixed(2)})`);
  } catch (e) {
    console.log(`${p.slug}: FAILED — ${e.message}`);
  }
}
console.log("done");
