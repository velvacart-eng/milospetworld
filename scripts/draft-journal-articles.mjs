// SPEC 07D §F — creates 10 DRAFT journal_article content items for editorial
// review. Drafts only — nothing submitted/approved/published. Idempotent by slug.
// Topics deliberately avoid duplicating buying-guide search intent.
// Run: node scripts/draft-journal-articles.mjs [--dry-run]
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

const ARTICLES = [
  {
    slug: "your-dogs-first-vet-visit-what-to-expect",
    title: "Your Dog's First Vet Visit: What to Expect",
    excerpt: "A calm, prepared first vet visit sets the tone for years of care. Here's what actually happens — and how to make it easier for a nervous puppy.",
    body: `## Why the first visit matters

The first vet visit isn't just a checkup — it establishes your dog's baseline health, starts vaccination schedules, and teaches your dog that the clinic isn't scary. Dogs who have positive early vet experiences cope better with handling throughout life.

## Before you go

- **Book ahead** and mention it's a puppy or new rescue — many clinics offer "happy visits" or longer first appointments.
- **Bring records**: breeder paperwork, vaccine history, any prior medications.
- **Fast appropriately**: ask whether your vet wants a pre-visit fast (usually only needed if sedation or certain tests are planned — most puppy exams don't require it).
- **Pack treats**: high-value rewards make the scale, thermometer and ear check far less stressful.
- **Write questions down** — it's easy to forget once the room gets busy.

## What typically happens

1. **Weight and temperature** — quick, and the treats help enormously.
2. **Head-to-tail exam** — eyes, ears, teeth, skin, joints, heart and lungs with a stethoscope.
3. **Vaccines and parasite prevention** — your vet will schedule core vaccines and discuss flea/tick/heartworm prevention for your region.
4. **Diet and lifestyle chat** — feeding amounts, treats, exercise, training plans.
5. **Your questions** — bring the list.

## Making it less stressful

- Go for a short "meet and greet" first if your clinic offers one.
- Keep the appointment in the morning when clinics are quieter.
- Stay calm yourself — dogs read your tension.
- Reward every step, not just the end.

## When to call ahead instead

If your puppy has diarrhea, vomiting, lethargy or won't eat, don't wait for the routine visit — call the clinic. Many will squeeze in sick puppies the same day.

*This article is general guidance, not veterinary advice. Your veterinarian's recommendations for your individual dog always take priority.*`,
  },
  {
    slug: "introducing-two-dogs-safely",
    title: "Introducing Two Dogs Safely: A Step-by-Step Approach",
    excerpt: "Most dog fights aren't about dominance — they're about anxiety and poor introductions. Here's the neutral-ground method that actually works.",
    body: `## Why introductions go wrong

Dogs are less "alpha" than people think — most introductions fail because both dogs are anxious, resources feel threatened, or one is forced into too-close contact too fast. The fix is structure, not dominance rituals.

## The neutral-ground method

1. **Choose neutral territory** — a park or quiet street neither dog knows, not your home where the resident dog feels protective.
2. **Parallel walking first** — walk both dogs on opposite sides of you, 10–15 feet apart, for 5–10 minutes. Shared movement reduces tension far better than face-to-face meeting.
3. **Let them sniff through distance** — curved bodies, loose leashes, treat each calm moment.
4. **Gradual approach** — only let them close if both offer loose, wiggly body language. A hard stare, stiff tail or whale eye means increase distance.
5. **Off-leash only when safe** — in a securely fenced area, let them approach on their own terms.

## Inside the home

- Swap bedding between dogs *before* the first meeting so scents are familiar.
- Feed separately at first — food is the #1 resource conflict.
- Provide two of everything: beds, bowls, toys.
- Supervise all interactions for the first weeks; "getting along" is a process, not an event.

## Red flags to act on

Stiff freezing, hard staring, raised hackles, growling over resources, or one dog consistently hiding. Separate calmly and consult a positive-reinforcement trainer or vet behaviorist — never punish the warning signals, which suppresses communication and makes bites more likely.

*Introducing dogs is situation-specific — when in doubt, a certified trainer can assess your pair.*`,
  },
  {
    slug: "keeping-dogs-cool-in-summer-heat",
    title: "Keeping Dogs Cool in Summer Heat: A Safety Guide",
    excerpt: "Dogs overheat far faster than humans — they can't sweat. Here's the practical heat-safety checklist that prevents the emergencies vets see every July.",
    body: `## Why dogs overheat so easily

Dogs cool themselves mainly by panting and through paw pads — they have almost no sweat glands. A parked car can hit lethal temperatures in minutes, and even moderate heat stresses brachycephalic breeds (Frenchies, Pugs, Bulldogs), thick-coated dogs, seniors and overweight dogs most.

## The golden rules

- **Never leave a dog in a parked car** — not "for a minute," not with windows cracked. Interior temperatures climb ~20°F in 10 minutes.
- **Walk early or late** — avoid midday heat; test pavement with your hand (7-second rule: if it's too hot for your palm, it's too hot for paws).
- **Fresh water always** — multiple bowls, plus a portable bottle on walks.
- **Shade is mandatory** — a doghouse in sun is an oven; real shade or indoor time is what counts.
- **Know the signs of heat stress** — heavy panting, drooling, bright red gums, vomiting, diarrhea, wobbliness, collapse. This is an emergency: move to shade, cool with lukewarm (not ice-cold) water, and call your vet.

## Extra protections

- **Cooling vests or mats** help active dogs — soak in cool water, re-wet often.
- **Puppy pads freeze** — a frozen kong or lick mat provides safe enrichment and cooling.
- **Limit intense exercise** on hot days; swap fetch for scent games indoors.
- **Watch humidity** — panting fails in muggy air even at moderate temperatures.

## Special cases

Brachycephalic breeds, northern breeds with heavy coats, puppies, seniors, dogs with heart or breathing conditions, and pregnant dogs all need extra vigilance. When in doubt, skip the midday adventure — your dog won't hold it against you.

*Heat stroke is a veterinary emergency. This is general guidance — know your individual dog's limits.*`,
  },
  {
    slug: "winter-walk-safety-for-dogs",
    title: "Winter Walk Safety for Dogs: Cold, Ice and Salt",
    excerpt: "Winter walks are fine for most dogs — with the right prep. Here's how to protect paws, joints and comfort when temperatures drop.",
    body: `## Who needs extra caution

Most healthy adult dogs handle cold well — but puppies, seniors, small/thin-coated breeds and dogs with arthritis feel it acutely. Watch for shivering, lifting paws, or reluctance to continue as your signal to head home.

## Paw protection

- **Rock salt and ice melt** burn pads and are toxic if licked — wipe paws with a damp cloth after every walk.
- **Paw wax or booties** protect against salt, ice balls between toes, and frozen surfaces.
- **Trim paw hair** between pads to reduce ice-ball buildup.

## Coat and body warmth

- Short-coated or small dogs benefit from a fitted sweater or coat — but remove it indoors so they don't overheat.
- Dry your dog thoroughly after wet snow or rain; a damp coat loses insulation fast.
- Avoid letting dogs drink from antifreeze puddles — it's lethal. Clean up spills and watch for sweet-tasting puddles on walks.

## Joint and mobility considerations

Cold weather worsens arthritis — older dogs may be stiffer in winter. Keep walks shorter but more frequent, provide orthopedic bedding, and ask your vet about joint supplements if lameness appears.

## After the walk

Check ears, paws and belly for ice and salt; towel-dry thoroughly; offer warm (not hot) water. A frozen kong or lick mat makes indoor enrichment easier on short winter days.

*Individual dogs vary — your vet knows your dog's health history best.*`,
  },
  {
    slug: "car-safety-for-dogs",
    title: "Car Safety for Dogs: Restraints, Trips and Emergencies",
    excerpt: "An unrestrained dog is a projectile in a crash — and a distraction every single drive. Here's the restraint options ranked by safety.",
    body: `## Why restraint matters

In a 30 mph crash, a 50 lb dog becomes a ~2,500 lb force — and an unrestrained dog can be thrown through windows or into the driver. Restraint isn't just safety; it reduces driver distraction, which prevents crashes in the first place.

## Restraint options, safest first

1. **Crash-tested crate or carrier** — secured with a seatbelt or tie-down strap. Best protection for impact and containment after a crash.
2. **Crash-tested harness + vehicle tether** — look for certifications from independent testing (e.g. Center for Pet Safety). Attach to a seatbelt anchor, never a collar.
3. **Vehicle barrier** — keeps dogs out of the front seats; good for large breeds, but less protective in a crash than a crate.
4. **Cargo area with barrier** — acceptable for calm large dogs in SUVs with secured cargo space.

Avoid: dogs on laps, loose in the bed of a truck, or tethered by collar.

## Trip planning

- **Never leave dogs alone in parked cars** — temperatures rise fast even with windows cracked.
- **Schedule breaks** every 2–3 hours for water, bathroom and movement.
- **Motion sickness** — withhold food 3–4 hours before travel, use short trips to acclimate, and ask your vet about anti-nausea medication for anxious travelers.
- **ID and photos** — collar tag plus a current photo in case of an emergency separation.

## Emergency preparedness

Keep a pet first-aid kit and water in the car; know the nearest 24-hour vet clinics along your route; and if your dog is injured in a crash, muzzle before handling — pain makes even gentle dogs bite.

*Choose restraint equipment tested for your dog's size — our harness and travel-gear guides cover options.*`,
  },
  {
    slug: "signs-your-dog-is-in-pain",
    title: "Signs Your Dog Is in Pain: What Owners Miss",
    excerpt: "Dogs hide pain instinctively — by the time they limp, they've usually been uncomfortable for days. Here's the subtle checklist vets wish owners knew.",
    body: `## Why dogs hide pain

In the wild, showing weakness invites predation — so dogs evolved to mask discomfort. By the time obvious limping or crying appears, pain is often well-established. The earlier you catch it, the easier it is to treat.

## Subtle signs to watch for

- **Behavior changes**: less interest in walks, play or treats; hiding; clinginess; irritability; sleep changes.
- **Posture and movement**: reluctance to jump, stairs, or rise; stiffness after rest; weight-shifting; a tucked tail; a hunched back.
- **Appetite and habits**: eating slower, chewing on one side, dropping food, excessive licking of one area.
- **Facial and vocal cues**: flattened ears, whale eye, tight mouth, unusual panting, whimpering, or silence where a dog normally vocalizes.
- **Body language**: tension in shoulders, a "praying" position (front down, rear up) suggesting abdominal pain.

## What to do

1. **Note what changed and when** — patterns help your vet enormously.
2. **Don't give human painkillers** — ibuprofen, acetaminophen and naproxen are toxic to dogs.
3. **Call your vet** — mention the specific changes you saw. They may want an exam or can advise on safe interim steps.
4. **Restrict activity** until assessed — jumping and rough play worsen most injuries.

## The bottom line

You know your dog's normal better than anyone. A dog who is "just not himself" deserves a vet call even without dramatic symptoms — early intervention is almost always easier on them and cheaper for you.

*This is general guidance. Persistent or worsening signs need veterinary assessment.*`,
  },
  {
    slug: "holiday-food-hazards-for-dogs",
    title: "Holiday Food Hazards for Dogs: The Complete Do-Not-Share List",
    excerpt: "Festive tables are minefields for dogs — some 'treats' send pets to emergency vets every December. Here's what's actually dangerous and what makes a safe plate scrap.",
    body: `## The dangerous list

These foods cause real emergencies — keep them off the table AND off the floor:

- **Chocolate** (all forms) — theobromine is toxic; darker chocolate is worse. Symptoms: vomiting, tremors, seizures.
- **Xylitol** — the sweetener in sugar-free gum, candy and baked goods causes rapid, life-threatening low blood sugar and liver failure.
- **Grapes and raisins** — cause acute kidney failure in some dogs; no safe dose is known.
- **Onions, garlic, chives** — damage red blood cells; dangerous in all forms including powders and cooked dishes.
- **Macadamia nuts, walnuts (moldy), pecans** — toxic or choking hazards.
- **Alcohol and caffeine** — dogs are far more sensitive; even small amounts are dangerous.
- **Cooked bones** — splinter and can perforate the digestive tract; raw bones carry their own risks.
- **Yeast dough** — expands in the stomach and produces alcohol.

## Safer holiday options

Plain cooked turkey or chicken (no skin, bones or seasoning), plain green beans or carrots, a bit of pumpkin (plain, not pie filling), or a Kong stuffed with dog-safe foods — frozen, it doubles as enrichment.

## Setting your dog up to succeed

- **Brief guests** — not everyone knows the rules; ask them not to feed the dog.
- **Secure the trash** — food scraps and wrappers are prime counter-surfing targets.
- **Give your dog their own space** — a quiet room or crate during big meals reduces begging and stealing.
- **Watch the decorations** — tinsel, string, ornaments and batteries are ingestion hazards.

## If something happens

Don't wait for symptoms — call your vet or the ASPCA Animal Poison Control Center (888-426-4435) immediately if you suspect your dog ate something dangerous. Fast treatment saves lives; "wait and see" is the most common mistake.

*Poisoning is a veterinary emergency. This list is not exhaustive — when in doubt, keep it away from your dog.*`,
  },
  {
    slug: "senior-dog-care-basics",
    title: "Senior Dog Care Basics: Keeping Your Old Friend Comfortable",
    excerpt: "Dogs age roughly 7 years per human year after maturity — and their needs change fast. Here's the senior-care checklist that keeps golden years golden.",
    body: `## When is "senior"?

Small dogs are typically seniors around 10–12, medium around 8–9, and large/giant breeds around 6–7 — they age faster. Your vet can advise based on your dog's breed, size and health.

## Health monitoring

- **Vet visits twice yearly** — early detection of arthritis, kidney disease, dental disease and cancer dramatically improves outcomes.
- **Watch for subtle changes**: drinking/urinating more, weight change, stiffness after rest, cloudy eyes, bad breath, lumps or bumps, confusion or disrupted sleep.
- **Bloodwork annually** — organ function declines silently; blood tests catch it early.

## Comfort and mobility

- **Orthopedic bedding** — memory foam or bolster beds relieve pressure on arthritic joints.
- **Non-slip surfaces** — rugs on hard floors prevent falls; ramps help onto furniture or into cars.
- **Gentler exercise** — shorter, more frequent walks beat long hikes; swimming is excellent low-impact exercise for many seniors.
- **Watch weight** — extra pounds stress aging joints enormously; your vet can suggest a senior diet.

## Daily life adjustments

- **Easier food access** — raised bowls reduce neck strain; softer food helps worn teeth.
- **Consistent routines** — seniors thrive on predictability; cognitive changes make surprises stressful.
- **Mental stimulation** — gentle puzzle toys and sniff walks keep aging minds sharp.
- **Patience with accidents** — house-training lapses can signal UTIs or cognitive decline, not stubbornness; tell your vet.

## Quality of life

The goal shifts from "more years" to "better days." Pain management, mobility support and regular vet partnership matter more than any supplement. If you're unsure whether your senior is comfortable, ask your vet directly — they can assess objectively.

*Senior care is individualized — work with your veterinarian for your dog's specific needs.*`,
  },
  {
    slug: "at-home-dental-care-for-dogs",
    title: "At-Home Dental Care for Dogs: Beyond the Annual Cleaning",
    excerpt: "Dental disease is the most common illness in adult dogs — and it's almost entirely preventable. Here's the realistic home-care routine vets actually recommend.",
    body: `## Why it matters

By age three, most dogs show some periodontal disease — and it's not just bad breath. Untreated dental disease spreads bacteria to the heart, kidneys and liver, and causes chronic pain most owners never see because dogs mask it.

## The realistic routine

**Toothbrushing is the gold standard** — aim for daily, but 3–4 times weekly still helps significantly:

- Use **dog-specific toothpaste** (never human toothpaste — fluoride and xylitol are dangerous).
- Start slowly: let your dog lick toothpaste off your finger, then touch teeth, then brush a few teeth at a time. Most dogs accept it within a couple of weeks of patience.
- Focus on the outer surfaces of the big cheek teeth — that's where plaque builds fastest.

## What else helps

- **Dental chews and toys** — look for VOHC (Veterinary Oral Health Council) accepted products; they genuinely reduce plaque.
- **Dental diets** — kibble formulated with larger, abrasive pieces; your vet can recommend one.
- **Water additives** — modest benefit, easy to use.
- **Annual or biannual vet exams** — only a vet can remove tartar below the gumline and spot problems early.

## Warning signs

Bad breath beyond "dog breath," red or bleeding gums, difficulty eating, dropping food, pawing at the mouth, or loose teeth. Any of these warrant a vet visit — dental disease is painful and progressive.

## The honest truth

Home care slows disease dramatically but doesn't replace professional cleanings — even the best brushers need periodic scaling under anesthesia as they age. Think of home care as extending the time between cleanings, not eliminating them.

*Ask your vet to demonstrate proper brushing technique at your dog's next visit — it's faster than you think.*`,
  },
  {
    slug: "helping-dogs-cope-with-fireworks",
    title: "Helping Dogs Cope With Fireworks: A Calm, Practical Plan",
    excerpt: "Fireworks anxiety sends thousands of dogs to shelters every year. Here's the layered approach — from management to training — that actually reduces fear.",
    body: `## Why fireworks are so hard on dogs

Dogs hear frequencies and volumes humans barely register, can't understand that the noise is "safe," and can't escape it. The panic is a genuine fear response — never punish it or force exposure.

## Management on the night

- **Create a safe den** — an interior room (not a crate if your dog isn't crate-trained) with familiar bedding, white noise or a fan, and closed curtains.
- **Mask the noise** — TV, white noise, or calming music; several services offer dog-specific soundtracks.
- **Stay calm and present** — your dog takes cues from you; anxious energy amplifies theirs.
- **Don't reinforce fear** — comfort is fine, but avoid making a huge fuss over trembling; act normal and matter-of-fact.
- **Exercise earlier in the day** — a tired dog copes better, though exercise won't eliminate anxiety.
- **Never leave dogs outside or in a yard** — panicked dogs dig out and get lost; this is peak shelter-intake season.

## Long-term training

- **Counterconditioning** — pair low-level firework sounds (recorded at low volume) with high-value treats, gradually increasing volume over weeks or months. This is the evidence-based approach.
- **Desensitization recordings** exist for this purpose — start very quiet, very short.
- **Adaptil (pheromone) diffusers** and **thunder shirts** help some dogs — effects are individual.
- **Consult your vet or a behaviorist** for severe cases — medication can be a legitimate, humane option for extreme anxiety, especially if prescribed before the event.

## Safety basics

Make sure ID tags and microchip details are current — fireworks are the single biggest cause of lost-dog reports. Keep doors secured and leashed dogs leashed.

*Fireworks anxiety is treatable — a certified positive-reinforcement trainer or veterinary behaviorist can build a plan for your dog.*`,
  },
];

const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();
let created = 0, skipped = 0;
for (const a of ARTICLES) {
  const { data: existing } = await sb
    .from("content_items")
    .select("id")
    .eq("kind", "journal_article")
    .eq("slug", a.slug)
    .maybeSingle();
  if (existing) { console.log(`SKIP ${a.slug}`); skipped++; continue; }
  if (DRY) { console.log(`DRY ${a.slug}`); created++; continue; }
  const { data: item, error: iErr } = await sb
    .from("content_items")
    .insert({
      kind: "journal_article",
      slug: a.slug,
      title: a.title,
      excerpt: a.excerpt,
      workflow_status: "draft",
      pet_type_id: dog.id,
      ai_assisted: true,
      ai_notes: "Journal draft (SPEC 07D §F). General-education content; pending human editorial review before publication.",
    })
    .select("id")
    .single();
  if (iErr) { console.log(`ERR ${a.slug}: ${iErr.message}`); continue; }
  const { error: vErr } = await sb.from("content_versions").insert({
    content_item_id: item.id,
    version_number: 1,
    title: a.title,
    excerpt: a.excerpt,
    body_markdown: a.body,
    status: "draft",
  });
  if (vErr) { console.log(`ERR v ${a.slug}: ${vErr.message}`); continue; }
  console.log(`CREATED ${a.slug}`);
  created++;
}
console.log(`done: ${created}${DRY ? " (dry)" : ""}, ${skipped} skipped`);
