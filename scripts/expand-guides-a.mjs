// Long-form SEO expansion — batch A (3 guides). Creates v3 drafts on published
// items / rewrites v1 drafts on unpublished items. Drafts only — owner review.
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
"how-to-choose-a-no-pull-dog-harness": `If your dog pulls on lead, the right no-pull harness can make walks safer and calmer within days — but only if you match the harness type to your dog's size, shape and pulling style. This guide explains the three main designs, how to fit them properly, and when a harness is (and isn't) the right tool.

## Why dogs pull — and what a harness can actually fix

Pulling is usually not disobedience. Dogs pull because the world is exciting, because they haven't learned that slack lead = good things happen, or because of excitement/anxiety that makes them forge forward. A no-pull harness works by changing the mechanics: front-clip designs gently steer your dog sideways when they surge ahead, removing the satisfaction of straight-line pulling and making it physically easier for them to walk beside you.

What a harness cannot do: teach loose-leash walking from scratch, fix reactivity to other dogs, or replace training. Think of it as training wheels — a management and teaching aid, not a permanent fix.

## The three harness types, honestly compared

| Type | How it works | Best for | Watch out for |
|---|---|---|---|
| **Back-clip** | Ring on the back; dog can still pull into it | Calm walkers, dogs that don't pull hard, scent work | Little mechanical advantage against pulling |
| **Front-clip** | Chest strap redirects dog sideways when they pull | Most pullers — the standard recommendation | Can cause slight chafing if fit is poor; some dogs learn to lean into it |
| **Dual-clip** | Front + back rings; use front for training, back for settled walks | Versatile households, strong pullers | Slightly more complex to fit |

Head halters (like the Gentle Leader) are a fourth category — they guide the head, which gives the most control — but they require careful conditioning so the dog accepts them willingly. We cover them in our [harness selection guide](/guides/how-to-choose-the-right-dog-harness) and [no-pull harness comparison](/compare/no-pull-dog-harnesses).

## How to fit a no-pull harness correctly

Poor fit causes chafing, escape attempts and "harness rejection" — dogs that refuse to walk in gear they dislike. Follow this checklist:

1. **Measure the girth** at the widest part of the ribcage, just behind the front legs — not at the belly.
2. **Adjust so you can fit two fingers** under the straps; snug enough that the harness doesn't rotate or bunch.
3. **Check the chest piece** sits flat, not digging into the armpits or throat.
4. **Do a movement test**: have your dog sit, lie down, and walk — straps shouldn't bind anywhere.
5. **Supervise the first few wears** and check for rub marks after each walk.

## Matching the harness to your dog

- **Small dogs and puppies**: lightweight front-clip or step-in designs; avoid heavy padded harnesses that overwhelm them.
- **Medium pullers**: a well-fitted front-clip or dual-clip harness covers most cases.
- **Large, powerful pullers**: dual-clip with a sturdy chest strap; pair with a front-clip for training sessions. See our picks for [harnesses for large dogs](/guides/best-harnesses-for-large-dogs).
- **Deep-chested or barrel-chested breeds** (Greyhounds, Boxers, Dachshunds): measure carefully — generic sizing fails on unusual body shapes.
- **Escape artists**: a properly fitted harness with a belly strap beats any collar.

## The honest limitations

- A harness reduces pulling but doesn't eliminate the need for [loose-leash training](/guides/how-to-stop-leash-pulling). Budget 2–4 weeks of short, reward-based sessions.
- Front-clip harnesses can make some dogs spin or zigzag at first — that's the steering working; reward them for recovering to your side.
- No harness fixes medical causes of pulling. Sudden onset pulling in an older dog warrants a vet check.
- "No-pull" marketing is aspirational — every harness requires an owner who rewards position.

## Common mistakes

- **Using the back clip for training** — it gives the dog something solid to pull against.
- **Buying by weight alone** — chest depth and neck shape matter as much as size.
- **Ditching the harness the moment pulling improves** — fade it gradually or keep using it; consistency prevents regression.
- **Pairing a harness with a retractable leash** — the two tools work against each other.

## Frequently asked questions

### Is a no-pull harness cruel?

No — a correctly fitted harness is comfortable and safe. Avoid anything that chokes, pins the legs, or restricts shoulder movement. Head halters need conditioning but are humane when introduced properly.

### Harness or collar for pulling?

For pulling specifically, a front-clip harness is the better tool. Collars concentrate force on the trachea and are best reserved for dogs with reliable leash skills. Never use a collar-tightening/choke design.

### How long until a harness stops the pulling?

The harness helps immediately by changing mechanics, but walking politely takes consistent training — typically a few weeks of short daily sessions. See our step-by-step in [how to stop leash pulling](/guides/how-to-stop-leash-pulling).

### What should I look for in a quality harness?

Padded chest and belly straps, adjustable at multiple points, durable hardware (metal or reinforced plastic buckles), reflective trim for night walks, and machine-washable materials. Our [harness comparison](/compare/no-pull-dog-harnesses) evaluates specific products.

## Bottom line

Choose a front-clip or dual-clip harness sized to your dog's actual chest measurement, fit it with two fingers of slack, and pair it with short reward-based training sessions. The right harness makes every other training tool work better — but the walking skill still comes from practice, not padding.

*Related: [Dog walking essentials](/guides/dog-walking-essentials) · [Product finder](/tools/dog-product-finder) · [How we research](/how-we-research)*`,

"how-to-stop-leash-pulling": `Leash pulling is the most common walking complaint dog owners face — and one of the most fixable. This guide gives you a reward-based training plan that works for most dogs, plus honest guidance on when equipment or professional help is the better answer.

## Why dogs pull (and why punishment backfires)

Dogs pull forward because it works: moving toward interesting smells, people and sights is its own reward. Yanking back, leash corrections and "alpha" techniques suppress the behaviour briefly but damage trust and can create fear-based responses. Dogs trained with rewards learn that walking near you pays better than forging ahead — and that lesson lasts.

## Before you start: set up for success

- **Pick a low-distraction environment**: your hallway, backyard or empty street beats a busy park for early sessions.
- **Use high-value rewards**: pea-sized soft treats your dog loves, delivered within a second of the behaviour you want.
- **Keep sessions short**: 5–10 minutes, 2–3 times daily, beats one long frustrating walk.
- **Bring the right gear**: a front-clip or dual-clip harness (see [how to choose a no-pull harness](/guides/how-to-choose-a-no-pull-dog-harness)) and a standard 4–6 ft leash — never a retractable.
- **Manage energy first**: a dog that hasn't exercised all day cannot focus. A tired dog learns faster.

## The core method: be a tree, then be a magnet

**Step 1 — Stop moving when they pull.** The moment the leash goes taut, plant your feet. Don't drag them back — just be immovable. Most dogs notice within seconds.

**Step 2 — Mark and reward the slack.** The instant the leash loosens — even briefly — mark with a clicker or "yes!" and deliver a treat at your leg.

**Step 3 — Move forward only on slack.** Resume walking the moment the leash is loose. If they surge again, stop again. You're teaching one rule: *slack = movement and food*.

**Step 4 — Add the "check-in".** Once your dog is watching you occasionally, reward eye contact and voluntary turns toward you. This builds engagement, not just compliance.

**Step 5 — Proof it everywhere.** Graduate to slightly more distracting environments gradually — driveway → quiet street → park edge → busy trail. Each level may need the rules reset.

## Equipment that supports the training

- **Front-clip harness**: gently redirects pullers sideways; see our [no-pull harness guide](/guides/how-to-choose-a-no-pull-dog-harness) and [comparison](/compare/no-pull-dog-harnesses).
- **Head halter**: maximum control for strong pullers, but condition it over several days before walking.
- **Treat pouch**: hands-free delivery keeps rewards instant.
- **Long line (15–30 ft)**: for decompression walks where you want freedom without losing recall — not for loose-leash training.

## Troubleshooting common problems

- **"My dog pulls harder when I stop"**: they're frustrated, not defiant. Keep sessions ultra-short and reward any voluntary slack, however brief.
- **"They only listen at home"**: that's normal — proofing takes weeks. Revert to easier environments and rebuild.
- **"Pulling is really excitement/reactivity"**: if your dog is lunging at triggers (other dogs, bikes, people), this is a behaviour issue that needs a systematic desensitization plan — consider a [reward-based trainer](/training) for a tailored program.
- **"My dog is a sled dog / scent hound"**: breeds built to pull and track need outlet sports (canicross, nosework) alongside loose-leash training — their genetics won't disappear, but the walking rule still applies.

## When to get professional help

Consult a certified positive-reinforcement trainer (CCPDT, KPA or equivalent) if: pulling is accompanied by aggression, your dog is too strong to manage safely, progress stalls after 4–6 weeks of consistent practice, or you suspect an underlying anxiety issue. Online programs like [Pupford](/products/pupford-academy) or [3 Lost Dogs](/products/three-lost-dogs-academy) can also structure this work if in-person training isn't accessible.

## Frequently asked questions

### How long does loose-leash training take?

Most dogs show improvement in 2–4 weeks of daily short sessions; reliability in distracting environments takes 2–3 months. Consistency matters more than session length.

### Should I use a collar or harness?

A well-fitted front-clip harness is the better training tool for pullers — it gives mechanical advantage without concentrating pressure on the neck. Collars are fine for dogs with solid leash skills.

### Is my dog being stubborn?

Probably not — pulling is self-rewarding behaviour, not defiance. The fix is making your side of the equation more rewarding, which the method above does.

### Can an older dog learn this?

Yes — dogs of any age learn loose-leash walking. Older dogs may need more patience and shorter sessions, but the principles are identical.

## Bottom line

Leash pulling fades when slack becomes the most rewarding state on the walk. Stop when they pull, reward the slack, move on loose leash, and practise daily in progressively harder environments. Pair it with a front-clip harness and keep sessions short — and if progress stalls, bring in a qualified reward-based trainer rather than escalating to corrections.

*Related: [No-pull harness guide](/guides/how-to-choose-a-no-pull-dog-harness) · [Dog walking essentials](/guides/dog-walking-essentials) · [Product finder](/tools/dog-product-finder)*`,

"essential-puppy-supplies-new-dog-owners": `Bringing home a puppy is exciting — and the internet will happily sell you forty things you don't need. This checklist covers what actually matters for the first weeks: the essentials, the nice-to-haves, and the purchases you can safely skip.

## The non-negotiables

**Food and bowls.** Pick a complete puppy-formulated food appropriate for your dog's expected adult size, and stainless steel or ceramic bowls — plastic scratches and harbours bacteria. Our guide to [choosing a comfortable dog bed](/guides/how-to-choose-a-comfortable-dog-bed) covers resting gear; for feeding, see [portable bowls](/guides/best-portable-dog-bowls-and-bottles) for travel.

**Crate.** A correctly sized crate is the single most useful piece of puppy equipment — it aids house training, prevents destructive chewing, and gives your puppy a safe den. See [crate training step by step](/guides/crate-training-your-dog) before you use it.

**Collar, ID tag and lead.** A lightweight buckle collar with an engraved tag, plus a standard 4–6 ft lead. Skip retractable leads entirely for puppies — they're dangerous at this stage.

**Puppy pads (optional but useful).** For apartment living or the first weeks, pads under a consistent spot reduce accidents indoors. Transition to outdoor-only when your puppy is ready.

**Chew toys — several kinds.** Puppies explore the world with their mouths. Provide at least three textures: a soft plush toy for comfort, a rope tug for interactive play, and a durable chew (KONG Puppy or similar — see our [KONG Classic assessment](/products/kong-classic-dog-toy)) that can be stuffed with food.

**Enzyme cleaner.** Regular cleaners don't remove the scent that draws puppies back to accident spots. An enzymatic cleaner (or a baking-soda/vinegar routine) is essential for house training.

## Highly recommended

- **Puppy gate or exercise pen**: limits access without confinement; useful in kitchens and bedrooms.
- **Grooming kit**: slicker brush, nail clippers, puppy shampoo. Nail trims start early — see [nail care essentials](/guides/dog-nail-care-essentials).
- **Training treats**: tiny, soft, high-value — pea-sized and delivered fast.
- **Clicker or marker word**: optional but accelerates learning; see [positive reinforcement basics](/guides/positive-reinforcement-vs-dominance-training).
- **Harness for walks**: puppies should not pull against a collar; a lightweight front-clip harness is ideal. See [puppy harness guide](/guides/best-harnesses-for-puppies).
- **Poop bags**: biodegradable, obviously.

## Skip these (for now)

- **Expensive beds** — puppies chew them; a crate mat or old towel suffices until adulthood.
- **Many toys at once** — rotate 4–5 favourites; too many toys means none is special.
- **Puppy clothes** (except for very small breeds or cold climates) — most puppies don't need them.
- **Complex training gear** — a class or online program (see [online puppy training](/guides/best-online-puppy-training-programs)) beats a wall of equipment.

## A note on socialisation

The most important "supply" isn't a product — it's safe, positive exposure to people, dogs, sounds and surfaces during the critical socialisation window (roughly 3–14 weeks). Carry treats everywhere. See [reading dog body language](/guides/reading-dog-body-language) so you can read stress signals in your puppy and the dogs you meet.

## Frequently asked questions

### How many toys does a puppy need?

Three to five rotating favourites is plenty — one comfort plush, one tug/rope, one durable chew, one puzzle feeder, and one fetch toy when they're ready.

### When should I start training?

Day one. Basic manners — name recognition, sit, crate comfort, bite inhibition — can start the day you bring your puppy home. Formal programs can wait until vaccinations are further along.

### What size crate does a puppy need?

Big enough to stand, turn and lie down — but no bigger. Use a divider in a larger crate; too much space encourages soiling one end and sleeping in the other.

### Do I need puppy pads?

Not strictly — many puppies learn outdoor-only faster. Pads help in apartments or during the first weeks; just don't let pad training delay outdoor training.

## Bottom line

Buy less than you think: food, crate, collar/ID, lead, three kinds of toys, enzyme cleaner, treats and a safe grooming kit covers the first month. Spend the savings on puppy classes or a reputable online program — training is the purchase that shapes everything else.

*Related: [Puppy harnesses](/guides/best-harnesses-for-puppies) · [Crate training](/guides/crate-training-your-dog) · [Dog product finder](/tools/dog-product-finder)*`,
};

// ---------- apply ----------
for (const [slug, body] of Object.entries(ARTICLES)) {
  const { data: item } = await sb.from("content_items").select("id,slug,workflow_status").eq("slug", slug).single();
  if (!item) { console.log(`MISSING ${slug}`); continue; }
  const { data: vers } = await sb.from("content_versions")
    .select("version_number,status,title,excerpt")
    .eq("content_item_id", item.id)
    .order("version_number", { ascending: false });
  const latest = vers?.[0];
  if (!latest) { console.log(`NOVERSION ${slug}`); continue; }
  const nextVersion = item.workflow_status === "published" ? latest.version_number + 1 : latest.version_number;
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
  const words = body.split(/\s+/).length;
  console.log(`CREATED v${nextVersion} ${slug} (${words} words, item=${item.workflow_status})`);
}
console.log("done");
