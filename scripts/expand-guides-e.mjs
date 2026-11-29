// Long-form SEO expansion — batch E (4 guides). Latest draft version is
// rewritten in place; published items without a pending draft get a new one.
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

const ARTICLES = {
"dog-nail-care-essentials": `Nail trims are the most dreaded grooming task — for dogs and owners alike. But skipping them causes real problems: overgrown nails affect gait, cause joint pain, and can split or break painfully. This guide makes nail care manageable.

## Why nail length matters

Dog nails should be trimmed so they don't touch the ground when standing. Overgrown nails:

- **Change how your dog walks**: they compensate by shifting weight, which strains joints over time
- **Cause pain**: long nails press into paw pads and can curl into the foot
- **Risk splitting**: overgrown nails are brittle and prone to painful breaks
- **Damage floors and furniture**: clicking on hard surfaces is annoying; scratching is destructive

Most dogs need trims every 3–6 weeks, depending on activity level (dogs who walk on hard surfaces wear nails down naturally) and breed.

## Tools for nail trimming

### Clippers

- **Guillotine clippers**: best for small to medium dogs — the blade slices through the nail
- **Scissor clippers**: better for large dogs and thick nails — more leverage
- **Look for**: sharp blades (dull blades crush rather than cut), comfortable grip, safety guard

### Grinders (Dremels)

- **Pros**: smooths edges, less likely to cut the quick, quieter than clippers for some dogs
- **Cons**: slower, requires habituation, can overheat nails if held too long
- **Best for**: dogs who fear clippers, thick nails, or owners who want rounded edges

### Styptic supplies

- **Styptic powder or cornstarch**: stops bleeding if you cut the quick
- **Styptic pencil**: less messy, easier to apply

## How to trim safely

### Finding the quick

The quick is the living part of the nail — it contains blood vessels and nerves. Cutting it causes pain and bleeding.

- **White/clear nails**: the quick is visible as a pink core — cut 2–3 mm before it
- **Black/dark nails**: the quick isn't visible — cut small amounts at a time, checking after each snip
- **When in doubt**: cut less and trim more frequently rather than risk the quick

### The trimming process

1. **Choose a calm moment**: after exercise or when your dog is relaxed
2. **Muzzle if needed**: an anxious dog may snap — use a muzzle or have a helper hold them
3. **Hold the paw gently**: don't squeeze — support the foot and toe
4. **Cut at a 45° angle**: following the natural curve of the nail
5. **Stop before the quick**: for dark nails, cut tiny bits at a time
6. **File the edges**: smooth any sharp edges with a nail file or grinder
7. **Reward immediately**: treat and praise — make it positive

## Habituating your dog to nail trims

Most dogs resist nail trims because they've had bad experiences or never been taught it's safe.

- **Start young**: puppies should have their paws handled daily from 8 weeks
- **Pair with rewards**: treat every time you touch paws, even before trimming
- **Go slow**: one nail at a time for anxious dogs — end on a positive note
- **Never punish**: forcing or scolding creates lasting fear — take breaks and try again
- **Professional help**: if your dog is truly terrified, a groomer or vet tech can do it while you work on habituation

## Common problems

### Black nails

- **Solution**: cut tiny bits at a time, look for the dark spot in the center of the cut surface (that's the quick approaching), or use a grinder which is more forgiving

### Quick bleeding

- **Solution**: apply styptic powder or cornstarch with gentle pressure for 30–60 seconds. It's painful but not dangerous — stay calm and reassure your dog.

### Overgrown nails

- **Solution**: if nails are severely overgrown (curling under), they may have receded quiks — take your dog to a groomer or vet for a careful trim, then maintain regularly

### Reluctant dogs

- **Solution**: desensitization — touch paws daily, reward, introduce tools without using them, then gradually use them. See [positive reinforcement](/guides/positive-reinforcement-vs-dominance-training) for methodology.

## Nail care for specific situations

### Senior dogs

Older dogs may have thicker, more brittle nails — trim more carefully and consider more frequent trims. Joint pain can make them less tolerant of handling.

### Puppies

Start handling paws at 8 weeks — brief, positive sessions daily. By 12–16 weeks, most puppies accept nail trims if introduced properly.

### Active dogs

Dogs who walk on concrete or asphalt may naturally wear nails down — check monthly and trim only what's needed. Trail dogs may need more frequent trims due to softer terrain.

## Professional grooming

If nail trims are too stressful for you or your dog, professional groomers and vet techs can handle them. Many offer nail trims as a standalone service — often $10–20 per session.

## Our nail care recommendations

We assess nail care tools on safety, effectiveness and ease of use — see our [nail care guide](/guides/dog-nail-care-essentials) for specific tool recommendations like [Four Paws Nail Clippers](/products/four-paws-nail-clippers).

## Frequently asked questions

### How often should I trim my dog's nails?

Every 3–6 weeks for most dogs, or when you hear clicking on hard floors. Active dogs on hard surfaces may need less frequent trims.

### Can I use human nail clippers on my dog?

No — they're designed for flat human nails and can crush or split dog nails. Use dog-specific clippers or grinders.

### What if I cut the quick?

Apply styptic powder or cornstarch with gentle pressure for 30–60 seconds. It's painful but not dangerous — stay calm and reassure your dog.

### Is it better to grind or clip nails?

Grinders are gentler and less likely to cut the quick, but slower and require habituation. Clippers are faster but risk cutting the quick if you're not careful. Choose based on your dog's temperament and your experience level.

## Bottom line

Regular nail trims prevent pain and joint problems — make them a routine part of grooming. Use the right tools, learn to identify the quick, go slowly with anxious dogs, and don't hesitate to seek professional help if needed. Consistent, gentle nail care keeps your dog's paws healthy and comfortable.

*Related: [Grooming essentials](/guides/essential-dog-grooming-tools-for-home-use) · [Long-haired grooming](/guides/grooming-tools-for-long-haired-dogs) · [Product finder](/tools/dog-product-finder)*`,

"how-to-choose-safe-dog-toys": `Not all dog toys are created equal — some are safer, more durable and more appropriate for your dog's size and play style than others. This guide helps you choose toys that are safe, engaging and won't become hazards.

## Why toy safety matters

Dogs don't just play with toys — they chew, shred, and sometimes swallow parts of them. Unsafe toys can cause choking, intestinal blockages, dental damage and toxic exposure. Choosing the right toy is a safety issue, not just a preference.

## Toy safety checklist

### Size appropriateness

- **Too small**: toys that fit entirely in your dog's mouth are choking hazards — when in doubt, size up
- **Too large**: toys that are too big to carry or manipulate are frustrating and won't be played with
- **Match to breed size**: a toy safe for a Chihuahua may be dangerous for a Great Dane and vice versa

### Material safety

- **Avoid**: vinyl, PVC, and plastics that can crack into sharp pieces
- **Avoid**: toys with small detachable parts (eyes, buttons, squeakers) that can be swallowed
- **Choose**: food-grade rubber, natural fibers (cotton, hemp), or durable nylon designed for dogs
- **Check for recalls**: verify toys meet safety standards and haven't been recalled

### Durability for your dog's play style

- **Gentle chewers**: plush toys, rope toys, and soft rubber are fine
- **Moderate chewers**: durable rubber, canvas, and braided toys
- **Heavy chewers**: dense rubber, one-piece designs, and toys specifically rated for aggressive chewers — see [heavy chewer guide](/guides/best-toys-for-heavy-chewers)

### Supervision requirements

- **Always supervise**: rope toys, plush toys, and anything with detachable parts
- **Inspect regularly**: check for cracks, loose threads, and wear — retire damaged toys immediately
- **Replace when worn**: a toy that's started to break down is a hazard, not a bargain

## Toy types and their safety profiles

### Plush and stuffed toys

- **Pros**: comforting, good for gentle chewers, satisfying to carry
- **Cons**: easily destroyed, stuffing is a choking/blockage hazard, squeakers can be swallowed
- **Safe use**: only under supervision, for gentle chewers, with regular inspection

### Rope and tug toys

- **Pros**: interactive play, good for bonding, satisfies chewing urge
- **Cons**: strings can be swallowed causing intestinal blockages, not for unsupervised play
- **Safe use**: supervised tug games only, replace when frayed, never leave with rope toys

### Rubber and nylon toys

- **Pros**: durable, easy to clean, good for fetch and chewing
- **Cons**: can crack or break if cheap, some contain harmful chemicals
- **Safe use**: choose food-grade materials, inspect for cracks, replace when damaged

### Balls and fetch toys

- **Pros**: great exercise, mental stimulation, bonding
- **Cons**: too-small balls are choking hazards, some materials can be toxic if ingested
- **Safe use**: size appropriately for your dog's mouth, choose durable materials, inspect for damage

### Puzzle and treat-dispensing toys

- **Pros**: mental stimulation, slows eating, reduces boredom
- **Cons**: small parts can be swallowed, some designs trap teeth or gums
- **Safe use**: supervise initial use, choose designs without small detachable parts, inspect regularly

## Matching toys to your dog

- **Puppies**: soft, durable toys they can't destroy — avoid hard toys that damage baby teeth
- **Seniors**: gentler toys, softer materials, puzzles that don't require jumping or rough play
- **Heavy chewers**: dense rubber, one-piece designs, and toys rated for aggressive chewers
- **Anxious dogs**: comfort toys, chew toys for self-soothing — see [separation anxiety](/guides/separation-anxiety-in-dogs)
- **High-energy dogs**: fetch toys, tug toys, and interactive toys for physical and mental outlets

## Red flags in toys

- **Strong chemical smell**: indicates potential toxic materials
- **Sharp edges or rough spots**: can cut mouths and gums
- **Loose threads or stitching**: ingestion hazards
- **Small detachable parts**: eyes, noses, squeakers that can be swallowed
- **Excessive softness**: toys that compress completely may not be durable enough

## Rotating and maintaining toys

- **Rotate toys**: keep 4–5 favourites and swap weekly to maintain novelty
- **Clean regularly**: wash plush toys, wipe down rubber and nylon, disinfect after illness
- **Inspect before each use**: check for damage, loose parts, and wear
- **Retire damaged toys**: a broken toy is a hazard — replace it, don't try to repair

## Our toy safety recommendations

We assess toys on safety, durability and appropriateness — see our [toy safety guide](/guides/how-to-choose-safe-dog-toys) and individual assessments like [KONG Classic](/products/kong-classic-dog-toy), [West Paw Toppl](/products/west-paw-toppl) and [Nina Ottosson Dog Brick](/products/nina-ottosson-dog-brick).

## Frequently asked questions

### How do I know if a toy is safe for my dog?

Check the size (too big to swallow), material (food-grade, non-toxic), durability (appropriate for your dog's chewing style), and supervision requirements. Avoid toys with small detachable parts.

### Are expensive toys safer than cheap ones?

Not necessarily — safety depends on materials and construction, not price. A $5 toy made from safe materials can be safer than a $50 toy with small parts. Check materials and recalls regardless of price.

### Can I leave my dog alone with toys?

Only with toys specifically designed for unsupervised play — durable rubber like KONG. Never leave rope, plush, or toys with detachable parts unsupervised.

### How often should I replace dog toys?

When you notice damage — cracks, loose threads, missing parts. Inspect weekly and replace immediately when worn. Rotating toys extends their lifespan.

## Bottom line

Toy safety is about matching the right toy to your dog's size, play style and supervision level. Choose durable materials, appropriate sizes, and inspect regularly. When in doubt, size up and supervise — a safe toy is a happy toy.

*Related: [Heavy chewer toys](/guides/best-toys-for-heavy-chewers) · [Enrichment products](/guides/best-dog-enrichment-products) · [Product finder](/tools/dog-product-finder)*`,

"online-vs-in-person-dog-training": `The debate between online and in-person dog training isn't about which is "better" — it's about which fits your dog's needs, your schedule and your budget. This honest comparison helps you choose the right approach.

## What each format does best

### Online training excels at

- **Foundations and knowledge**: structured curricula, video demonstrations, self-paced learning
- **Convenience**: train anywhere, anytime, no commute or scheduling conflicts
- **Cost-effectiveness**: subscription libraries often cost less than a few in-person sessions
- **Specific problems**: many behavior issues (leash pulling, recall, basic manners) are well-suited to video instruction
- **Remote access**: ideal for rural areas, busy schedules, or health limitations

### In-person training excels at

- **Hands-on skill correction**: leash handling, timing of rewards, body language reading
- **Complex behavioral cases**: aggression, severe reactivity, anxiety disorders
- **Socialization**: supervised play with other dogs, real-world distractions
- **Accountability**: a trainer can see what you're doing wrong and correct it immediately
- **Emergency situations**: immediate professional guidance for crises

## When online is the right choice

- **You're a motivated self-learner**: can follow instructions, film yourself, and adjust based on results
- **Your dog has basic issues**: leash pulling, recall, house training, basic manners
- **You need flexibility**: irregular schedule, travel, or can't commit to class times
- **Budget is a concern**: subscription programs offer significant value
- **You're in a remote area**: no access to qualified in-person trainers

**Programs we assess**: [Pupford Academy](/products/pupford-academy), [3 Lost Dogs](/products/three-lost-dogs-academy), [Dunbar Academy](/products/dunbar-academy) — all offer structured online curricula with support.

## When in-person is the right choice

- **Aggression or reactivity**: lunging, growling, biting — needs professional assessment
- **Severe anxiety**: separation anxiety, noise phobias, generalized anxiety
- **Complex behavioral issues**: resource guarding, compulsive behaviors, trauma
- **You need hands-on correction**: can't tell if you're doing it right from videos
- **Socialization deficits**: fear of dogs, people, or environments

## The hybrid approach

Many owners benefit from combining both:

- **Online for foundations**: learn methodology, practice basics at home
- **In-person for specific issues**: book a few sessions for complex problems or skill refinement
- **Online for maintenance**: continue education and address new issues as they arise

This approach maximizes value — you get the convenience and cost savings of online with the expertise of in-person when needed.

## Cost comparison

- **Online subscriptions**: $10–30/month for libraries, $100–500+ for coached programs
- **In-person group classes**: $150–400 for a 6–8 week course
- **Private in-person sessions**: $100–200 per session
- **Hybrid approach**: $200–500 total (online subscription + a few in-person sessions)

## Matching the format to your situation

- **New puppy owner**: online foundations + puppy socialization classes = ideal combination
- **Adult dog with basic issues**: online program likely sufficient
- **Reactive or aggressive dog**: in-person assessment essential, online for education
- **Senior dog with health issues**: online for low-impact training, in-person for medical considerations
- **Multi-dog household**: in-person for dynamics issues, online for individual training

## Red flags in either format

- **Dominance-based methods**: alpha rolls, leash corrections, punishment — avoid regardless of format
- **Guaranteed results**: no ethical trainer guarantees outcomes — beware of promises
- **No credentials**: check for certifications (CCPDT, KPA, IAABC) or verifiable experience
- **No support**: a program without Q&A or feedback leaves you stuck when problems arise

## Making the decision

1. **Assess your dog's issues**: basic training vs. behavioral problems
2. **Evaluate your learning style**: self-motivated vs. need accountability
3. **Consider your schedule**: can you commit to class times or need flexibility?
4. **Check your budget**: what can you realistically invest?
5. **Research options**: read reviews, check credentials, ask questions

## Our training recommendations

We assess training programs on methodology, credentials, curriculum and support — see our [online training guide](/guides/how-to-choose-an-online-dog-training-program) and individual assessments like [Pupford](/products/pupford-academy) and [3 Lost Dogs](/products/three-lost-dogs-academy).

## Frequently asked questions

### Is online dog training as effective as in-person?

For foundations and common issues, yes — especially with structured programs and daily practice. For complex behavioral problems, in-person professional guidance is more effective.

### Can I switch between online and in-person?

Absolutely — many owners start online for foundations, then add in-person sessions for specific issues. There's no "wrong" path, only what works for your dog.

### What if my dog has aggression issues?

In-person assessment is essential — online programs can provide education but can't replace professional behavioral intervention for aggression.

### How do I know if an online program is legitimate?

Check for credentialed instructors, clear methodology (reward-based, not dominance), visible curriculum, and real support options. See our [program evaluation guide](/guides/how-to-choose-an-online-dog-training-program) for detailed criteria.

## Bottom line

Choose based on your dog's needs, not ideology — online for foundations and convenience, in-person for complex issues and hands-on correction. Many dogs benefit from a hybrid approach. The best training is the one you'll actually do consistently.

*Related: [Online puppy programs](/guides/best-online-puppy-training-programs) · [Positive reinforcement](/guides/positive-reinforcement-vs-dominance-training) · [Product finder](/tools/dog-product-finder)*`,

"reactive-dog-training-online": `Reactive dogs — those who lunge, bark or growl at triggers like other dogs, strangers or bikes — need specialized training that addresses the underlying fear or frustration. Online programs can work for many cases, but they require careful selection and realistic expectations.

## Understanding reactivity

Reactivity is a stress response — your dog isn't being "bad," they're overwhelmed by a trigger they can't handle. The goal isn't to suppress the reaction but to change the emotional response: from "trigger = panic/frustration" to "trigger = neutral or positive."

Common triggers include other dogs, strangers, bikes, cars, and specific environments. The treatment approach depends on whether the reactivity is fear-based, frustration-based, or barrier frustration.

## When online training works for reactivity

Online programs can be effective for:

- **Mild to moderate reactivity**: over-excitement, leash reactivity without aggression
- **Barrier frustration**: dogs who react behind fences or windows
- **Foundation work**: teaching alternative behaviors, management strategies, counterconditioning basics
- **Maintenance**: after in-person treatment, online programs help maintain progress

Online programs struggle with:

- **Severe aggression**: biting, serious lunging — needs in-person professional assessment
- **Complex cases**: multiple triggers, generalized anxiety, trauma history
- **Real-time feedback**: you need someone to see what you're doing and correct it

## What to look for in an online reactivity program

### Methodology

- **Explicitly reward-based**: look for counterconditioning, desensitization, and BAT (Behavior Adjustment Training) approaches
- **No punishment**: any program recommending corrections for reactivity is dangerous — it suppresses warning signs without addressing the underlying fear
- **Clear explanations**: you should understand *why* each exercise works, not just follow steps

### Curriculum structure

- **Assessment tools**: programs should help you identify your dog's specific triggers and thresholds
- **Graduated exposure**: systematic desensitization with clear progressions
- **Management strategies**: how to handle real-world situations while training
- **Emergency protocols**: what to do if your dog reacts during training

### Support

- **Access to professionals**: ideally a veterinary behaviorist or certified trainer on staff
- **Community or Q&A**: reactivity cases are individual — you need feedback on your specific situation
- **Progress tracking**: tools to measure improvement and adjust the plan

## Programs we assess for reactivity

- **[3 Lost Dogs Academy](/products/three-lost-dogs-academy)**: dedicated reactivity tracks with structured protocols
- **[Dunbar Academy](/products/dunbar-academy)**: behavior modification programs with professional oversight
- **[Fenzi Dog Sports Academy](/products/fenzi-dog-sports-academy)**: includes reactivity foundation work

## The core reactivity protocol

Regardless of program, effective reactivity training follows these principles:

### 1. Management first

- **Control the environment**: avoid triggers during initial training — use distance, timing, and barriers
- **Safe equipment**: front-clip harness, secure leash, muzzle if needed for safety
- **Realistic expectations**: progress takes weeks to months, not days

### 2. Counterconditioning

- **Create positive associations**: pair the trigger (at a distance) with high-value rewards
- **Below threshold**: work at distances where your dog notices but doesn't react — this is the sweet spot
- **Consistency**: short, frequent sessions beat long, infrequent ones

### 3. Desensitization

- **Gradual exposure**: systematically decrease distance to triggers as your dog improves
- **Watch for signs**: lip licking, yawning, stiffening, whale eye — these mean you're too close
- **Never force**: flooding (overwhelming exposure) makes reactivity worse

### 4. Alternative behaviors

- **Teach incompatible behaviors**: "watch me," "touch," or "find it" that can't coexist with lunging
- **Reward generously**: alternative behaviors need higher value rewards than the trigger

## When to add professional help

- **In-person assessment**: a certified trainer or veterinary behaviorist can evaluate your dog in person
- **Medication**: severe anxiety may need pharmaceutical support from a vet
- **Real-time feedback**: online programs can't see your dog's body language or your timing

## Common mistakes in reactivity training

- **Pushing too fast**: flooding (overwhelming exposure) creates learned helplessness, not confidence
- **Punishing the reaction**: suppressing growling removes warning signs — the dog may go straight to biting
- **Inconsistent practice**: sporadic sessions undo progress — daily short sessions are essential
- **Ignoring management**: training without management sets your dog up for failure

## Success metrics

- **Reduced reaction intensity**: shorter duration, lower intensity responses
- **Faster recovery**: your dog recovers more quickly after triggers
- **Increased distance tolerance**: can handle triggers from closer range
- **Voluntary disengagement**: your dog chooses to look away or approach you instead of reacting

## Frequently asked questions

### Can reactive dogs be cured?

Reactivity can be significantly reduced and managed, but "cured" is rare — most dogs need ongoing management and occasional refresher training. The goal is a dog who can cope with triggers, not one who never notices them.

### How long does reactivity training take?

Weeks to months depending on severity — mild cases may improve in 4–6 weeks; severe cases need 3–6 months or more. Consistency is more important than speed.

### Is medication necessary for reactivity?

Not always — mild cases respond to behavior modification alone. Moderate to severe anxiety often benefits from medication combined with training. Consult a veterinarian.

### Can I train a reactive dog myself?

Yes, for mild to moderate cases with the right program and realistic expectations. Severe cases need professional guidance — don't risk making it worse.

## Bottom line

Reactivity is treatable but requires patience, correct methodology and realistic expectations. Online programs work for mild to moderate cases with proper support; severe cases need in-person professional help. The key is changing the emotional response, not suppressing the behavior — and never, ever punishing the warning signs.

*Related: [Online vs in-person training](/guides/online-vs-in-person-dog-training) · [Positive reinforcement](/guides/positive-reinforcement-vs-dominance-training) · [Product finder](/tools/dog-product-finder)*`,
};

// ---------- apply ----------
for (const [slug, body] of Object.entries(ARTICLES)) {
  const { data: item } = await sb.from("content_items").select("id,slug,workflow_status").eq("slug", slug).single();
  if (!item) { console.log(`MISSING ${slug}`); continue; }
  const { data: vers } = await sb.from("content_versions")
    .select("id,version_number,status,title,excerpt")
    .eq("content_item_id", item.id)
    .order("version_number", { ascending: false });
  const latest = vers?.[0];
  if (!latest) { console.log(`NOVERSION ${slug}`); continue; }

  if (latest.status === "draft") {
    const { error } = await sb.from("content_versions")
      .update({ body_markdown: body })
      .eq("id", latest.id);
    if (error) { console.log(`ERR ${slug}: ${error.message}`); continue; }
    console.log(`UPDATED draft v${latest.version_number} ${slug} (${body.split(/\s+/).length} words)`);
    continue;
  }

  const nextVersion = latest.version_number + 1;
  const { data: ex } = await sb.from("content_versions").select("id")
    .eq("content_item_id", item.id).eq("version_number", nextVersion).maybeSingle();
  if (ex) { console.log(`SKIP ${slug}: v${nextVersion} exists`); continue; }
  const { error } = await sb.from("content_versions").insert({
    content_item_id: item.id,
    version_number: nextVersion,
    title: latest.title,
    excerpt: latest.excerpt,
    body_markdown: body,
    status: "draft",
  });
  if (error) { console.log(`ERR ${slug}: ${error.message}`); continue; }
  console.log(`CREATED v${nextVersion} ${slug} (${body.split(/\s+/).length} words)`);
}
console.log("done");
