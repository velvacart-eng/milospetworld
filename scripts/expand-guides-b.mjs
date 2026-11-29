// Long-form SEO expansion — batch B (3 guides). Published items get a new
// draft version; unpublished draft items get their latest draft rewritten.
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
"how-to-choose-an-online-dog-training-program": `Online dog training has gone from a compromise to a legitimate first choice for many owners — but the quality gap between programs is enormous. This guide gives you a concrete evaluation framework so you pick a program that actually teaches, not just one with a slick sales page.

## What online training can and can't do

**Online programs excel at**: teaching foundations (markers, rewards, management), explaining methodology, structured multi-week curricula, behaviour modification plans you run at home, and fitting around your schedule.

**Online programs struggle with**: hands-on skill correction (leash handling, timing of rewards), complex behavioural cases (severe reactivity, aggression), and accountability — if you're not self-motivated, recorded videos won't save you.

The honest rule: foundations and most everyday problems → online is fine. Aggression, severe anxiety, or anything safety-related → find an in-person certified professional. Our [online vs in-person comparison](/guides/online-vs-in-person-dog-training) goes deeper.

## The evaluation framework — check these before you pay

### 1. Methodology is stated and humane

Look for explicit commitment to reward-based, force-free methods — or at minimum, a clear explanation of their approach. Red flags: "alpha" language, dominance theory, recommendations for prong/shock/e-collars as primary tools, or guarantees like "fix reactivity in 7 days". Our [positive reinforcement vs dominance guide](/guides/positive-reinforcement-vs-dominance-training) explains why the distinction matters.

### 2. Curriculum structure is visible

A real program shows its syllabus: modules, lessons, progressions. Vague "lifetime access to hundreds of videos" is a content dump, not a course. Good programs sequence foundations → skills → proofing → real-world generalization.

### 3. Instructor credentials are specific

"Dog lover with 10 years experience" is marketing. Look for certifications (CCPDT, KPA, IAABC, CPDT-KA), named instructors with verifiable backgrounds, or published methodology. Several programs we assess — [Pupford](/products/pupford-academy), [3 Lost Dogs](/products/three-lost-dogs-academy), [Dunbar Academy](/products/dunbar-academy) — publish instructor credentials you can verify.

### 4. Support and feedback exist

The difference between a course and YouTube: can you ask questions? Options range from community forums to live Q&A to personal coaching. Programs with no feedback channel leave you stuck when your dog doesn't match the demo dog.

### 5. Price matches the format

A $10/month video library and a $300 coached program are different products. Know which you're buying. Monthly subscriptions (most programs in our [catalogue](/products)) suit beginners testing the waters; structured cohorts suit specific goals like puppy foundations or reactivity.

## Matching the program to your situation

- **New puppy owner**: a structured foundations program covering socialisation, house training and bite inhibition — see [online puppy programs](/guides/best-online-puppy-training-programs).
- **Adolescent/adult with basic issues**: a self-paced library with modules on leash manners, recall and impulse control.
- **Reactivity or anxiety**: look for programs with a dedicated behaviour professional on staff, not just general trainers — and keep in-person assessment on the table.
- **Multi-dog or specific goals** (sports, service tasks): specialised programs or a sports club will outperform generic courses.

## Questions to ask before buying

1. What certification do your instructors hold?
2. Can I see the full curriculum before paying?
3. What does support look like — forum, live calls, or one-on-one?
4. What's the refund policy if it doesn't fit my dog?
5. Does the program cover my specific issue (reactivity, puppy, senior dog)?

## Common mistakes

- **Buying before checking the curriculum** — sales pages sell outcomes, syllabi reveal substance.
- **Expecting a program to replace practice** — 20 minutes of daily training beats any course watched passively.
- **Choosing the cheapest option for a serious behaviour problem** — false economy when the case needs professional eyes.
- **Ignoring the refund window** — use it; a good program is confident enough to offer one.

## Frequently asked questions

### Are online dog training programs worth it?

For foundations and common issues, yes — especially subscription libraries with structured curricula. For aggression or severe behaviour cases, use online for education but get in-person professional guidance for the actual treatment plan.

### How much should a good program cost?

Self-paced libraries typically run $10–30/month; coached or cohort programs $100–500+. Price correlates loosely with support level, not necessarily quality — evaluate the framework above regardless of cost.

### Can online training fix leash pulling or recall?

Yes, for most dogs — these are foundation skills well-suited to video instruction plus your daily practice. See our [leash pulling guide](/guides/how-to-stop-leash-pulling) for the core method any good program will teach.

### What age should a dog start online training?

Puppies benefit from day one (socialisation-focused programs exist); adult dogs can start anytime. The dog doesn't need to be "trained" to begin — programs assume a blank slate.

## Bottom line

Choose a program with a visible humane methodology, a real syllabus, credentialed instructors and a support channel — then commit to daily practice. For most owners, a reputable online program plus consistent work beats an expensive course you attend twice. Browse our assessed programs in the [training catalogue](/products) or let the [product finder](/tools/dog-product-finder) match one to your dog.

*Related: [Online vs in-person training](/guides/online-vs-in-person-dog-training) · [Online puppy programs](/guides/best-online-puppy-training-programs) · [How we research](/how-we-research)*`,

"separation-anxiety-in-dogs": `Separation anxiety is one of the most distressing problems a dog owner can face — destructive behaviour, nonstop barking, and genuine panic when you're away. The good news: it's manageable with a systematic, reward-based approach. The bad news: quick fixes marketed online usually make it worse. Here's what actually works.

## Recognising separation anxiety vs. normal alone-time behaviour

**Likely separation anxiety**: destruction focused on exit points (doors, windows), vocalisation that starts as soon as you leave, elimination indoors despite being house-trained, and symptoms that occur *only* when left alone. The dog is genuinely panicking.

**Probably not anxiety**: chewing that happens when you're home but not watching, barking at outside stimuli, accidents in a dog that's still learning house training, or "guilty" expressions on your return (which are actually appeasement behaviours, not guilt).

If you're unsure, film your dog when you leave — video reveals what you can't see. Persistent vocalisation or destruction in your absence warrants a vet visit first to rule out medical causes.

## Why punishment makes it worse

Scolding a dog for destruction they did while you were gone teaches nothing — they can't connect the punishment to the earlier behaviour. It does, however, raise their baseline anxiety around you leaving. Anxiety is treated with gradual exposure and safety, never corrections.

## The treatment framework: systematic desensitization

The core principle: your departure cues (keys, shoes, bag) currently predict panic. You need to break that association by making departures boring and absences gradually longer.

**Step 1 — Departure cue neutrality.** Pick up your keys, put on your shoes, grab your bag — then sit back down. Repeat daily until these cues stop triggering arousal. Do this for several days before touching duration.

**Step 2 — Absence ladder.** Create a ladder of absences starting trivially easy: step out for 5 seconds, return before your dog reacts. Then 10 seconds, 30 seconds, 1 minute, 5 minutes... Each rung only advances when your dog remains relaxed at the previous one. This may take days or weeks per rung — that's normal.

**Step 3 — Vary the routine.** Don't always leave the same way. Sometimes go out the back, sometimes the front. Sometimes take the car keys, sometimes not. Predictability is what you're dismantling.

**Step 4 — Build a positive alone-time association.** Stuff a food puzzle (a [KONG Wobbler](/products/kong-wobbler) or [Toppl](/products/west-paw-toppl) works well) as you leave — food appears only when you go. Pair this with a comfortable, safe resting spot.

**Step 5 — Medication and professional support when needed.** Severe cases often need pharmaceutical support from a vet (clomipramine, fluoxetine, or situational medications) alongside behaviour modification. A veterinary behaviourist can design the plan; see our guide to [choosing an online training program](/guides/how-to-choose-an-online-dog-training-program) for structured options.

## Management while you train

- **Never leave an anxious dog unsupervised** where they can hurt themselves or destroy your home — use a crate *only* if your dog already finds it safe (forced crating can worsen panic).
- **Exercise before departures** — a tired dog has less fuel for panic.
- **Don't make a production of leaving or returning** — calm, low-key transitions teach that departures are unremarkable.
- **Consider a dog walker or daycare** for long absences during treatment — splitting the day prevents the anxiety from compounding.

## What doesn't work (despite the marketing)

- **Thunder shirts alone** — mild comfort at best; useful as an adjunct, useless as treatment.
- **Leaving the TV/radio on** — dogs don't watch TV; the noise may mildly mask outside sounds but doesn't address the panic.
- **Crate training as a cure** — confinement can intensify panic in dogs who already fear isolation.
- **"Dominance" approaches** — ignoring the dog until they "earn" attention, or punishment on return, increases anxiety.

## When to escalate

See a veterinarian or veterinary behaviourist if: your dog injures themselves, vocalisation/destruction is extreme, the anxiety generalises to other absences (crating, being in another room), or you've made consistent progress for 6+ weeks without improvement. Medication plus systematic desensitization is the evidence-based combination for moderate-to-severe cases.

## Frequently asked questions

### How long does separation anxiety treatment take?

Weeks to months depending on severity — the absence ladder can't be rushed without causing setbacks. Most dogs show meaningful improvement within 6–8 weeks of consistent daily practice.

### Will my dog ever be "cured"?

Many dogs reach a point where normal absences cause no distress. Some need ongoing management (medication, routine stability) — that's a successful outcome, not a failure.

### Should I get another dog for company?

Usually no — a second dog doesn't fix the panic and can transfer anxiety or create new problems. Treat the existing dog's anxiety first.

### Is separation anxiety more common in certain breeds?

It occurs across breeds, but Velcro-type companion breeds (Labrador, Golden Retriever, German Shepherd, Border Collie) are over-represented. Any dog can develop it, often after a schedule change or traumatic event.

## Bottom line

Separation anxiety is treatable — but only with patience, a graduated absence plan, and management in the meantime. Start by filming a departure, rule out medical causes with your vet, then build the absence ladder slowly. For severe cases, combine behaviour work with veterinary support. Your dog's panic is real suffering; the treatment is worth the effort.

*Related: [Mental stimulation](/guides/how-to-keep-your-dog-mentally-stimulated) · [Enrichment products](/guides/best-dog-enrichment-products) · [Product finder](/tools/dog-product-finder)*`,

"best-toys-for-heavy-chewers": `If your dog destroys every toy within a week, you're not buying wrong — you're buying for the wrong durability class. This guide separates toys that genuinely survive aggressive chewers from products marketed as "indestructible" that aren't, and matches toy types to chewing styles.

## Know your chewer first

"Heavy chewer" covers very different dogs:

- **Power chewers**: large jaws, chew to crush (many working and guarding breeds)
- **Shred chewers**: rip fabric and plush apart (often terrier-type or high-drive dogs)
- **Crunch chewers**: bite hard but less destructively; nylon and rubber hold up
- **Puppy chewers**: need softer toys that won't damage adult teeth

The fix differs: power chewers need dense rubber or canvas; shred chewers need minimal fabric; crunch chewers handle nylon. Buying a plush toy for a shredder is wasted money no matter the brand.

## What actually survives — by material

### Dense rubber (the heavy-chewer gold standard)

Solid rubber toys like the [KONG Classic](/products/kong-classic-dog-toy), [West Paw Toppl](/products/west-paw-toppl) and [Goughnuts MAXX](/products/goughnuts-maxx) are the benchmark. Look for:

- One-piece or minimal-seam construction (seams are failure points)
- Dense, firm rubber — it should barely flex under strong pressure
- A shape your dog can't get a purchase point on to pry apart
- Floatable/non-toxic materials if they'll be used around water or left unsupervised

Goughnuts adds a lifetime replacement guarantee — the strongest durability promise in the category, which tells you something about their confidence.

### Corduroy/textured rubber

Products like the [KONG Flyer](/products/kong-flyer) and Wubba use textured rubber or corduroy that satisfies chewing while resisting shredding. Good middle ground for dogs that destroy plush but find solid rubber boring.

### Rope and tug toys

Braided cotton or fleece ropes (like the [Nina Ottosson Dog Brick](/products/nina-ottosson-dog-brick) style tug setups) survive surprisingly well for interactive tug — but expect to replace them eventually, and never leave them unsupervised (ingested threads cause intestinal blockages).

### What to avoid for heavy chewers

- **Plush/stuffed toys** — eyes, squeakers and stuffing become hazards within minutes
- **Latex or thin rubber** — shreds faster than dense rubber
- **Vinyl/plastic toys** — can crack into sharp pieces
- **Anything with glued-on parts** — eyes, buttons, tags are ingestion risks
- **"Indestructible" marketing claims** — no toy is; the honest ones say "durable for most chewers" and offer replacements

## Matching toys to your dog's style

- **Power chewer + fetcher**: [Chuckit Ultra Ball](/products/chuckit-ultra-ball) (solid rubber ball) or [KONG Flyer](/products/kong-flyer)
- **Power chewer + solo chewer**: [KONG Classic](/products/kong-classic-dog-toy) or [Toppl](/products/west-paw-toppl) — stuff with food for lasting engagement
- **Shredder**: rope tug or dense rubber only — nothing fabric-based
- **Interactive chewer**: [Outward Hound Hide-a-Squirrel](/products/outward-hound-hide-a-squirrel) survives moderate chewers but shredders will destroy it
- **Senior or dental issues**: softer rubber still works — adjust size down for weaker jaws

## Safety rules that matter more than durability

- **Supervise new toys** until you know how your dog attacks them
- **Inspect weekly** for cracks, thinning or loose threads — retire at the first sign
- **Size up**: a toy should be too big to swallow whole — if it fits entirely in your dog's mouth, it's too small
- **No unsupervised play** with rope, plush or any toy your dog is actively destroying
- **Rotating toys** prevents boredom destruction — keep 4–5 favourites and swap weekly

## When toys aren't enough

Heavy chewing is often a management issue, not a toy issue:

- **Puppies** chew to explore — provide appropriate outlets and puppy-proof the environment ([puppy supplies guide](/guides/essential-puppy-supplies-new-dog-owners))
- **Boredom chewing** responds to [mental stimulation](/guides/how-to-keep-your-dog-mentally-stimulated) and exercise, not tougher toys
- **Anxiety chewing** needs the underlying issue addressed — see [separation anxiety](/guides/separation-anxiety-in-dogs)
- **Behavioural chewing** (destruction while you're home) may need a trainer — our [online training guide](/guides/how-to-choose-an-online-dog-training-program) can help you find one

## Frequently asked questions

### What is the most durable dog toy?

For most heavy chewers, solid dense rubber — KONG Classic, West Paw Zogoflex/Toppl, and Goughnuts MAXX are the consistent survivors. No toy survives every dog forever; the goal is maximum lifespan per dollar.

### Are expensive toys worth it for chewers?

Usually yes — a $25 KONG that lasts 6 months beats five $6 toys that die weekly. Calculate cost-per-week, not sticker price.

### Can heavy chewers have plush toys?

Only under supervision, and choose low-pile designs with minimal attachments. For most power chewers, plush is a shredding hazard, not enrichment.

### How do I stop my dog destroying toys instantly?

Identify the chewing style first (shred vs crush vs crunch), then match material — most "instant destruction" is a material mismatch, not a training problem. Rotate toys to keep them novel.

## Bottom line

Match toy material to chewing style: dense rubber for power chewers, rope for tuggers, textured rubber for the middle ground. Supervise new toys, inspect regularly, size up generously, and treat chronic destruction as a management or training issue rather than a toy-shopping problem. Our [product finder](/tools/dog-product-finder) can match toys to your dog's specific profile.

*Related: [Safe toy checklist](/guides/how-to-choose-safe-dog-toys) · [Enrichment products](/guides/best-dog-enrichment-products) · [Toy comparisons](/compare/fetch-toys)*`,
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
