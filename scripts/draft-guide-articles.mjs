// Drafts 12 substantial guide articles (buying_guide + educational_guide)
// for the launch catalogue. All workflow_status=draft — invisible until the
// authorized editorial workflow publishes them. Idempotent via slugs.
// Run: node scripts/draft-guide-articles.mjs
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
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const { data: dog } = await sb.from("pet_types").select("id").eq("key", "dog").single();

const GUIDES = [
  {
    kind: "buying_guide",
    slug: "how-to-choose-an-online-dog-training-program",
    title: "How to Choose an Online Dog Training Program",
    excerpt: "With dozens of online dog training programs promising results, here's how to evaluate method, format, price, and scope before you buy.",
    body: `## Why online dog training works — and when it doesn't

Online dog training has matured into a legitimate way to learn. Video demonstrations, structured curricula, and community support can teach most owners the fundamentals — obedience, leash manners, house training, and common behavior problems. What it can't replace is hands-on help for aggression, severe reactivity, or cases where the dog (or owner) needs real-time feedback.

## The five things to check before buying

**1. The training method.** This is the most important filter. Reward-based, force-free methods (positive reinforcement, marker training, LIMA principles) are supported by the veterinary behavior community. Programs built on dominance, "alpha," pack-leader, or prong/shock methods are scientifically contested and can worsen fear and reactivity. Read the curriculum description — if the sales page leans heavily on dominance language, keep looking.

**2. The format.** Self-paced video courses are cheap and flexible but offer no feedback. Cohort classes with instructor review cost more but give accountability. Membership sites offer breadth but require self-discipline. Match the format to your learning style and the severity of the problem.

**3. The real price.** Watch for the gap between the headline price and the checkout price — "discounted" offers, mandatory subscriptions, and upsell funnels are common. A $67 course that becomes $197 at checkout isn't the deal it appeared to be. Prefer transparent one-time pricing where possible.

**4. The scope.** A "30 things in 30 days" starter course is great for a new puppy but won't fix a reactive adult dog. Check whether the program covers your actual problem — and whether it's honest about its limits.

**5. The guarantee and the company.** A real money-back guarantee (processed by the retailer, not just promised on the sales page) reduces risk. Check how long the company has been operating and whether credentialed trainers are named.

## Our approach

Every program in our training hub is reviewed against these criteria — method first, then format, price transparency, and scope. We publish the trade-offs, including where a cheaper program genuinely beats a premium one.

## Bottom line

Start with method: force-free only. Then match format to your problem's severity and your budget to the *real* checkout price — not the banner price. For most everyday training needs, a well-chosen online program plus consistency will get you most of the way there.`,
  },
  {
    kind: "buying_guide",
    slug: "best-dog-puzzle-toys-for-mental-stimulation",
    title: "Best Dog Puzzle Toys for Mental Stimulation",
    excerpt: "Puzzle toys tire a dog's brain as much as a walk tires their body — here's how to choose the right difficulty, material, and design.",
    body: `## Why mental stimulation matters

A tired dog isn't just a physically exercised dog — it's a mentally engaged one. Boredom drives most destructive behavior: chewing, digging, excessive barking, and attention-seeking. Puzzle toys channel that energy into problem-solving, which is genuinely tiring for dogs.

## Types of puzzle toys

**Treat dispensers** (KONG Wobbler, West Paw Toppl) — the simplest entry point. The dog paws or rolls the toy to dispense treats. Great for beginners and fast eaters.

**Layered puzzles** (Nina Ottosson Dog Brick, Trixie Flip Board) — multi-step challenges where the dog must move pieces or flip sections to reach food. Better for dogs who've mastered dispensers.

**Interactive boards** (KONG Classic stuffed and frozen) — stuffing a classic Kong with wet food and freezing it turns a simple toy into a long-lasting challenge.

## How to choose

**Match difficulty to the dog.** A puzzle that's too easy bores them in minutes; too hard and they'll give up or chew the toy apart. Start easy and increase difficulty gradually.

**Material matters.** Rubber (KONG, West Paw Zogoflex) survives real chewers; plastic puzzles (Nina Ottosson, Trixie) engage brains but crack under determined jaws. For power chewers, rubber first.

**Size the treats.** Puzzle compartments have limits — check that your treat size fits before buying.

**Supervise.** No puzzle toy is indestructible. Inspect regularly and discard damaged pieces.

## How often to use them

Puzzle toys work best as part of a routine — a frozen Kong at breakfast, a puzzle feeder at dinner, a dispenser toy during your workday. Rotate toys to keep novelty high; dogs lose interest in the same puzzle after a few sessions.

## Bottom line

Start with a durable treat dispenser, graduate to layered puzzles as your dog learns, and rotate toys to keep engagement high. For chewers, rubber beats plastic every time.`,
  },
  {
    kind: "buying_guide",
    slug: "best-fetch-toys-for-dogs",
    title: "Best Fetch Toys for Dogs: Balls, Discs & Launchers",
    excerpt: "Fetch is the highest-value exercise for most dogs — but the right toy depends on your space, your dog's size, and whether you play indoors or out.",
    body: `## Why fetch is worth doing

Fetch isn't just exercise — it's mental stimulation, bonding, and impulse-control training disguised as play. A dog that learns to wait for the toy, chase it, and bring it back is practicing obedience without knowing it.

## The main options

**Ball launchers** (Chuckit! Ultra Ball Launcher) — the hands-free option. The launcher throws the ball far with minimal effort, turning fetch into a high-intensity workout. Best for open spaces and high-energy dogs. The ball itself is chewable — inspect regularly.

**Fetch discs** (KONG Flyer) — aerodynamic discs that skip low and float for water retrieves. More skill involved than a ball; great for dogs who enjoy variety. Durable rubber versions survive real play.

**Erratic toys** (KONG Wubba) — unpredictable bounce and squeakers keep dogs guessing. Good for moderate chewers; the squeaker is the weak point.

**Indoor fetch** (Chuckit! Indoor Roller) — soft balls and compact launchers designed for apartments and hallways. Makes indoor exercise actually possible.

## How to choose

**Space first.** Open yard → launcher or disc. Apartment → indoor roller or soft ball.

**Size the toy.** Small balls are choking hazards for large dogs; large discs are frustrating for tiny mouths.

**Chewing strength.** Power chewers destroy balls and squeakers — choose durable rubber and supervise.

**Your throwing arm.** A launcher saves your shoulder on long sessions; a disc requires some practice to throw well.

## Making fetch training-friendly

Teach "drop it" or "give" before serious fetch sessions — a dog that won't release the toy ends the game. Start with short sessions and end while the dog still wants more; it keeps fetch exciting.

## Bottom line

Open space + high-energy dog → ball launcher. Water dog or variety-seeker → fetch disc. Apartment → indoor roller. Match the toy to your space and your dog's chewing strength, and always supervise.`,
  },
  {
    kind: "buying_guide",
    slug: "how-to-choose-a-no-pull-dog-harness",
    title: "How to Choose a No-Pull Dog Harness",
    excerpt: "Front-clip vs back-clip, padding vs breathability — what actually makes a harness effective for pullers.",
    body: `## Why harnesses beat collars for pullers

A collar concentrates pressure on the throat when a dog pulls — risky for dogs prone to tracheal collapse or those who pull hard. A well-fitted harness distributes pressure across the chest and shoulders, which is safer and more comfortable.

## Front-clip vs back-clip

**Front-clip harnesses** (PetSafe Easy Walk, most no-pull designs) attach the leash at the chest. When the dog pulls, they're gently redirected sideways — the physics work against pulling. This is the most effective design for dedicated pullers.

**Back-clip harnesses** (Kurgo Tru-Fit, Ruffwear Front Range) attach at the back — better for dogs who don't pull or for sport/travel use. Some dogs pull *harder* in a back-clip harness because it doesn't redirect them.

## What to look for

**Adjustability.** Five or more adjustment points mean a better fit across body types. Measure neck and chest before buying.

**Padding.** A padded chest plate prevents rubbing on long walks. Look for breathable materials in warm climates.

**Durability.** Ripstop or reinforced stitching survives real use. Check weight ratings — most harnesses top out around 80–110 lbs.

**Crash rating for travel.** If the harness doubles as a car restraint, look for crash-tested versions (Kurgo Enhanced Strength) — standard seat-belt loops aren't rated.

## Fit checklist

- Two fingers fit under the chest strap
- No rubbing at the armpits or sternum
- Dog can't back out of it
- Leash attachment sits where expected (front for no-pull, back for neutral)

## The honest truth

A harness manages pulling — it doesn't train it away. Pair any harness with consistent loose-leash training: stop moving when the leash tightens, reward when it's slack. The harness is a tool, not a solution.

## Bottom line

Dedicated puller → front-clip harness with padding and multiple adjustment points. Well-behaved dog or car travel → back-clip or crash-tested harness. Fit matters more than brand — measure before you buy.`,
  },
  {
    kind: "buying_guide",
    slug: "best-automatic-pet-feeders",
    title: "Best Automatic Pet Feeders for Dogs",
    excerpt: "Scheduled feeding solves weight management, fast eating, and busy mornings — here's what to look for in an automatic feeder.",
    body: `## Why automatic feeders matter

Scheduled, portion-controlled feeding isn't just convenient — it's one of the most effective tools for weight management and digestive health. A feeder that dispenses the right amount at the right time removes the guesswork and the "is it time yet?" begging.

## What to look for

**Meal capacity and frequency.** Most feeders handle 1–12 meals per day. If you feed once or twice daily, capacity matters less than portion accuracy.

**Portion control.** Look for feeders that dispense precise portions (1/8 cup increments) — this is what makes weight management actually work.

**Slow-feed option.** Some feeders (PetSafe Simply Feed) spread meals over 15 minutes, which helps fast eaters slow down and reduces bloat risk.

**Food compatibility.** Most automatic feeders handle dry kibble only — some handle semi-moist. None handle raw, wet, or fresh food. Check kibble size limits (usually up to 3/4 inch).

**Power options.** Battery-powered feeders work during outages; plug-in models are more reliable but need an outlet. Some offer both.

**Pet-proofing.** A good feeder prevents the dog from triggering extra portions — look for sealed dispensers and food-safe materials.

## Types

**Gravity feeders** — food dispenses as the bowl empties. Simple and cheap, but no portion control or scheduling.

**Programmable feeders** — set meal times and portions; the most useful type for weight management and busy households.

**Smart feeders** — add app control, cameras, and remote feeding. Convenient but adds subscription costs and complexity.

## The honest limitations

Automatic feeders can't handle wet food, raw diets, or fresh meals. They need occasional cleaning and can jam with irregularly shaped kibble. They're indoor-only and require reliable power or batteries.

## Bottom line

For scheduled portion-controlled feeding of dry kibble, a programmable feeder like the PetSafe Simply Feed is the most reliable option. Match capacity to your dog's meals-per-day, check kibble compatibility, and factor in battery/adapter costs.`,
  },
  {
    kind: "educational_guide",
    slug: "how-to-stop-leash-pulling",
    title: "How to Stop Leash Pulling: A Reward-Based Approach",
    excerpt: "Leash pulling is the most common walking problem — here's a force-free method that actually works.",
    body: `## Why dogs pull

Dogs pull because it works — they get to the interesting thing faster. The fix isn't pulling back harder; it's making walking *with* you more rewarding than pulling ahead.

## The core principle

**Reward the slack.** A loose leash means "keep walking." A tight leash means "stop." This is the foundation of every effective loose-leash method.

## The stop-and-go method

1. **Start standing still.** When the leash tightens, stop walking. Don't yank — just stop.
2. **Wait for slack.** Your dog will eventually turn back, look at you, or loosen the leash.
3. **Mark and reward.** The moment the leash is slack, mark it ("yes!" or a clicker) and treat or praise.
4. **Resume walking.** Only move forward when the leash is loose.

Repeat consistently. Within a few sessions, most dogs learn that pulling = stopping, walking nicely = moving forward.

## Adding a "check-in" cue

Teach your dog to look at you when you say their name or a cue word. This gives you a way to redirect their attention before pulling starts. Reward generously at first, then fade treats.

## Management tools that help

A **front-clip harness** (PetSafe Easy Walk, Kurgo Tru-Fit) makes pulling physically harder and redirecting easier — use it while training, not instead of training.

**High-value rewards** — carry treats your dog goes crazy for. The more exciting the reward, the faster they'll learn that walking nicely pays.

## What doesn't work

- **Yanking back** — teaches the dog to pull harder against resistance
- **Dominance methods** ("alpha rolls," leash corrections) — scientifically unsupported and can damage trust
- **Choke/prong collars** — painful, risky, and unnecessary for most pullers

## Timeline expectations

Most dogs show improvement in 2–4 weeks of consistent practice. Adolescents and high-energy breeds take longer. The key is consistency — every walk, every time, no exceptions.

## Bottom line

Stop when they pull, reward when they don't, use a front-clip harness to make it easier, and be patient. Pulling is a habit — habits take weeks to break, not days.`,
  },
  {
    kind: "educational_guide",
    slug: "house-training-a-puppy-guide",
    title: "House Training a Puppy: A Complete Guide",
    excerpt: "House training is about management, timing, and consistency — not punishment. Here's the method that works.",
    body: `## The golden rule

**Prevent accidents, reward success.** Every accident that happens is a training opportunity missed — the goal is to never let the puppy have the chance to go in the wrong place.

## Setting up for success

**Confine when unsupervised.** A crate or exercise pen keeps the puppy safe when you can't watch them. Dogs naturally avoid soiling their sleeping area.

**Establish a schedule.** Puppies need to go out:
- First thing in the morning
- After every meal
- After every nap
- After every play session
- Before bedtime
- Every 1–2 hours during the day (young puppies)

**Choose a potty spot.** Always take the puppy to the same spot — the scent helps them learn.

## The routine

1. **Take them out on leash** to the potty spot — no distractions.
2. **Wait quietly.** Give them 3–5 minutes. If nothing happens, go back inside and try again in 15 minutes.
3. **The instant they go** — mark it ("yes!") and reward immediately with a treat and praise.
4. **Back inside** — supervise or confine.

## What to do about accidents

**Never punish.** Scolding or rubbing their nose in it teaches them to fear you, not to go outside. If you catch them mid-accident, interrupt calmly ("outside!") and rush them to the spot — then reward if they finish there.

**Clean thoroughly.** Use an enzymatic cleaner to remove the scent completely — regular cleaners leave enough odor for the puppy to return to the spot.

## Common mistakes

- **Too much freedom too soon** — unsupervised puppies will have accidents
- **Inconsistent schedule** — the puppy can't learn if the routine changes daily
- **Waiting too long between trips** — young puppies have tiny bladders
- **Punishing accidents** — creates fear and hiding behavior, not house training

## Timeline

Most puppies are reliably house-trained by 4–6 months. Smaller breeds take longer (bladder capacity). Adolescent regression is normal — stay consistent.

## Bottom line

Management (crate + schedule) + timing (out after meals/naps/play) + reward (instant treat for going outside) = house-trained puppy. It takes weeks of consistency, not days.`,
  },
  {
    kind: "educational_guide",
    slug: "reading-dog-body-language",
    title: "Reading Dog Body Language: A Practical Guide",
    excerpt: "Dogs communicate constantly — learn to read the signals that matter for safety and training.",
    body: `## Why body language matters

Dogs can't speak, but they communicate constantly through posture, tail position, ear position, and facial expressions. Reading these signals helps you understand what your dog is feeling — and prevents bites by recognizing stress before it escalates.

## The basics

**Tail position:**
- High and wagging — aroused, could be excited or stressed
- Low or tucked — fear, anxiety, or submission
- Wagging isn't always friendly — a stiff, high wag can signal tension

**Ears:**
- Forward — alert, interested, possibly confident
- Back or flattened — fear, anxiety, or appeasement
- One ear forward, one back — uncertainty

**Eyes:**
- Soft, relaxed — comfortable
- Whale eye (showing whites) — stress, anxiety, fear
- Hard stare — warning, potential aggression
- Dilated pupils — arousal (excited or stressed)

**Body posture:**
- Loose and wiggly — relaxed, happy
- Crouched or lowered — fear, anxiety, or appeasement
- Rigid and forward — confident or threatening
- Weight shifted back — fearful or uncertain

## Stress signals to watch for

- Yawning (when not tired)
- Lip licking (when no food is present)
- Turning away or avoiding eye contact
- Excessive shedding
- Panting (when not hot or exercised)
- Freezing or stillness

## The ladder of aggression

Dogs usually give warning signals before biting:

1. **Stress signals** — yawning, lip licking, turning away
2. **Avoidance** — moving away, hiding
3. **Displacement behaviors** — sniffing, scratching
4. **Warning signals** — growling, baring teeth, snapping
5. **Bite** — last resort

If you see early signals, remove your dog from the situation — don't wait for growling.

## What this means for you

- **At the vet:** A dog showing stress signals needs a break, not more handling
- **Around children:** Teach kids to recognize "leave the dog alone" signals
- **During training:** Watch for stress — a dog that's overwhelmed isn't learning
- **With strangers:** A stiff body + hard stare = give space, don't approach

## Bottom line

Dogs are constantly talking — you just have to learn the language. Watch the whole body, not just the tail. A loose, wiggly dog is relaxed; a stiff, still dog needs space.`,
  },
  {
    kind: "educational_guide",
    slug: "crate-training-your-dog",
    title: "Crate Training Your Dog: A Step-by-Step Guide",
    excerpt: "Done right, crate training gives your dog a safe den and gives you peace of mind. Here's how to do it without trauma.",
    body: `## Why crate training works

Dogs are den animals — a properly introduced crate becomes a safe space, not a prison. It's also the most effective management tool for house training, travel, and keeping your dog safe when you can't supervise.

## Choosing the right crate

**Size matters.** The crate should be big enough for your dog to stand, turn around, and lie down — but not so big they can eliminate in one corner and sleep in another. For puppies, use a divider panel to adjust the size as they grow.

**Types:**
- Wire crates — most versatile, good airflow, collapsible
- Plastic crates — lighter, more den-like, airline-approved
- Soft-sided crates — portable but less durable; not for chewers

## The introduction process

**Day 1–3: Make it positive.**
- Leave the crate open with a comfy bed inside
- Feed meals near the crate, then inside it
- Toss treats in, let the dog go in and out freely
- Never force the dog inside

**Day 4–7: Build duration.**
- Feed meals inside the crate with the door open
- Close the door for 5–10 minutes while you're home
- Gradually increase time, always staying nearby
- Give a high-value treat when they go in

**Week 2+: Alone time.**
- Start closing the crate when you leave
- Keep sessions short initially (30 minutes)
- Gradually extend to a few hours
- Never leave a puppy crated longer than their bladder allows

## What to put inside

- Comfy bedding (machine-washable)
- Safe chew toys (KONG stuffed and frozen is ideal)
- A water bowl (attachable or spill-proof)
- Cover the top/sides for a den feel (leave the front open)

## Common mistakes

- **Using the crate for punishment** — the crate must always be positive
- **Too much time crated** — adult dogs need 4+ hours of free time daily
- **Forcing the dog in** — creates fear and resistance
- **Ignoring distress** — whining is normal at first; panic is not

## When NOT to crate

- Dogs with separation anxiety (crate can worsen panic)
- Dogs who self-injure trying to escape
- Puppies who can't hold their bladder for the required duration
- Dogs who haven't been properly introduced (force creates phobias)

## Bottom line

Crate training is management + positive association. Introduce slowly, keep sessions positive, and never use it as punishment. A well-trained dog sees their crate as a safe den — not a cage.`,
  },
  {
    kind: "educational_guide",
    slug: "how-much-exercise-does-my-dog-need",
    title: "How Much Exercise Does My Dog Need?",
    excerpt: "Exercise needs vary wildly by breed, age, and health — here's how to figure out what your dog actually needs.",
    body: `## The short answer

Most adult dogs need **30–60 minutes of exercise daily** — but that's a starting point, not a rule. Breed, age, health, and individual energy level all matter.

## By life stage

**Puppies (0–12 months):** Short, frequent sessions — 5–15 minutes of play or walking, several times a day. Puppies' joints are developing; long runs and jumping can cause damage. Mental stimulation (puzzle toys, training) counts as exercise too.

**Adults (1–7 years):** 30–60 minutes daily for most breeds. High-energy breeds (Border Collies, Huskies, Australian Shepherds) need 60–90+ minutes. Brachycephalic breeds (Bulldogs, Pugs) need less intense exercise in heat.

**Seniors (7+ years):** Shorter, gentler sessions — 20–30 minutes of walking, swimming, or gentle play. Watch for arthritis, hip dysplasia, and reduced stamina.

## By breed type

**High-energy working breeds** (Border Collie, Husky, Malamute, Australian Shepherd): Need vigorous exercise — running, hiking, dog sports. A walk around the block won't cut it.

**Medium-energy breeds** (Labrador, Golden Retriever, Beagle): 45–60 minutes of walking, fetch, or swimming daily.

**Low-energy breeds** (Basset Hound, Bulldog, Shih Tzu, Cavalier King Charles): 20–30 minutes of gentle exercise. Over-exercising these breeds causes joint and breathing problems.

**Giant breeds** (Great Dane, Mastiff, Saint Bernard): Moderate exercise — 30–45 minutes of walking. Avoid high-impact activities on growing joints.

## Mental exercise counts too

A dog that's mentally tired is a tired dog. Puzzle toys, training sessions, nose work, and fetch all count toward daily exercise needs. A 15-minute training session can tire a dog as much as a 30-minute walk.

## Signs of too little exercise

- Destructive behavior (chewing, digging)
- Excessive barking
- Restlessness or pacing
- Weight gain
- Attention-seeking behavior

## Signs of too much exercise

- Limping or lameness
- Excessive panting or drooling
- Reluctance to exercise
- Behavioral changes (aggression, anxiety)

## The bottom line

Start with 30–60 minutes daily for most adult dogs, adjust for breed and age, and watch your dog's response. A tired dog is a happy dog — but an exhausted dog is an injured dog. When in doubt, less is more for puppies and seniors; more is better for high-energy adults.`,
  },
  {
    kind: "educational_guide",
    slug: "separation-anxiety-in-dogs",
    title: "Separation Anxiety in Dogs: Signs, Causes & Management",
    excerpt: "Does your dog destroy things or scream when you leave? It might be separation anxiety — here's how to recognize and manage it.",
    body: `## What separation anxiety looks like

Separation anxiety isn't "bad behavior" — it's panic. Dogs with SA experience genuine distress when left alone, similar to a panic attack in humans.

**Common signs:**
- Destructive behavior focused on exits (doors, windows)
- Excessive barking or howling when alone
- House soiling despite being house-trained
- Pacing, trembling, or drooling
- Escape attempts (sometimes causing injury)
- Over-attachment — following you everywhere, panic at separation cues

**Important distinction:** Normal boredom or under-stimulation looks different — a bored dog chews your shoes; an anxious dog destroys the door frame trying to escape.

## Why it happens

- **Genetics** — some breeds (Border Collies, Australian Shepherds, Labrador Retrievers) are predisposed
- **Early life** — puppies separated from littermates too early or rehomed multiple times
- **Trauma** — abandonment, shelter stays, chaotic households
- **Change** — moving, new family member, schedule changes
- **Reinforcement** — unintentionally rewarding anxious behavior (dramatic goodbyes)

## What NOT to do

- **Don't punish** — the dog isn't being naughty; they're panicking
- **Don't crate them if it worsens panic** — some dogs injure themselves trying to escape
- **Don't make a big deal of departures** — dramatic goodbyes reinforce anxiety

## Management strategies

**1. Desensitize departures.** Practice leaving for 30 seconds, then 1 minute, then 5 — gradually increasing time away. Stay calm and boring during departures.

**2. Create positive associations.** Give a high-value treat or puzzle toy only when you leave — the dog learns "you leave = good things happen."

**3. Exercise before leaving.** A tired dog is a calmer dog — take them for a walk or play session before you go.

**4. Medication for severe cases.** Some dogs need anti-anxiety medication — consult a veterinarian or veterinary behaviorist.

**5. Professional help.** For severe cases, a certified applied animal behaviorist (CAAB) or veterinary behaviorist can create a treatment plan.

## When to seek professional help

- Self-injury during escape attempts
- House soiling despite being house-trained
- Panic that doesn't improve with management
- Multiple dogs in the household affected

## The honest timeline

SA management takes weeks to months — it's not a quick fix. Consistency is everything: same departure routine, same alone-time practice, same rewards. Relapses happen during stress (vet visits, storms, schedule changes).

## Bottom line

Separation anxiety is a medical/behavioral issue, not disobedience. Management (desensitization + positive associations) helps most dogs; severe cases need professional help and possibly medication. Never punish a panicking dog.`,
  },
  {
    kind: "educational_guide",
    slug: "positive-reinforcement-vs-dominance-training",
    title: "Positive Reinforcement vs Dominance Training: What's the Science?",
    excerpt: "The 'alpha dog' myth persists — here's what the research actually says about how dogs learn.",
    body: `## The dominance myth

For decades, dog training was dominated by the "pack leader" theory — the idea that dogs see humans as alpha figures and need to be dominated to respect us. This theory came from studies of captive wolves in the 1940s, which we've since learned don't reflect how dogs actually behave.

**What we know now:**
- Dogs don't see humans as pack members or alphas
- They respond to consequences, not social hierarchy
- Dominance-based methods (alpha rolls, leash corrections, spray bottles) increase fear and anxiety
- Positive reinforcement is more effective and creates better welfare outcomes

## What the research shows

**Positive reinforcement** (rewarding desired behavior):
- Faster learning
- Better retention
- Stronger human-animal bond
- Lower stress and anxiety
- Supported by veterinary behavior organizations (AVSAB, AAHA)

**Dominance-based methods** (punishment, corrections):
- Slower learning
- Inconsistent results
- Increased fear and aggression risk
- Damaged trust between dog and owner
- Can worsen existing behavior problems

## Why dominance methods persist

- **Historical inertia** — old training books and TV shows still promote them
- **Quick fixes** — punishment can stop behavior temporarily (through fear), which feels effective short-term
- **Misunderstanding** — "dominance" is often confused with leadership or structure
- **Commercial interest** — shock collars and prong collars are profitable products

## What this means for you

**Choose programs that:**
- Use food, praise, or play to reward desired behavior
- Never recommend prong, shock, or choke collars
- Never suggest alpha rolls, scruff shakes, or physical corrections
- Acknowledge that fear and anxiety cause most behavior problems
- Recommend veterinary behavior help for severe cases

**Avoid programs that:**
- Frame training as establishing dominance or "being the alpha"
- Recommend punishment-based methods
- Promise "quick fixes" for serious behavior problems
- Dismiss positive reinforcement as "letting the dog get away with things"

## The bottom line

Dogs aren't trying to dominate you — they're trying to get what works. If pulling on the leash gets them to the park faster, they'll keep pulling. If sitting politely gets them treats and attention, they'll keep sitting. Train the behavior you want by rewarding it; manage the behavior you don't want by preventing it.

Positive reinforcement isn't "soft" — it's science. And it works better than dominance every time.`,
  },
];

let created = 0, skipped = 0;
for (const g of GUIDES) {
  const { data: ex } = await sb.from("content_items").select("id")
    .eq("kind", g.kind).eq("slug", g.slug).maybeSingle();
  if (ex) { skipped++; continue; }
  const { data: item, error: iErr } = await sb.from("content_items").insert({
    kind: g.kind, slug: g.slug, title: g.title, excerpt: g.excerpt,
    workflow_status: "draft", pet_type_id: dog.id, ai_assisted: true,
    ai_notes: `Launch-catalogue guide draft 2026-11-27: editorial draft pending human review and publication workflow.`,
  }).select("id").single();
  if (iErr) throw new Error(`content_items ${g.slug}: ${iErr.message}`);
  const { error: vErr } = await sb.from("content_versions").insert({
    content_item_id: item.id, version_number: 1,
    title: g.title, excerpt: g.excerpt, body_markdown: g.body, status: "draft",
  });
  if (vErr) throw new Error(`content_versions ${g.slug}: ${vErr.message}`);
  created++;
  console.log(`DONE ${g.slug}`);
}
console.log(`done: ${created} guides, ${skipped} skipped`);
