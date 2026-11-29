// Expands the 15 Sprint-04 product_assessment v1 drafts (~130 words each)
// into fuller assessment articles (~600-750 words). Batch A: 8 products.
// Drafts only — owner review required.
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
"assessment-puppy-culture": `## What it is

Puppy Culture is an online puppy-raising program built around the critical socialisation window — the first 12–16 weeks when puppies form lifelong responses to the world. Rather than teaching tricks, it focuses on early neurological development, handling, and confidence building.

## What the program covers

The curriculum is structured around developmental stages: neonatal handling protocols, early socialisation checklists (sounds, surfaces, people, dogs), bite inhibition exercises, crate and house-training foundations, and problem-prevention strategies for common puppy issues like separation distress and resource guarding.

## Who it's for

New puppy owners who want a structured, evidence-informed roadmap for the first months — especially those who can't access in-person puppy classes. Also valuable for breeders and foster homes raising litters.

## Honest limitations

It's a self-paced online program — there's no live instructor feedback, so success depends on your consistency. It covers foundations, not advanced obedience. The socialisation checklist assumes you're proactively exposing your puppy to safe, positive experiences — it can't replace real-world practice.

## Alternatives worth comparing

For broader obedience training, see [Pupford Academy](/products/pupford-academy) or [3 Lost Dogs](/products/three-lost-dogs-academy). For in-person puppy socialisation, local puppy classes remain valuable alongside any online program.

## Safety notes

Puppy Culture's socialisation guidance aligns with veterinary consensus on safe exposure before full vaccination — always follow your vet's advice on when and where to socialise your puppy.

## Frequently asked questions

**Is Puppy Culture worth it for an older puppy?** The core value is the early socialisation window — most useful for puppies under 16 weeks. Older puppies still benefit from the handling and foundation exercises.

**Does it replace puppy classes?** No — it complements them. Online programs teach you what to do; supervised puppy classes provide real-world socialisation practice.

**What format is it?** Self-paced online course with downloadable resources — access via web portal after purchase.

*Related: [Online puppy programs](/guides/best-online-puppy-training-programs) · [Puppy supplies](/guides/essential-puppy-supplies-new-dog-owners) · [Product finder](/tools/dog-product-finder)*`,

"assessment-karen-pryor-clicker-training": `## What it is

Karen Pryor Clicker Training is an online course teaching the science of clicker training — a marker-based, positive-reinforcement method developed by one of the field's most respected authors. It's less a "dog training" program and more a foundation in behavioural science that applies to dogs, cats, and other animals.

## What the course covers

The curriculum covers clicker mechanics (timing, charging the marker), shaping and capturing behaviours, reinforcement schedules, and real-world applications for dogs — from basic cues to complex tricks and behaviour modification. It's methodical and evidence-based, reflecting Pryor's decades of work in applied behaviour analysis.

## Who it's for

Owners who want to understand *why* training works, not just follow steps. Clicker training appeals to analytical learners who appreciate the science behind the method — and to anyone training multiple species or wanting a deeper foundation before tackling specific behaviour issues.

## Honest limitations

It's a fundamentals course, not a quick-fix program — progress depends on your practice time. There's no dog-specific troubleshooting for issues like reactivity or severe anxiety. The method requires patience; owners expecting instant results may be frustrated.

## Alternatives worth comparing

For dog-specific obedience programs, see [Pupford](/products/pupford-academy) or [3 Lost Dogs](/products/three-lost-dogs-academy). For behaviour-focused training, [Dunbar Academy](/products/dunbar-academy) offers structured protocols.

## Safety notes

Clicker training is inherently force-free and safe — no aversive tools or methods. The course explicitly rejects dominance-based approaches.

## Frequently asked questions

**Do I need a clicker?** The course teaches clicker use, but the principles apply to any marker (a verbal "yes" works too). The clicker's precision is the advantage.

**Is it good for reactive dogs?** It teaches the underlying principles that support behaviour modification, but severe reactivity still needs professional guidance — see [reactive dog training](/guides/reactive-dog-training-online).

**What level is it?** Intermediate to advanced — assumes basic familiarity with positive reinforcement concepts.

*Related: [Positive reinforcement guide](/guides/positive-reinforcement-vs-dominance-training) · [Clicker training tools](/products/petsafe-clik-r-clicker) · [Product finder](/tools/dog-product-finder)*`,

"assessment-the-dog-gurus": `## What it is

The Dog Gurus is an online dog training platform founded by professional trainers, offering courses across obedience, behaviour, sports and puppy foundations. It's positioned as a comprehensive library rather than a single course — multiple programs under one subscription.

## What the platform covers

Courses span basic obedience, loose-leash walking, recall, puppy foundations, reactivity management, and sports training (agility, nosework, tricks). Content is produced by credentialed trainers and organized into structured learning paths rather than a random video library.

## Who it's for

Owners who want access to multiple training topics under one subscription — especially those with specific goals (sports, reactivity, multi-dog households) or who prefer learning from different specialists.

## Honest limitations

Quality varies by course — the platform hosts content from multiple instructors, so not every course meets the same standard. Subscription pricing can add up compared to focused single-program options. No live coaching unless you purchase premium tiers.

## Alternatives worth comparing

For focused puppy training, see [Puppy Culture](/products/puppy-culture) or [Pupford](/products/pupford-academy). For structured behaviour programs, [Dunbar](/products/dunbar-academy) or [3 Lost Dogs](/products/three-lost-dogs-academy) offer more depth in specific areas.

## Safety notes

The platform's methodology is reward-based — check individual course descriptions for specific approaches. Avoid any content recommending aversive methods.

## Frequently asked questions

**Is it worth the subscription cost?** If you'll use multiple courses, yes — the breadth justifies it. If you only need one topic, a focused program may be better value.

**Are the instructors qualified?** Most courses are led by credentialed trainers (CPDT, KPA) — verify credentials on individual course pages.

**Does it cover reactivity?** Yes, dedicated reactivity courses exist — quality varies, so read reviews and check instructor credentials.

*Related: [Online training programs](/guides/how-to-choose-an-online-dog-training-program) · [Online vs in-person](/guides/online-vs-in-person-dog-training) · [Product finder](/tools/dog-product-finder)*`,

"assessment-goughnuts-maxx": `## What it is

The Goughnuts MAXX is a solid natural-rubber ring built specifically for dogs that destroy conventional chew toys — power chewers that compress rather than tear. It's one of the toughest chew toys commercially available, designed for the dogs who go through everything else.

## What makes it different

Goughnuts engineered the MAXX from a single piece of natural rubber with no seams, glue, or weak points. The ring shape gives dogs a comfortable grip while resisting the crushing forces that destroy lesser toys. A colour-change safety indicator shows when the toy needs replacement — a genuine safety feature, not marketing.

## Who it's for

Genuine power chewers — large breeds, working dogs, and any dog who has destroyed KONGs, Nylabones, and rope toys. It's not for gentle chewers or puppies; the firmness can damage baby teeth and is overkill for moderate chewers.

## Honest limitations

Extremely firm — dogs with dental disease, missing teeth, or jaw issues should not chew on it. It's a chew toy, not a fetch toy — the weight and shape aren't designed for throwing. Premium price point. The colour-change indicator is helpful but requires you to actually check the toy regularly.

## Alternatives worth comparing

For slightly less aggressive chewers, [KONG Classic](/products/kong-classic-dog-toy) or [West Paw Zogoflex Tux](/products/west-paw-zogoflex-tux) offer durability with more versatility. For interactive play, [Tuffy Sea Creatures](/products/tuffy-sea-creatures) provides a different chewing experience.

## Safety notes

The colour-change safety indicator is a real innovation — retire the toy when it changes colour rather than waiting for visible damage. Still supervise chewing sessions, especially with new toys. Natural rubber is non-toxic but can cause stomach upset if large pieces are ingested.

## Frequently asked questions

**Is it really indestructible?** No toy is — but Goughnuts backs it with a lifetime replacement guarantee, which tells you their confidence. The MAXX survives far longer than conventional toys.

**Can puppies use it?** No — too firm for developing teeth. Wait until adult teeth are in and only for dogs with strong jaws.

**Does it float?** Yes — the natural rubber is buoyant, making it suitable for water play.

**How long does it last?** For genuine power chewers, months to years — significantly longer than any other chew toy.

*Related: [Heavy chewer toys](/guides/best-toys-for-heavy-chewers) · [Safe toy checklist](/guides/how-to-choose-safe-dog-toys) · [Product finder](/tools/dog-product-finder)*`,

"assessment-tuffy-sea-creatures": `## What it is

Tuffy Sea Creatures are a line of durable plush-style toys shaped like marine animals — sharks, whales, and fish — designed for dogs who love soft toys but destroy conventional plush. They're made from multiple layers of fabric and reinforced stitching to survive serious chewing.

## What makes them durable

Unlike standard plush toys that shred in minutes, Tuffy toys use a proprietary multi-layer construction: an outer layer of durable fabric, a middle layer of ripstop material, and an inner squeaker layer. The toys have no seams that can be easily ripped open, and the fabric is designed to resist tearing even under aggressive chewing.

## Who it's for

Dogs who love the feel of plush toys but need something tougher — moderate to heavy chewers who aren't quite at the Goughnuts MAXX level. Good for dogs who enjoy carrying, shaking, and "killing" toys.

## Honest limitations

Not indestructible — determined chewers can eventually destroy them, though they last far longer than standard plush. The squeakers can be a choking hazard if extracted — supervise play. Limited shapes (marine animals only) — not ideal if your dog prefers balls or tug toys.

## Alternatives worth comparing

For tougher chewers, [Goughnuts MAXX](/products/goughnuts-maxx) or [KONG Classic](/products/kong-classic-dog-toy) offer more durability. For fetch-oriented play, [Chuckit Ultra Ball](/products/chuckit-ultra-ball) or [KONG Flyer](/products/kong-flyer) are better choices.

## Safety notes

The multi-layer construction is genuinely safer than standard plush — fewer accessible stuffing and squeaker parts. Still supervise play and inspect regularly for damage. If a toy shows signs of wear, retire it before small parts become accessible.

## Frequently asked questions

**How long do they last?** For moderate chewers, weeks to months — significantly longer than standard plush but not permanent. Rotate with other toys to extend lifespan.

**Are they safe for puppies?** Yes — the durable construction is safe for puppies, though they may outgrow the size quickly. Choose appropriate size for your puppy's mouth.

**Do they float?** Yes — the fabric construction makes them suitable for water play.

**Can they be washed?** Yes — machine washable on gentle cycle, though frequent washing may reduce lifespan.

*Related: [Heavy chewer toys](/guides/best-toys-for-heavy-chewers) / [Safe toy checklist](/guides/how-to-choose-safe-dog-toys) · [Product finder](/tools/dog-product-finder)*`,

"assessment-west-paw-zogoflex-tux": `## What it is

The West Paw Zogoflex Tux is a durable rubber toy shaped like a tuxedo — a playful design that appeals to dogs who like variety in their chew toys. Made from Zogoflex, West Paw's proprietary non-toxic rubber compound that's guaranteed against pet damage.

## What makes it special

Zogoflex is West Paw's signature material — a non-toxic, FDA-compliant rubber that's softer than natural rubber but still extremely durable. The Tux shape has multiple textures and angles for different chewing styles, and it's designed to be versatile: can be stuffed with treats, used for fetch, or chewed solo.

## Who it's for

Moderate to heavy chewers who want a durable toy with more personality than a plain rubber ring. Good for dogs who like variety — the tuxedo shape provides multiple chewing surfaces and textures.

## Honest limitations

Not as tough as Goughnuts MAXX for the most extreme chewers — determined power chewers can eventually damage it. The tuxedo shape is unusual — some dogs may not know how to engage with it initially. Premium price for a single toy.

## Alternatives worth comparing

For tougher chewers, [Goughnuts MAXX](/products/goughnuts-maxx) or [KONG Classic](/products/kong-classic-dog-toy) offer more durability. For fetch-oriented play, [West Paw Toppl](/products/west-paw-toppl) or [Chuckit Ultra Ball](/products/chuckit-ultra-ball) are better choices.

## Safety notes

Zogoflex is non-toxic and guaranteed against pet damage — West Paw will replace the toy if it's damaged by your dog. Still supervise play and inspect regularly. The multiple textures are designed to be safe for teeth and gums.

## Frequently asked questions

**Is it really indestructible?** No — but West Paw guarantees it against pet damage, meaning they'll replace it if your dog destroys it. That's a strong durability promise.

**Can it be stuffed with treats?** Yes — the hollow center can be filled with treats or wet food for added engagement.

**Does it float?** Yes — Zogoflex is buoyant, making it suitable for water play.

**Is it dishwasher safe?** Yes — Zogoflex can be cleaned in the dishwasher for easy maintenance.

*Related: [Heavy chewer toys](/guides/best-toys-for-heavy-chewers) · [Safe toy checklist](/guides/how-to-choose-safe-dog-toys) · [Product finder](/tools/dog-product-finder)*`,

"assessment-big-barker-pillow-top": `## What it is

The Big Barker Pillow Top is a premium orthopedic dog bed designed specifically for large breeds — the first bed engineered to provide therapeutic-level support for dogs over 27 kg. It's not a generic "large dog bed"; it's a medical-grade support surface.

## What makes it different

Big Barker uses a proprietary foam that's denser and more supportive than standard memory foam — designed to maintain loft and support over years, not months. The bed has a patented "Pillow Top" design that distributes weight evenly and reduces pressure on joints. It's also backed by a 10-year warranty — a strong durability promise.

## Who it's for

Large breed dogs (over 27 kg) who need orthopedic support — seniors with arthritis, dogs with joint issues, or any large dog who deserves proper support. Not for small dogs; the size and price are geared toward big breeds.

## Honest limitations

Premium price — significantly more expensive than standard orthopedic beds. Large size requires adequate space. The foam is very firm — some dogs prefer softer surfaces. Not portable or easy to move.

## Alternatives worth comparing

For large dogs on a budget, [K9 Ballistics Chew Proof](/products/k9-ballistics-chew-proof-bed) or [Furhaven Orthopedic](/products/furhaven-orthopedic-bed) offer orthopedic support at lower price points. For smaller dogs, [K&H Ortho Bolster](/products/k-and-h-orthopedic-bolster-bed) provides orthopedic features at a more accessible price.

## Safety notes

The bed uses CertiPUR-US certified foam — free from harmful chemicals and safe for dogs. The cover is removable and machine washable. The 10-year warranty covers foam compression and defects.

## Frequently asked questions

**Is it worth the price?** For large dogs who need orthopedic support, yes — the therapeutic-level foam and 10-year warranty justify the premium. For smaller dogs or those without joint issues, standard orthopedic beds may suffice.

**How long does it last?** The 10-year warranty covers foam compression — significantly longer than standard beds that flatten in months.

**Can it be washed?** The cover is removable and machine washable — the foam itself should be spot cleaned only.

**Does it help with arthritis?** The orthopedic support reduces pressure on joints and improves comfort for arthritic dogs — many owners report significant improvement in mobility and comfort.

*Related: [Dog bed guide](/guides/how-to-choose-a-comfortable-dog-bed) · [Cooling products](/guides/best-cooling-products-for-dogs) · [Product finder](/tools/dog-product-finder)*`,

"assessment-k9-ballistics-chew-proof-bed": `## What it is

The K9 Ballistics Chew Proof Elevated Bed is a raised cot-style bed designed for dogs who destroy conventional beds — chew-resistant fabric, aluminum frame, and elevated design that keeps dogs off the ground.

## What makes it durable

K9 Ballistics uses a proprietary chew-resistant fabric that's tested against dogs who destroy everything else. The elevated frame keeps the bed off the ground, protecting it from moisture, dirt, and chewing access from underneath. The frame is aluminum — rust-resistant and durable.

## Who it's for

Heavy chewers who destroy beds, dogs in hot climates who need airflow, outdoor dogs who need a durable resting spot, and any dog who needs an easy-to-clean, elevated surface.

## Honest limitations

Elevated design means less cozy than a traditional bed — some dogs prefer enclosed or plush beds. The fabric, while chew-resistant, isn't indestructible — determined chewers can eventually damage it. Not ideal for seniors who need orthopedic support — it's a cot bed, not a foam bed.

## Alternatives worth comparing

For orthopedic support, [Big Barker](/products/big-barker-pillow-top) or [Furhaven Orthopedic](/products/furhaven-orthopedic-bed) offer better joint support. For indoor use, [K&H Ortho Bolster](/products/k-and-h-orthopedic-bolster-bed) provides a more traditional bed experience.

## Safety notes

The chew-resistant fabric is tested for durability but not indestructible — supervise initially to ensure your dog doesn't ingest fabric. The elevated design keeps dogs off cold or hot ground. Aluminum frame is rust-resistant and stable.

## Frequently asked questions

**Is it really chew-proof?** No fabric is completely chew-proof, but K9 Ballistics' fabric is tested against aggressive chewers and lasts significantly longer than standard beds. It's the most durable option in its category.

**Can it be used indoors?** Yes — the elevated design works indoors and out, though it may not suit all home aesthetics.

**Is it comfortable?** The mesh design allows airflow and is comfortable for most dogs, but some prefer plush or orthopedic beds for joint support.

**How do I clean it?** The fabric is machine washable — the frame wipes clean with a damp cloth.

*Related: [Dog bed guide](/guides/how-to-choose-a-comfortable-dog-bed) · [Heavy chewer toys](/guides/best-toys-for-heavy-chewers) · [Product finder](/tools/dog-product-finder)*`,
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
