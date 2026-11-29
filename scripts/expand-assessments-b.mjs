// Expands Sprint-04 product_assessment v1 drafts. Batch B: 7 products.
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
"assessment-sleepypod-clickit-sport": `## What it is

The Sleepypod Clickit Sport is a crash-tested dog car harness — one of the few products independently certified for vehicle safety. It restrains your dog in a vehicle collision, not just during normal driving.

## What makes it different

Sleepypod engineered the Clickit Sport specifically for automotive safety — it's tested to withstand the forces of a 30 mph collision. The harness attaches to the car's seatbelt system and keeps your dog properly positioned in the seat. Unlike regular walking harnesses, it's designed to protect your dog in an accident, not just keep them from roaming.

## Who it's for

Any dog who rides in a car — the Clickit Sport is suitable for dogs from small breeds to large dogs (with appropriate sizing). Essential for anyone who transports their dog regularly or wants maximum safety in case of collision.

## Honest limitations

The Clickit Sport is a car harness, not a walking harness — it's not designed for everyday walks. Sizing is critical — improper fit compromises safety. The harness requires proper installation and adjustment — read the instructions carefully. Premium price for a specialized product.

## Alternatives worth comparing

For walking and car travel combined, [2 Hounds Freedom Harness](/products/two-hounds-freedom-harness) offers versatility but isn't crash-tested. For crates, [MIM Vari-Kennel](/products/mim-vari-kennel) provides an alternative restraint method.

## Safety notes

The Clickit Sport is independently crash-tested — look for the Center for Pet Safety certification. Always use in the back seat, never the front (airbags can kill dogs). Proper sizing and installation are critical — a poorly fitted harness is worse than no harness.

## Frequently asked questions

**Is it really crash-tested?** Yes — independently tested by the Center for Pet Safety at 30 mph. It's one of the few dog car harnesses with third-party certification.

**Can I use it for walking?** No — it's designed specifically for car travel. The design isn't suitable for everyday walking.

**What size do I need?** Measure your dog's girth and weight — sizing is critical for safety. The harness should fit snugly but not restrict movement.

**Does it work in all cars?** It works with standard seatbelts — check your car's manual for proper installation. Some vehicles may require additional adapters.

*Related: [Car safety guide](/journal/car-safety-for-dogs) · [Travel gear](/guides/best-travel-gear-for-dogs) · [Product finder](/tools/dog-product-finder)*`,

"assessment-mim-vari-kennel": `## What it is

The MIM Vari-Kennel is a premium airline-approved dog carrier designed for safe air travel — it meets airline requirements for in-cabin pet travel and provides a secure, comfortable space for your dog during flights.

## What makes it different

MIM designed the Vari-Kennel specifically for airline travel — it fits under most airline seats, meets IATA requirements, and has multiple ventilation points for airflow. The rigid construction protects your dog better than soft-sided carriers, and the design allows your dog to see out while remaining secure.

## Who it's for

Owners who fly with their dogs — especially those who travel frequently or have dogs who need a sturdy, airline-compliant carrier. Suitable for small to medium dogs who fit under airline seats.

## Honest limitations

Size restrictions — only suitable for dogs who fit under airline seats (typically under 10 kg). Airline policies vary — always check your specific airline's requirements. The rigid design is bulkier than soft carriers — not ideal for everyday use. Premium price for a specialized product.

## Alternatives worth comparing

For car travel, [Sleepypod Clickit](/products/sleepypod-clickit-sport) offers a different restraint method. For soft-sided carriers, [Petmate Sky Kennel](/products/petmate-sky-kennel) provides a lighter option.

## Safety notes

The Vari-Kennel meets IATA airline requirements — always verify your specific airline's policies before travel. The rigid construction is safer than soft carriers in turbulence. Ensure proper ventilation and don't leave your dog unattended in the carrier.

## Frequently asked questions

**Will it fit under my airline seat?** It depends on your airline and aircraft — check specific dimensions and airline policies. Most major airlines accept it, but always verify before booking.

**Can my dog stand and turn around?** The Vari-Kennel is designed for dogs to stand, turn, and lie down comfortably — check size charts for your dog's measurements.

**Is it better than a soft carrier?** For air travel, yes — the rigid construction provides better protection in turbulence and is more durable. For everyday use, soft carriers are more convenient.

**How do I clean it?** The interior is wipeable — the exterior can be cleaned with mild soap and water. Check care instructions for specific materials.

*Related: [Air travel guide](/guides/best-travel-gear-for-dogs) · [Car safety](/journal/car-safety-for-dogs) · [Product finder](/tools/dog-product-finder)*`,

"assessment-petmate-sky-kennel": `## What it is

The Petmate Sky Kennel is an airline-approved soft-sided dog carrier designed for in-cabin pet travel — it's lighter and more flexible than rigid carriers while still meeting airline requirements.

## What makes it different

The Sky Kennel uses a durable, water-resistant fabric that's lighter than hard-sided carriers but still provides adequate protection. It has multiple ventilation points, a secure locking mechanism, and fits under most airline seats. The soft-sided design makes it easier to store and transport than rigid carriers.

## Who it's for

Owners who fly with small dogs and prefer a lighter, more flexible carrier — especially those who travel occasionally or need a carrier that doubles as an everyday bag.

## Honest limitations

Soft-sided construction provides less protection than rigid carriers in turbulence. Not all airlines accept soft-sided carriers — always check policies. Limited size range — only suitable for small dogs. Less durable than hard-sided options for rough handling.

## Alternatives worth comparing

For maximum safety, [MIM Vari-Kennel](/products/mim-vari-kennel) offers rigid construction. For car travel, [Sleepypod Clickit](/products/sleepypod-clickit-sport) provides a different restraint method.

## Safety notes

The Sky Kennel meets airline requirements for soft-sided carriers — always verify your specific airline's policies. The water-resistant fabric protects against spills but isn't fully waterproof. Ensure proper ventilation and don't leave your dog unattended.

## Frequently asked questions

**Is it accepted by all airlines?** Most major airlines accept it, but policies vary — always check your specific airline's pet carrier requirements before booking.

**How durable is it?** The fabric is durable for normal use but less protective than rigid carriers in turbulence. It's designed for airline compliance, not extreme conditions.

**Can it be used for car travel?** Yes — it works as a car carrier, though it's not crash-tested like the Sleepypod Clickit.

**Is it comfortable for my dog?** The padded interior and ventilation make it comfortable for most small dogs — ensure proper sizing for your dog's comfort.

*Related: [Air travel guide](/guides/best-travel-gear-for-dogs) / [Car safety](/journal/car-safety-for-dogs) · [Product finder](/tools/dog-product-finder)*`,

"assessment-two-hounds-freedom-harness": `## What it is

The 2 Hounds Design Freedom Harness is a no-pull harness that combines a back-clip design with a front-clip option — it gives you versatility for different walking situations without needing multiple harnesses.

## What makes it different

The Freedom Harness has two leash attachment points: a back clip for relaxed walking and a front clip for training or pulling dogs. The design is simple, durable, and adjustable — it grows with your dog and works for multiple sizes. The patented design prevents the harness from shifting or rotating during walks.

## Who it's for

Dogs who pull occasionally — the front clip provides mechanical advantage when needed, while the back clip offers comfort for relaxed walking. Good for owners who want one harness for multiple purposes.

## Honest limitations

Not as padded as premium harnesses — long walks may cause chafing for some dogs. The dual-clip design is versatile but not specialized for extreme pullers. Size range may not cover all breeds perfectly.

## Alternatives worth comparing

For maximum control, [Petsafe Easy Walk](/products/petsafe-easy-walk-harness) or [Ruffwear Front Range](/products/ruffwear-front-range-harness) offer more padding and adjustability. For car safety, [Sleepypod Clickit](/products/sleepypod-clickit-sport) provides crash-tested protection.

## Safety notes

The harness is well-constructed with durable materials — inspect regularly for wear. The dual-clip design is safe when used correctly — always attach the leash to the appropriate ring for your training stage.

## Frequently asked questions

**Does it really stop pulling?** It helps — the front clip redirects pullers sideways — but consistent training is still required. See [leash pulling guide](/guides/how-to-stop-leash-pulling).

**Is it comfortable for long walks?** The padding is adequate for most dogs, but very long walks may require additional padding or a different harness.

**Can it be used for car travel?** It's not crash-tested — use a dedicated car harness like Sleepypod Clickit for vehicle safety.

**How do I adjust it?** Multiple adjustment points allow for a custom fit — follow the sizing guide and adjust for your dog's body shape.

*Related: [No-pull harness guide](/guides/how-to-choose-a-no-pull-dog-harness) · [Leash pulling](/guides/how-to-stop-leash-pulling) · [Product finder](/tools/dog-product-finder)*`,

"assessment-furhaven-orthopedic-bed": `## What it is

The Furhaven Orthopedic Foam Bed is an affordable orthopedic bed that provides joint support for dogs who need comfort without the premium price of Big Barker or similar products.

## What makes it accessible

Furhaven uses CertiPUR-US certified foam — the same certification as premium beds — at a fraction of the price. The bed comes in multiple sizes and styles (bolster, donut, mattress) to suit different dogs and preferences. It's one of the best value orthopedic options available.

## Who it's for

Dogs who need orthopedic support on a budget — seniors with arthritis, large breeds who need joint support, or any dog who deserves a comfortable bed without premium pricing.

## Honest limitations

Foam density is lower than premium beds — may not provide the same long-term support for very large or heavy dogs. The cover quality is good but not as durable as premium options. Multiple sizes and styles can be confusing — choose carefully for your dog's needs.

## Alternatives worth comparing

For maximum support, [Big Barker](/products/big-barker-pillow-top) offers therapeutic-level foam. For chew resistance, [K9 Ballistics](/products/k9-ballistics-chew-proof-bed) provides a more durable option. For cooling, [K&H Cooling](/products/k-and-h-cooling-pet-bed) adds temperature regulation.

## Safety notes

CertiPUR-US certified foam is free from harmful chemicals — safe for dogs. The removable cover is machine washable. Inspect regularly for wear and replace when foam compresses.

## Frequently asked questions

**Is it as good as Big Barker?** It provides good orthopedic support at a lower price point, but Big Barker's foam is denser and more supportive for very large dogs. Furhaven is excellent value for most dogs.

**How long does it last?** With proper care, 2–3 years — less than premium beds but reasonable for the price.

**Can it be washed?** The cover is removable and machine washable — the foam itself should be spot cleaned only.

**Is it good for arthritis?** The orthopedic foam provides joint support and pressure relief — many owners report improvement in mobility and comfort for arthritic dogs.

*Related: [Dog bed guide](/guides/how-to-choose-a-comfortable-dog-bed) · [Cooling products](/guides/best-cooling-products-for-dogs) · [Product finder](/tools/dog-product-finder)*`,

"assessment-petsafe-drinkwell-fountain": `## What it is

The PetSafe Drinkwell Pet Fountain is a circulating water fountain that provides fresh, filtered water for dogs — encouraging hydration through movement and filtration.

## What makes it effective

Dogs prefer moving water — it's fresher-tasting and more appealing than stagnant bowl water. The Drinkwell filters water continuously, removing impurities and encouraging dogs to drink more. The gentle fountain action also prevents algae growth and keeps water cooler.

## Who it's for

Dogs who don't drink enough water — especially seniors, dogs on dry food, or dogs in hot climates. Also useful for multi-dog households where water needs to stay fresh longer.

## Honest limitations

Requires electricity — not suitable for travel or outdoor use without power. The pump needs regular cleaning to prevent buildup. Some dogs are scared of the fountain sound initially — introduction may take time. Replacement filters are an ongoing cost.

## Alternatives worth comparing

For travel, [portable bowls](/guides/best-portable-dog-bowls-and-bottles) are more practical. For multiple dogs, [Petmate Replendish](/products/petmate-replendish-gravity-feeder) offers a gravity-fed alternative. For outdoor use, [K&H Cooling](/products/k-and-h-cooling-pet-bed) provides a different solution.

## Safety notes

The fountain uses low-voltage operation — safe for pets. The filter removes impurities but doesn't replace regular cleaning. Inspect regularly for wear and replace filters as recommended.

## Frequently asked questions

**Will my dog use it?** Most dogs adapt quickly — the moving water is appealing. Some may need gradual introduction.

**How often do I need to clean it?** Weekly cleaning is recommended — more often for multiple dogs or if water appears cloudy.

**Is it worth the electricity cost?** The fountain uses minimal power — pennies per day. The health benefits of better hydration justify the cost.

**Can it be used outdoors?** Only with weather protection — the fountain isn't designed for direct exposure to elements.

*Related: [Portable bowls](/guides/best-portable-dog-bowls-and-bottles) · [Cooling products](/guides/best-cooling-products-for-dogs) · [Product finder](/tools/dog-product-finder)*`,

"assessment-rabbitgoo-no-pull-harness": `## What it is

The Rabbitgoo No-Pull Harness is an affordable, lightweight harness designed for dogs who pull — it offers front-clip control at a budget-friendly price point.

## What makes it accessible

Rabbitgoo focuses on value — the harness provides essential no-pull functionality without premium pricing. The design is lightweight and adjustable, suitable for small to medium dogs. It's a good entry point for owners who want to try a front-clip harness without significant investment.

## Who it's for

Small to medium dogs who pull — especially owners on a budget who want basic no-pull functionality. Good for puppies and young dogs who are still learning leash manners.

## Honest limitations

Not as padded or durable as premium harnesses — long walks may cause chafing. The materials are lighter than premium options — not ideal for very strong pullers or rough use. Size range may not cover all breeds perfectly. Limited adjustability compared to premium designs.

## Alternatives worth comparing

For more padding and durability, [Ruffwear Front Range](/products/ruffwear-front-range-harness) or [Petsafe Easy Walk](/products/petsafe-easy-walk-harness) offer better construction. For large dogs, [2 Hounds Freedom](/products/two-hounds-freedom-harness) provides more robust options.

## Safety notes

The harness is well-constructed for its price point — inspect regularly for wear. The front-clip design is safe when used correctly — always attach the leash to the front ring for training. Supervise initially to ensure proper fit.

## Frequently asked questions

**Is it good enough for strong pullers?** It helps — the front clip provides mechanical advantage — but very strong pullers may need a more robust harness like Ruffwear or 2 Hounds.

**Is it comfortable for long walks?** The padding is adequate for most dogs, but very long walks may require additional padding or a different harness.

**Can it be used for car travel?** It's not crash-tested — use a dedicated car harness like Sleepypod Clickit for vehicle safety.

**How do I adjust it?** Multiple adjustment points allow for a custom fit — follow the sizing guide and adjust for your dog's body shape.

*Related: [No-pull harness guide](/guides/how-to-choose-a-no-pull-dog-harness) · [Leash pulling](/guides/how-to-stop-leash-pulling) · [Product finder](/tools/dog-product-finder)*`,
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
