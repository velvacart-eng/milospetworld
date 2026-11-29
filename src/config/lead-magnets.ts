/**
 * Lead magnets — free downloadable guides offered after an affiliate click
 * and on the /free page. Content is original Milo's Pet World material;
 * rendered with the same markdown renderer as articles.
 */
export interface LeadMagnet {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  /** ~what's inside, shown on cards */
  includes: string[];
  body: string;
}

export const LEAD_MAGNETS: LeadMagnet[] = [
  {
    slug: "new-puppy-checklist",
    title: "The New Puppy Checklist",
    tagline: "Everything to buy, do and prepare before your puppy comes home.",
    description:
      "A room-by-room checklist covering supplies, safety proofing, the first vet visit and the critical first-two-weeks plan.",
    includes: [
      "Supply list by category (crate, food, toys, grooming)",
      "Puppy-proofing walkthrough for every room",
      "First 14 days timeline",
      "Common first-week mistakes to avoid",
    ],
    body: `## Before your puppy arrives

The two weeks before you bring a puppy home are the cheapest training you'll ever do. Puppies learn fastest between 8 and 16 weeks — everything you set up now pays off for years.

## Essential supplies

**Sleeping and confinement**

- A crate sized for an adult dog of your puppy's expected size (with a divider panel if needed)
- A comfortable, washable bed that fits inside the crate
- A playpen or baby gates for safe confined space outside the crate

**Food and feeding**

- The food your breeder or shelter recommends — don't switch brands abruptly
- Two stainless steel or ceramic bowls (one for food, one for water)
- Treats in at least two sizes: tiny for training, larger for chew rewards

**Collar, harness and lead**

- A lightweight collar with an ID tag
- A well-fitted harness for walks — puppies often pull against collars
- A 1–2 metre lead (avoid retractable leads for puppies)

**Toys and enrichment**

- 3–4 chew toys of different textures (KONG-style rubber works well)
- A puzzle feeder or treat-dispensing toy
- A soft plush toy for comfort (supervised only)

**Grooming basics**

- A soft brush suited to your puppy's coat type
- Puppy-safe shampoo
- Nail clippers or a grinder

## Puppy-proofing your home

Walk through each room at puppy height and remove or secure:

- Electrical cords — use cord covers or block access
- Houseplants — many common ones are toxic to dogs
- Small objects that fit in a mouth (coins, batteries, hair ties)
- Trash cans — use a lidded bin or store under the sink
- Cleaning products — move to high shelves or closed cabinets
- Anything chewable you don't want destroyed: shoes, remote controls, children's toys

Secure stairs with a gate until your puppy's coordination develops, and decide where the puppy will sleep — consistency matters more than location.

## The first vet visit (book it before pickup if possible)

- Book a wellness exam within the first week
- Ask about a vaccination schedule — puppies need a series of shots
- Discuss parasite prevention (fleas, ticks, worms)
- Ask about spay/neuter timing
- Get your puppy microchipped if not already done

## Your first 14 days

**Days 1–3:** Settling in. Keep routines predictable — same feeding times, same sleep spot, lots of calm praise. Start crate training gently: meals in the crate, short positive sessions.

**Days 4–7:** Begin house training on a strict schedule — out first thing in the morning, after every meal, after naps, after play. Reward outside immediately. Begin teaching their name and "sit" with tiny treats.

**Days 8–14:** Introduce the harness and short lead walks in quiet areas. Continue socialisation carefully — carry your puppy to safe places until fully vaccinated, and follow your vet's guidance on public exposure.

## Mistakes to avoid

- Free-feeding for the first month — scheduled meals make house training far easier
- Punishing accidents — it teaches the puppy to hide elimination, not to stop it
- Overwhelming socialisation — a flooded, scared puppy learns fear, not confidence
- Letting the puppy chew everything — redirect to appropriate toys every single time
- Skipping the vet visit because the puppy "seems fine"

## When things go wrong

Loose stools in the first week are common — a sudden food change is the usual cause. If it persists beyond 48 hours, or you see blood, vomiting or lethargy, call your vet. Diarrhoea in puppies dehydrates quickly.

---

*This checklist is a general guide — always follow your veterinarian's advice for your individual puppy.*
`,
  },
  {
    slug: "dog-food-safety",
    title: "Dog Food Safety Guide",
    tagline: "What's safe, what's dangerous, and what to do in an emergency.",
    description:
      "A printable reference covering toxic foods, safe human foods, portion guidance and the emergency steps every owner should know.",
    includes: [
      "Never-feed list with reasons",
      "Safe people-food alternatives",
      "Portion sizing by weight",
      "What to do if your dog eats something toxic",
    ],
    body: `## The never-feed list

These foods are genuinely dangerous — not "maybe unhealthy" but acutely toxic or physically hazardous.

**Chocolate (all forms)** — Contains theobromine and caffeine, which dogs metabolise slowly. Dark and baking chocolate are most dangerous; even milk chocolate can cause vomiting, tremors and seizures in small dogs. Toxic dose depends on the dog's size and the chocolate type — when in doubt, call a vet or poison line.

**Grapes and raisins** — Can cause sudden, potentially fatal kidney failure in some dogs — and it's unpredictable which dogs are susceptible. No safe amount is known. Keep all grape products away, including raisins in baking and trail mix.

**Xylitol** — A sugar substitute found in sugar-free gum, mints, peanut butter and baked goods. Even small amounts cause a rapid, dangerous drop in blood sugar and can lead to liver failure. Check every peanut butter label — "no added sugar" products often contain xylitol.

**Onions, garlic, chives (and leeks, shallots)** — Damage red blood cells and can cause anaemia. Garlic is more concentrated than onion; cooking doesn't remove the risk. Small amounts over time can also be dangerous.

**Macadamia nuts** — Cause weakness, vomiting, tremors and hyperthermia. Other nuts are less toxic but high in fat — a pancreatitis risk.

**Alcohol** — Dogs absorb it far faster than humans. Even small amounts cause vomiting, coordination problems, breathing depression and potentially coma.

**Cooked bones** — Splinter and can perforate the digestive tract. Never give cooked chicken, pork or fish bones. Raw bones carry their own risks — ask your vet.

**Caffeine** — Coffee, tea, energy drinks and caffeine pills. Restlessness, heart palpitations, seizures. There's no antidote.

**Avocado** — Persin, concentrated in the pit and skin, can cause stomach upset. The flesh is lower-risk but high in fat — skip it entirely to be safe.

**Yeast dough** — Rising dough expands in the stomach and produces alcohol. Both are dangerous.

**Medications** — Never give your dog paracetamol, ibuprofen, or any human medication without explicit veterinary instruction. Paracetamol is especially toxic to cats and dangerous to dogs.

## Safe people-food treats (in moderation)

These are fine as occasional treats — keep them under 10% of daily calories:

- Cooked plain chicken or turkey (no skin, no seasoning)
- Cooked carrots, green beans, sweet potato, pumpkin
- Plain cooked rice or pasta (good for upset stomachs)
- Small amounts of plain, xylitol-free peanut butter
- Slices of apple (no core or seeds) or banana

## Portion sizing

The right amount depends on your dog's ideal weight, age and activity — not the maximum on the bag. The feeding guide on the pack is a starting point; adjust based on body condition.

**Rough daily guide for adult maintenance:**

| Dog weight | Approx. daily food |
|---|---|
| 5 kg | ~120 g |
| 10 kg | ~200 g |
| 20 kg | ~340 g |
| 30 kg | ~450 g |

(Assumes a standard ~350 kcal/100 g food — check your food's calorie content and your vet's advice.)

**The body-condition check:** You should feel your dog's ribs without pressing hard, with a visible waist behind the ribs and an abdominal tuck. If you can't feel ribs, reduce portions ~10%. If ribs are very visible, increase ~10%. Re-check monthly.

## If your dog eats something toxic

1. **Stay calm and act fast** — note what was eaten, roughly how much, and when.
2. **Call your vet or an animal poison line immediately** — don't wait for symptoms. In the US: ASPCA Animal Poison Control (888-426-4435); in the UK: VetCompass or your vet. Note there may be a consultation fee.
3. **Do NOT induce vomiting unless a professional tells you to** — some substances cause more damage coming back up.
4. **Bring the packaging** — ingredients and concentrations matter for treatment decisions.

## Everyday rules that prevent most accidents

- Never leave food unattended on counters or tables — dogs are counter-surfers
- Keep the bin secured — dogs raid bins for bones and food scraps
- Store medications in a closed cabinet, not a purse or bag on the floor
- Keep xylitol-containing products (gum, mints, some peanut butters) entirely out of reach
- Teach "leave it" — it's the single most useful safety command

---

*This guide covers common hazards — it is not a substitute for veterinary advice. If you're unsure whether something is safe, don't feed it.*
`,
  },
  {
    slug: "first-30-days",
    title: "The First 30 Days With Your Dog",
    tagline: "A week-by-week plan for settling in, training and bonding.",
    description:
      "What actually matters in the first month — routines, training priorities, socialisation and the mistakes that cause the most problems later.",
    includes: [
      "Week-by-week action plan",
      "The five commands to teach first",
      "Socialisation done safely",
      "When to worry vs when to wait",
    ],
    body: `## Week 1: Settle in

**Goal: predictability.** Dogs learn routines fast — feed at the same times, walk at the same times, sleep in the same place.

- Establish feeding schedule (puppies: 3–4 meals/day; adults: 2)
- Set up crate or safe den as a positive space — never as punishment
- Begin name recognition: say their name, then give a treat when they look
- Start toilet training schedule — out first thing, after meals, after naps
- Book your vet check if you haven't already
- Begin short, calm lead walks — 5–10 minutes, twice daily

**Don't worry about:** Pulling on lead, jumping up, not knowing commands yet. Everything is normal at this stage.

## Week 2: Foundations

**Goal: the first behaviours stick.**

- Teach "sit" — lure with a treat held above the nose, mark and reward
- Teach "down" from the sit position
- Continue toilet schedule religiously — accidents are information, not disobedience
- Introduce the "settle" cue — a mat or bed where calm behaviour is rewarded
- Begin handling exercises: gently touch paws, ears, mouth — reward each time (makes vet visits and grooming easier later)
- Short training sessions: 3–5 minutes, 3–4 times daily — end on a success

**Watch for:** Signs of stress — excessive panting, avoidance, freezing. Slow down and keep sessions shorter.

## Week 3: Leash and confidence

**Goal: walking skills + confidence building.**

- Practice "heel" or loose-lead walking in low-distraction areas
- Reward heavily for checking in with you — eye contact = treat, every time
- Socialisation continues: new surfaces, sounds, people at a distance — all at your dog's pace
- Introduce alone-time gradually — start with 5 minutes, build slowly
- Begin crate practice if using one — meals in crate, door open initially

**Watch for:** Reactions to triggers (bikes, dogs, people). Note what causes them — you'll need this information later.

## Week 4: Real-world skills

**Goal: reliability in everyday situations.**

- Practice commands in new locations — the park, a friend's garden, the car
- Add small distractions gradually — training isn't real until there's a squirrel
- Teach "wait" at doors and before meals
- Begin alone-time extension — 15–30 minutes if your dog is ready
- Start a simple grooming routine — brush, check ears, touch nails
- Take stock: what's working, what's not, what needs professional help

## The five commands that matter most

1. **Name/attention** — the foundation for everything else
2. **Sit** — useful everywhere, easy to teach
3. **Down** — calms arousal, useful in many situations
4. **Leave it** — prevents counter-surfing, toxic ingestion, leash reactivity
5. **Recall** ("come") — the most important safety command — practise on a long line indoors first

## Socialisation, done right

Socialisation means positive exposure, not overwhelming exposure. In the first month:

- New surfaces: grass, pavement, tile, gravel, metal grates
- New sounds: traffic at distance, household noises, thunderstorms (from inside)
- New people: different ages, appearances, genders — at your dog's comfort distance
- New dogs: known healthy, vaccinated dogs in controlled settings

If your puppy seems scared, increase distance — never force interaction. A fearful puppy learns fear, not confidence.

## When to worry vs when to wait

**Call the vet:** Vomiting or diarrhoea lasting more than 48 hours, refusing food for 24+ hours, lethargy, limping, any suspected toxin ingestion.

**Call a trainer:** Growling over food or toys, extreme fear that doesn't improve, leash reactivity that escalates, any behaviour that frightens you.

**Wait and watch:** Occasional accidents (normal for months), jumping up (annoying but fixable), chewing (normal — provide appropriate outlets), selective hearing (very normal).

## The one habit that matters most

Reward the behaviour you want — every time, in the first month. Attention is the most powerful reinforcer; if you only notice the bad behaviour, you're training it. Notice and reward calm, quiet, settled behaviour just as much as tricks.

---

*This plan assumes a dog over 16 weeks old. Puppies under 16 weeks need modified socialisation — follow your vet's guidance closely during the vaccination period.*
`,
  },
  {
    slug: "vet-visit-prep",
    title: "Vet Visit Prep Kit",
    tagline: "Walk in prepared — questions to ask, records to bring, and what to watch for.",
    description:
      "A printable worksheet covering the questions worth asking, the records to bring, and the observations that help your vet help you.",
    includes: [
      "Question checklist for every visit type",
      "Records to bring (and what to record yourself)",
      "Body-condition and weight tracking template",
      "What to tell your vet that you might forget",
    ],
    body: `## Before the appointment

Most vet visits feel rushed — 10–15 minutes disappears fast. Ten minutes of preparation beforehand makes those minutes count.

## What to bring

- **Vaccination records** — especially important if your dog sees multiple vets or you moved
- **Current medications and supplements** — including dose and frequency; bring the actual bottles if doses are unclear
- **Previous vet notes** — if switching vets, ask your old clinic to email records ahead
- **A stool sample** — your vet will usually request one; collecting it the morning of saves a second trip
- **A list of concerns** — see below; write them down, don't rely on memory
- **Your dog's favourite treats** — for anxious dogs, a few high-value treats make exams far easier

## Questions to ask at every visit

- Is my dog at a healthy weight? What should I feed and how much?
- Are the vaccinations and parasite prevention up to date? What's next?
- Is there anything about my dog's breed, age or lifestyle I should watch for?
- Are there any changes from last visit — weight, dental, mobility?
- What symptoms should trigger an urgent call vs a wait-and-see?

## Questions for specific visit types

**Puppy visits:**

- What is the vaccination schedule and why?
- When should we discuss spay/neuter?
- What socialisation is safe before full vaccination?
- What should puppy food look like, and when do we transition?

**Senior visits (7+ years):**

- What blood work is recommended at this age, and how often?
- What mobility or cognitive changes are normal vs concerning?
- Is the current diet appropriate for a senior?
- What changes in thirst, urination, appetite or energy should I report?

**Before surgery or anaesthesia:**

- What pre-op tests are needed and what do they check?
- What are the anaesthesia risks for this specific dog?
- What's the recovery timeline and what restrictions apply?
- What signs of complications should I watch for?

## What to tell your vet that you might forget

Write these down before you go:

- **Changes in eating or drinking** — more, less, different preferences
- **Changes in energy or sleep** — lethargy, restlessness, sleeping more
- **Mobility changes** — stiffness after rest, reluctance to jump or use stairs, slower on walks
- **Bathroom changes** — accidents in a previously housetrained dog, straining, frequency
- **Behaviour changes** — new anxiety, aggression, confusion, house soiling
- **Skin and coat** — itching, lumps, hair loss, odour
- **Breathing** — coughing, noisy breathing, exercise intolerance
- **Anything unusual** — even if it seems minor; dogs hide pain well

## Track these at home between visits

Keep a simple note (phone notes work fine):

| Date | Weight | Appetite | Energy | Stools | Notes |
|---|---|---|---|---|---|
| | | | | | |

**Weight:** Monthly weigh-ins at home (bathroom scales work — weigh yourself, then weigh yourself holding your dog). Even 0.5 kg changes matter over time.

**Body condition:** Run your hands over your dog's ribs — you should feel them easily with a thin fat layer. A visible waist from above and an abdominal tuck from the side. Score 1–9: 4–5 is ideal.

**Dental:** Lift the lips monthly — look for brown tartar, red gums, broken teeth. Bad breath isn't "normal" — it's early gum disease.

## Emergency red flags — don't wait for an appointment

- Difficulty breathing or blue-tinged gums
- Collapse, seizure, or sudden inability to stand
- Bloated, hard abdomen with retching
- Suspected toxin ingestion (chocolate, xylitol, grapes, medication)
- Eye injury or sudden vision change
- Uncontrolled bleeding
- Heatstroke signs: excessive panting, drooling, collapse in warm weather

For these, call your vet immediately or go to the emergency clinic — don't wait for a routine appointment.

## After the visit

- Ask the vet to repeat the plan back to you — instructions forgotten in the car are instructions not followed
- Write down medication doses and schedules before leaving
- Book the follow-up before you leave if one was recommended
- If something doesn't make sense, call the clinic — a 2-minute call prevents a 2-week problem

---

*This kit is a preparation aid — it doesn't replace your veterinarian's advice. When in doubt, call.*
`,
  },
];

export function getLeadMagnet(slug: string): LeadMagnet | undefined {
  return LEAD_MAGNETS.find((m) => m.slug === slug);
}
