// New buying_guide / educational_guide DRAFTS (Sprint §3). Distinct topics not
// covered by existing guides or the new comparisons. Drafts only — editorial
// review required before publication. Idempotent by slug.
// Run: node scripts/draft-guides-batch2.mjs [--dry-run]
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);
const DRY = process.argv.includes("--dry-run");
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();

const GUIDES = [
  {
    kind: "buying_guide",
    slug: "best-toys-for-heavy-chewers",
    title: "Best Toys for Heavy Chewers: What Actually Survives",
    excerpt: "No toy is indestructible — but the right materials and sizing make a real difference for dogs that destroy everything.",
    body: `## What "heavy chewer" really means

Heavy chewers fall into two groups: **power chewers** (destroy by compression — labs, pit bulls, Malinois) and **destroyers** (rip and tear — many herding and terrier breeds). The right toy differs: power chewers need thick, solid rubber; destroyers need fewer seams, no plush, and no squeakers they can reach.

## Materials that hold up

- **Natural rubber** (KONG Classic, West Paw Zogoflex) — the benchmark for a reason. One-piece construction with no seams to exploit.
- **Nylon and thermoplastic** — durable but can damage teeth if a dog is an aggressive chewer; better for fetch-and-carry dogs.
- **Rope toys** — good for tug and dental benefits, but fibres can be ingested; supervise and replace when frayed.
- **Avoid**: plush with stuffing, latex, thin vinyl, and anything with small parts a determined dog can reach.

## Sizing is safety

The most common heavy-chewer toy failure isn't material — it's **wrong size**. A toy small enough to fit entirely in the mouth is a choking hazard. Follow the manufacturer's weight chart and when between sizes, **size up**.

## Rotation strategy

Even durable toys last longer with rotation — 3–4 toys in play, rest in a box. Novelty reduces fixation on any single toy and extends life across the board.

## Honest expectations

Budget for replacement. The goal isn't a toy that survives forever — it's toys that survive *long enough* to be worth the price, and dogs engaged rather than destructive. Supervise play and inspect weekly; discard at the first sign of chunking.

*See our [KONG Classic vs West Paw Toppl comparison](/compare/kong-classic-vs-west-paw-toppl) for two of the strongest options head-to-head.*`,
  },
  {
    kind: "buying_guide",
    slug: "best-harnesses-for-large-dogs",
    title: "Best Harnesses for Large Dogs: Fit, Strength and Control",
    excerpt: "Large dogs generate serious force — the harness needs to fit, distribute pressure and actually stay on. Here's what to look for at 50+ lbs.",
    body: `## Why large dogs need different harnesses

At 50+ lbs, a dog pulling at a walk generates real force — a poorly fitted harness slips, chafes or concentrates pressure on the throat. Large-breed harnesses need wider straps, higher weight-rated hardware and more adjustment points.

## What to look for

- **Multiple adjustment points** — neck, chest and girth, so you can dial in fit on deep-chested and barrel-chested breeds alike.
- **Wide, padded straps** — narrow straps dig into shoulders on big dogs; padding distributes load.
- **Heavy-duty hardware** — metal D-rings and buckles rated well above your dog's weight.
- **Front-clip option** — for pullers, a front attachment gives you steering control without choke risk.
- **Reflective trim** — large dogs often walk early mornings and evenings.

## Fit checklist

You should fit **two fingers** under any strap. The harness shouldn't shift sideways when your dog pulls, and the chest piece should sit behind the front legs without restricting shoulder movement. Walk-test it: if it rides up toward the neck or chafes the armpits, adjust or size differently.

## Training still matters

A harness manages pulling; it doesn't fix it. Pair any harness with reward-based loose-leash training — equipment alone teaches dogs to pull *harder* against resistance.

*Our [harness comparison](/compare/best-dog-harnesses-compared) covers the top options across sizes.*`,
  },
  {
    kind: "buying_guide",
    slug: "best-harnesses-for-puppies",
    title: "Best Harnesses for Puppies: Safe Starts for Small Bodies",
    excerpt: "Puppies grow fast and pull harder than their size suggests — here's how to pick a harness that fits now and adjusts as they grow.",
    body: `## Start harnesses early

Getting a puppy used to wearing a harness before formal leash training prevents future resistance — five minutes of wear-plus-treats daily builds positive associations long before walks matter.

## What puppies need

- **Lightweight construction** — heavy hardware overwhelms small bodies and throws off balance.
- **Maximum adjustability** — puppies outgrow sizes in weeks; adjustable chest and girth straps extend usable life.
- **Soft, flexible material** — mesh or lightly padded nylon moves with a growing body without rubbing.
- **Front-clip option** — puppies pull instinctively; front attachment gently redirects without choking.
- **No heavy metal** — D-rings should be appropriately sized; oversized hardware is a hazard for tiny mouths.

## Sizing strategy

Measure your puppy's **current** girth — not projected adult size — and choose a harness adjustable down to it. Many puppy harnesses fit a wide range via multiple adjustment points. Re-check fit weekly during rapid growth phases.

## Transitioning to adult gear

Most puppies move to adult sizing by 6–12 months depending on breed. The same fitting rules apply — two fingers under straps, no riding up, free shoulder movement.

*See our [no-pull harness guide](/guides/how-to-choose-a-no-pull-dog-harness) for deeper fitting and training detail.*`,
  },
  {
    kind: "buying_guide",
    slug: "best-travel-gear-for-dogs",
    title: "Dog Travel Essentials: Car Safety, Water and Cleanup",
    excerpt: "Road trips with dogs go smoothly when the gear is planned — restraint, hydration, cleanup and comfort, ranked by actual necessity.",
    body: `## The non-negotiables

**Restraint first** — a crash-tested crate or harness-tether is the single most important travel item. An unrestrained dog is a projectile in any collision and a dangerous distraction every trip. See our [car safety guide](/journal/car-safety-for-dogs) for the full breakdown.

**Water** — collapsible bowls and a dedicated travel bottle prevent dehydration on long drives. Offer water at every stop; dogs dehydrate faster than humans.

**Cleanup kit** — waste bags, a dedicated towel for post-beach mud, and a small first-aid kit (gauze, antiseptic, tweezers) cover 90% of travel incidents.

## Comfort and enrichment

- **Familiar bedding** — a worn blanket or crate mat carries home scent and calms motion-sick or anxious travelers.
- **Chew or lick toy** — a frozen kong or durable chew occupies the "boredom window" that triggers window-licking and barking.
- **Window shade** — for sunny routes, a sunshade reduces heat stress on parked or slow-moving legs.

## Health and logistics

- **Motion sickness** — withhold food 3–4 hours before travel; ask your vet about medication for chronic cases.
- **ID and records** — current tags, microchip details and a photo of your dog in case of separation.
- **Rest stops every 2–3 hours** — bathroom, water, movement.

*Travel gear is only as good as the restraint underneath it — sort safety before comfort.*`,
  },
  {
    kind: "buying_guide",
    slug: "grooming-tools-for-long-haired-dogs",
    title: "Grooming Tools for Long-Haired Dogs: The Complete Kit",
    excerpt: "Long coats need more than a brush — here's the tool kit that prevents mats, manages shedding and keeps grooming sessions short.",
    body: `## The core kit

- **Slicker brush** — daily de-matting and topcoat work; look for self-cleaning versions for heavy shedding.
- **Pin brush** — follows the slicker for finishing; longer pins reach through topcoat to undercoat.
- **Undercoat rake** — essential for double-coated breeds (Husky, Golden, Aussie) during shedding season.
- **Comb** — a wide-tooth metal comb finds mats the brushes miss; check behind ears, armpits and breeches weekly.
- **Mat splitter or detangling spray** — for the mats that form anyway; work small sections, never yank.

## Bath-day tools

- **High-velocity dryer** — long coats hold moisture deep in the undercoat; air-drying invites hot spots and mats. A forced-air dryer is the single biggest upgrade for home grooming.
- **Grooming table or harness** — secure footing prevents struggling; non-slip matting helps on floors.
- **Blunt-tip scissors** — for sanitary trims and feathering; never pointed scissors near skin.

## When to see a professional

Puppy coats (transitioning to adult coat around 4–12 months), severely matted coats, and breed-specific cuts (Poodle, Doodle) are worth professional grooming — the cost of fixing a bad home trim exceeds the groomer fee. Regular 6–8 week appointments maintain the coat between home sessions.

*Our [grooming tools guide](/guides/essential-dog-grooming-tools-for-home-use) covers the essentials in more depth.*`,
  },
  {
    kind: "buying_guide",
    slug: "best-online-puppy-training-programs",
    title: "Best Online Puppy Training Programs: Foundations First",
    excerpt: "Puppyhood is the highest-leverage training window — here's what separates a real puppy curriculum from generic adult content repackaged.",
    body: `## What a real puppy program covers

The first 16 weeks are the critical socialisation window — good programs front-load **handling, surfaces, sounds and people/dog exposure** before teaching commands. Look for structured modules on:

- Potty training schedules (not just "take them out")
- Bite inhibition and mouthing
- Crate and alone-time foundations
- Name recognition, attention, sit/stay foundations
- Socialisation checklists by week

## Red flags in puppy programs

- **Adult-only content** — a course that starts at "heel" without covering potty or biting misses the window entirely.
- **Puppy mill or volume-bred assumptions** — programs written for pet-store puppies may skip health and temperment caveats rescue puppies need.
- **No live support** — puppies plateau fast; Q&A access or community matters more than video count.

## Format considerations

Self-paced video libraries suit busy owners; cohort-based programs with deadlines suit those who need accountability. Price typically runs $20–$300 — the expensive tier usually buys instructor access and certificates, not better information.

## Vet behaviorist angle

For puppies with fear periods, resource guarding or extreme reactivity, a program is a supplement — not a substitute for professional intervention. See our [online training program guide](/guides/how-to-choose-an-online-dog-training-program) for the full selection framework.

*Puppy classes (in-person or live online) remain the gold standard for socialisation — pair any program with real-world practice.*`,
  },
  {
    kind: "educational_guide",
    slug: "online-vs-in-person-dog-training",
    title: "Online vs In-Person Dog Training: An Honest Comparison",
    excerpt: "Neither format is universally better — the right choice depends on your dog's issues, your schedule and your budget. Here's the real trade-off.",
    body: `## What each format does well

**In-person training** excels at: real-time feedback on timing and mechanics, managed dog-dog socialisation, complex issues (reactivity, guarding) needing hands-on handling, and accountability. The downside: cost ($50–$200+ per session or class block), scheduling, travel, and variable instructor quality.

**Online programs** excel at: fundamentals at scale, self-paced learning for busy owners, affordable access ($20–$300 for entire libraries), and consistency — you can rewatch modules forever. The downside: no real-time feedback, socialisation must be self-managed, and complex behavioural issues need supplementation.

## The decision framework

- **Puppy socialisation window** → in-person classes for the first 12–16 weeks, online for home skills.
- **Basic obedience, leash manners, tricks** → online programs handle this well for most owners.
- **Reactivity, fear, aggression, guarding** → in-person or veterinary behaviourist, full stop.
- **Budget under $100** → online wins clearly.
- **Time-flexible, self-motivated** → online's self-paced model fits.

## The hybrid reality

Most successful owners combine: online foundations + occasional in-person tune-ups. A $200 online library plus two private sessions outperforms either alone for most goals.

## Red flags either way

Any program — online or in-person — using punishment-based methods, guaranteeing results, or lacking credentialed instructors. See our [program selection guide](/guides/how-to-choose-an-online-dog-training-program) and [positive reinforcement guide](/guides/positive-reinforcement-vs-dominance-training).`,
  },
  {
    kind: "buying_guide",
    slug: "dog-walking-essentials",
    title: "Dog Walking Essentials: The Everyday Kit",
    excerpt: "Walks go wrong when the kit isn't ready — here's the everyday essentials that prevent the most common problems.",
    body: `## The core kit

- **Harness** — safer than collar for pulling dogs and brachycephalic breeds; see our [harness guides](/guides/how-to-choose-the-right-dog-harness) for fitting.
- **Leash** — 4–6 ft standard for control; long lines for safe recall practice in open areas.
- **Waste bags** — the unglamorous essential; keep a roll on every leash.
- **Water** — collapsible bowl + bottle, especially in warm weather or for long walks.

## Situation add-ons

- **Reflective gear** — for dawn/dusk walks; lights or LED collar attachments in low visibility.
- **Paw protection** — wax or booties for hot pavement, ice melt or rough terrain.
- **High-value treats** — for training during walks; a treat pouch keeps hands free.
- **Phone/treat pouch** — hands-free storage for keys, phone, bags and treats.

## Seasonal swaps

Summer: cooling vest, extra water, early/late timing. Winter: paw wax, coat for short-haired dogs, shorter frequent walks. Rain: towel and paw-cleaning supplies at the door.

## What you don't need

Expensive GPS initially (a phone works), retractable leashes (unsafe in traffic and teach pulling), and matching outfits (comfort over aesthetics).

*Walk quality beats walk distance — a 20-minute sniff walk beats an hour of heel work for most dogs.*`,
  },
  {
    kind: "buying_guide",
    slug: "best-portable-dog-bowls-and-bottles",
    title: "Best Portable Dog Bowls & Bottles for Walks and Travel",
    excerpt: "Hydration on the go doesn't need to be complicated — collapsible bowls and integrated bottles cover 95% of situations.",
    body: `## The two main formats

**Collapsible bowls** — silicone or fabric bowls that flatten to pocket size. Best for car trunks, day trips and multi-dog households. Look for food-grade silicone with a stable base — cheap fabric bowls tip and harbour bacteria.

**Bottle-integrated systems** — bottles with attached dispensers or troughs. Best for hiking and active walks where pack space matters. The trough-style tops let dogs drink without removing the bottle.

## What actually matters

- **Capacity** — 500–750ml covers most single-dog needs; double for large breeds or multi-dog.
- **Material** — food-grade silicone (dishwasher-safe) beats fabric for hygiene.
- **One-handed operation** — you're holding a leash; bowls that need two hands are frustrating.
- **Packability** — flat-folding silicone packs smallest; rigid bottles are more durable.

## Travel bonus uses

The same bowls work for car trips, hotel stays and picnics. A dedicated travel kit (bowl + bottle + small towel) lives in the car permanently — you'll use it weekly.

*For home feeding, see our [automatic feeder guide](/guides/best-automatic-pet-feeders); for slow eating, the [slow feeder comparison](/compare/best-slow-feeder-bowls-compared).*`,
  },
  {
    kind: "educational_guide",
    slug: "how-to-choose-safe-dog-toys",
    title: "How to Choose Safe Dog Toys: A Buyer's Safety Checklist",
    excerpt: "Toy safety isn't about finding 'indestructible' products — it's about matching construction, size and supervision to your specific dog.",
    body: `## The safety hierarchy

**1. Size first** — the #1 toy hazard isn't material, it's scale. A toy must be too large to fit entirely in the mouth. Check manufacturer weight charts and size up when in doubt.

**2. Construction second** — one-piece molded rubber beats multi-part assemblies; fewer seams means fewer failure points. Avoid toys with detachable parts, ribbons, eyes or squeakers reachable by determined chewers.

**3. Material third** — food-grade rubber, silicone and non-toxic fabrics. Avoid vinyl that smells chemical, painted surfaces, and anything with small internal components.

## Supervision is non-negotiable

Even the safest toy becomes unsafe when destroyed. The rule: **if your dog can destroy it, they play with it supervised or not at all.** Inspect weekly for chunking, fraying, exposed stuffing or sharp edges — and discard at the first sign of damage, not the last.

## Red-flag products

- Toys small enough to swallow whole
- Stuffed toys with accessible filling for chewers
- Rope toys left unsupervised (ingested fibres cause intestinal blockages)
- Tennis balls for power chewers (felt wears teeth)
- Anything marketed 'indestructible' — no such thing exists

## Age-appropriate safety

Puppies need softer toys and smaller sizes; seniors need gentler materials and easier grip; heavy chewers need the toughest constructions. Re-evaluate toy safety as your dog ages — a toy safe at 6 months may not be at 6 years.

*Our [heavy chewer guide](/guides/best-toys-for-heavy-chewers) covers material selection in depth.*`,
  },
  {
    kind: "buying_guide",
    slug: "best-dog-enrichment-products",
    title: "Best Dog Enrichment Products: Beyond Basic Toys",
    excerpt: "Enrichment isn't just toys — it's food puzzles, scent work, feeding challenges and environmental variety. Here's the product landscape.",
    body: `## The enrichment categories

**Food puzzles** — the highest-value enrichment per dollar. KONG classics, wobblers, snuffle mats and slow feeders turn meals into 15–45 minute brain workouts. Start easy (loose kibble in a kong) and increase difficulty as your dog learns.

**Scent work** — the most underrated enrichment. Hide treats around the house or yard and let your dog 'hunt' — engages the olfactory brain far more than physical toys. Commercial scent kits add structure.

**Lickable enrichment** — lick mats and slow feeders provide calming, low-arousal engagement — ideal for evenings or anxious dogs.

**Interactive feeders** — puzzle balls, treat-dispensing toys and activity boards challenge problem-solving; rotate difficulty to prevent boredom.

## Matching products to dogs

- **Boredom barkers/destructive chewers** → food puzzles first; physical toys second.
- **Anxious dogs** → lick mats and slow feeders (licking is self-soothing).
- **High-energy dogs** → combine physical fetch toys with scent games.
- **Seniors/low mobility** → nose work and lick mats need minimal movement.

## The rotation principle

Enrichment products lose effectiveness when always available. Rotate 3–4 options weekly — novelty re-engages dogs who 'solved' a puzzle months ago. Store the rest out of sight.

*See our [mental stimulation guide](/guides/how-to-keep-your-dog-mentally-stimulated) for non-product enrichment too.*`,
  },
  {
    kind: "buying_guide",
    slug: "best-cooling-products-for-dogs",
    title: "Best Cooling Products for Dogs: Beating the Summer Heat",
    excerpt: "From cooling beds to vests to frozen enrichment — the products that genuinely help dogs stay comfortable when temperatures climb.",
    body: `## Cooling products that work

**Cooling beds and mats** — pressure-activated or water-filled mats stay noticeably cooler than ambient temperature. Best for dogs who overheat indoors or rest outdoors. Our [bed comparison](/compare/best-dog-beds-compared) covers the top options.

**Cooling vests** — evaporative vests work by wetting and airflow; effective for active dogs on walks in warm (not extreme) weather. Re-wet every 30–60 minutes for sustained effect.

**Frozen enrichment** — frozen kongs, lick mats and toppled treats provide internal cooling plus engagement. The cheapest and most effective 'product' — fill with wet food, kibble or broth and freeze overnight.

**Cooling bandanas and towels** — lightweight evaporative options for walks; simpler than vests but less coverage.

## What doesn't work well

- Ice baths or cold water immersion — can cause shock; lukewarm water is safer for cooling.
- Fans alone — dogs don't cool by airflow the way humans do; evaporative products work better.
- Shaving double-coated breeds — the undercoat insulates against heat too; consult a groomer before close-shaving.

## Safety pairing

Products supplement — never replace — the fundamentals: shade, water, timing walks for cooler hours and knowing your dog's limits. See our [summer heat guide](/journal/keeping-dogs-cool-in-summer-heat).`,
  },
  {
    kind: "buying_guide",
    slug: "best-dog-first-aid-kit-essentials",
    title: "Dog First Aid Kit Essentials: What Every Owner Should Have",
    excerpt: "You hope you never need it — but a stocked first aid kit turns emergencies from panicked to manageable. Here's the practical checklist.",
    body: `## The core kit

- **Gauze pads and roller gauze** — wound covering and pressure wraps.
- **Self-adhesive bandage (vet wrap)** — sticks to itself, stretches, doesn't stick to fur.
- **Antiseptic wipes or chlorhexidine** — cleaning wounds; avoid hydrogen peroxide (tissue damage).
- **Blunt-tip scissors** — cutting bandages and fur around wounds.
- **Tweezers** — tick and splinter removal.
- **Styptic powder** — stops nail trim bleeding instantly.
- **Digital thermometer + petroleum jelly** — rectal temp; normal dog temp is 100–102.5°F.
- **Muzzle or soft cloth** — injured dogs bite; a muzzle prevents second injuries.
- **Emergency contacts** — your vet, nearest emergency clinic, ASPCA Poison Control (888-426-4435).

## Situation-specific additions

- **Tick removal tool** — fine-tipped tweezers work, but a proper tick key removes head and mouthparts cleanly.
- **Saline solution** — eye flushing.
- **Instant cold pack** — swelling and sprains.
- **Glucose gel or honey** — for diabetic dogs or small hypoglycemic puppies.

## What NOT to include

- Human painkillers — ibuprofen, acetaminophen, naproxen are toxic.
- Hydrogen peroxide — only under vet direction for inducing vomiting.
- Expired medications — check dates quarterly.

*A first aid kit buys you time — it doesn't replace veterinary care. Know when 'minor' becomes 'emergency'.*`,
  },
];

let created = 0, skipped = 0;
for (const g of GUIDES) {
  const { data: existing } = await sb.from("content_items").select("id")
    .eq("kind", g.kind).eq("slug", g.slug).maybeSingle();
  if (existing) { console.log(`SKIP ${g.slug}`); skipped++; continue; }
  if (DRY) { console.log(`DRY ${g.slug}`); created++; continue; }
  const { data: item, error: iErr } = await sb.from("content_items").insert({
    kind: g.kind, slug: g.slug, title: g.title, excerpt: g.excerpt,
    workflow_status: "draft", pet_type_id: dog.id, ai_assisted: true,
    ai_notes: "New guide draft (Implementation Sprint §3). Pending human editorial review.",
  }).select("id").single();
  if (iErr) { console.log(`ERR ${g.slug}: ${iErr.message}`); continue; }
  const { error: vErr } = await sb.from("content_versions").insert({
    content_item_id: item.id, version_number: 1, title: g.title,
    excerpt: g.excerpt, body_markdown: g.body, status: "draft",
  });
  if (vErr) { console.log(`ERR v ${g.slug}: ${vErr.message}`); continue; }
  console.log(`CREATED ${g.slug}`);
  created++;
}
console.log(`done: ${created}${DRY ? " (dry)" : ""}, ${skipped} skipped`);
