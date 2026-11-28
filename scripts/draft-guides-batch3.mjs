// Final two guide drafts (Sprint §6) — brings the buying-guide cluster to
// the 32-guide target. Drafts only; editorial review required.
// Run: node scripts/draft-guides-batch3.mjs [--dry-run]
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
    kind: "educational_guide",
    slug: "reactive-dog-training-online",
    title: "Reactive Dog Training Online: What Works and What to Avoid",
    excerpt: "Reactivity is common and treatable — but online programs vary enormously in quality. Here's how to choose one that actually helps leash-reactive dogs.",
    body: `## What 'reactive' actually means

Reactivity is a stress response — your dog is telling you *something in that moment is over threshold*. Barking, lunging and pulling at triggers (other dogs, people, bikes, doorbells) are symptoms, not bad character. Effective training changes the dog's **emotional response** to the trigger, not just the behaviour on top of it.

## Why online can work — and where it struggles

Online reactive-dog training works well when:

- The program teaches **desensitization and counter-conditioning** — gradual, sub-threshold exposure paired with good things — rather than just 'say no and redirect'.
- You can film and get feedback on **your timing and body language**, which matters as much as the dog's behaviour.
- Sessions are short, frequent and doable at home where the dog is comfortable.

It struggles when:

- The dog is over threshold in real time — you cannot do exposure therapy while your dog is mid-lunge. Some cases genuinely need in-person support for the first repetitions.
- The program is generic obedience with a 'reactivity' label bolted on.

## What to look for in a program

- **Clear methodology** — the instructor should explain *why* each exercise works, not just demonstrate it.
- **Threshold management** — good programs teach you to read stress signals (lip licking, yawning, freezing, whale eye) and work *below* trigger distance first.
- **Settle/settle-in-place foundations** — a dog that can relax on a mat outdoors transfers that skill to trigger situations.
- **Realistic timelines** — reactivity measured in weeks-to-months of consistent practice, not 'fix in 7 days'.
- **Qualified instructors** — credentialled (e.g., CCPDT, KPA-CTP, IAABC) or demonstrably experienced with reactive dogs specifically.

## Red flags

- Programs promising guaranteed results.
- Any technique built on corrections, leash pops or 'dominance' framing — these suppress behaviour without fixing the underlying anxiety and can make reactivity worse.
- Courses with no feedback loop — you film your sessions and get reviewed.

## Combining online with in-person

Many owners do both: online for the daily homework (decompression walks, treat-and-retreat games, threshold work in low-distraction environments) and occasional in-person sessions for real-world proofing around actual triggers.

*See our [online vs in-person training comparison](/guides/online-vs-in-person-dog-training) and [how to choose a training program](/guides/how-to-choose-an-online-dog-training-program) for deeper evaluation criteria.*

## When to escalate

If your dog's reactivity is intense (bites, extreme panic, can't recover after triggers), involve a certified behaviour consultant (IAABC or CCPDT) — some cases need behaviour-modification protocols an online course can't deliver alone. In rare cases medication from a vet behaviourist is the right call alongside training.`,
  },
  {
    kind: "educational_guide",
    slug: "dog-nail-care-essentials",
    title: "Dog Nail Care Essentials: Trimming, Grinding and Knowing When Enough Is Enough",
    excerpt: "Overgrown nails change how your dog walks and can cause joint pain — but most owners are nervous about cutting them. Here's the low-stress way.",
    body: `## Why nail care matters more than owners think

A dog's nails should just barely clear the ground when standing on a hard floor. When they click on tile or force the toes to splay, they change the dog's gait — the foot can't land flat, so stress moves up the leg into the wrist, elbow and shoulder. Chronic overgrowth is a quiet contributor to joint wear, especially in seniors and large breeds.

## How often to trim

Active dogs on hard surfaces (pavement, concrete) may self-maintain and need trims every **6–10 weeks**. Less active dogs, indoor dogs and seniors often need every **2–4 weeks**. The test is simple: if you can hear them on hard floors, they're long.

## Clipper or grinder?

- **Scissor-style clippers** — fast, precise, good for thick nails. Need a steady hand and good light.
- **Guillotine clippers** — easier on small-medium nails, can crush very thick ones if dull.
- **Rotary grinders (Dremel-style)** — slower but smoother, no sharp edge, better for dogs nervous about clippers. The noise takes desensitization.

Many owners use clippers for length and a grinder to round sharp edges.

## The anatomy that matters: the quick

The quick is the living part of the nail — it contains blood vessels and nerves. Cutting into it hurts and bleeds. In light nails the quick is visible as a pink core; in dark nails you can't see it, so **trim small amounts frequently** rather than large chunks rarely.

**If you nick the quick:** styptic powder or a styptic pencil stops the bleeding in seconds. Cornstarch or flour works in a pinch. Keep the dog calm and off the nail for a few minutes.

## Low-stress trimming routine

1. **Desensitize first** — handle paws daily for treats for a week before any cutting.
2. **One nail per session** initially — end on a good note, not a marathon.
3. **Treat every nail** — the paw-and-nail sequence predicts dinner.
4. **Do it after a walk** — a tired dog is a still dog.
5. **Two people if needed** — one holds and treats, one trims.

## What you can buy

A basic kit is cheap: clippers matched to your dog's nail thickness, styptic powder, and optionally a grinder. The expensive part isn't the tool — it's the 10 minutes of practice desensitization that makes trimming possible at all.

*For the wider home-grooming picture see our [essential grooming tools guide](/guides/essential-dog-grooming-tools-for-home-use). For dogs who won't tolerate handling at all, a groomer or vet tech can do nails in a normal appointment.*`,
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
    ai_notes: "Final guide draft (Implementation Sprint §6). Pending human editorial review.",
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
