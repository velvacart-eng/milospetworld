/**
 * Editorial content for dog category pages (SPEC-02 §21).
 * Genuine original copy only — no fabricated recommendations, prices,
 * testing claims or endorsements. Product/guide slots activate when real
 * content ships (SPEC-04+).
 */
export type CategoryPageContent = {
  /** Short hero intro — what this category covers and who it's for. */
  intro: string;
  /** What we evaluate when assessing products in this category. */
  buyingConsiderations: string[];
  /** Safety notes readers should know before buying. */
  safetyConsiderations: string[];
  /** Slugs of related categories (must exist in dogCategories). */
  relatedCategories: string[];
  /** Related guides — populated only when real published guides exist. */
  relatedGuides?: { title: string; href: string }[];
};

export const categoryPageContent: Record<string, CategoryPageContent> = {
  training: {
    intro:
      "Training gear earns its place by making reward-based learning easier — not by promising shortcuts. We cover clickers, treat pouches, long lines, mat work and reward accessories for puppies and adult dogs alike.",
    buyingConsiderations: [
      "Does it support reward-based (force-free) methods rather than corrections?",
      "Durability for daily use — treat pouches and clickers get carried everywhere.",
      "Size and fit for your dog: toy size for small breeds, sturdier options for power chewers.",
      "Ease of one-hand use — you shouldn't need two hands mid-session.",
      "Washability for food-contact items like treat bags.",
    ],
    safetyConsiderations: [
      "Avoid prong, choke and shock collars — we don't recommend aversive tools.",
      "Check for small detachable parts on toys used around mouths.",
      "Long lines need secure locking clasps; check stitching regularly.",
    ],
    relatedCategories: ["toys-enrichment", "walking-travel", "beds-comfort"],
  },
  "toys-enrichment": {
    intro:
      "A tired, engaged dog is a happy dog. This category covers puzzle toys, durable chews, fetch gear and enrichment activities — organized by play style and durability.",
    buyingConsiderations: [
      "Match difficulty to your dog: too easy bores them, too hard frustrates them.",
      "Durability rating for your dog's chewing strength.",
      "Material safety: non-toxic, no harmful dyes or fillers.",
      "Size relative to your dog — avoid toys small enough to swallow.",
      "Washability and odor resistance for frequently used toys.",
    ],
    safetyConsiderations: [
      "Supervise with rope toys and anything with cords.",
      "Replace toys at first sign of cracking or stuffing exposure.",
      "Rawhide and digestible chews carry choking/obstruction risk for aggressive chewers — size appropriately or choose alternatives.",
    ],
    relatedCategories: ["training", "feeding", "beds-comfort"],
  },
  grooming: {
    intro:
      "Coat care isn't vanity — it's health. Brushing removes loose fur and distributes skin oils; the right shampoo and tools depend heavily on your dog's coat type.",
    buyingConsiderations: [
      "Match brush type to coat: slicker for long coats, bristle/rubber for short, undercoat rake for double coats.",
      "Shampoo pH balanced for dogs — human shampoo strips protective oils.",
      "Handle length and weight for comfortable one-person grooming.",
      "Nail grinder vs clippers depends on your dog's tolerance.",
      "Frequency of use — daily brushes need to feel good in your hand.",
    ],
    safetyConsiderations: [
      "Never shave double-coated breeds — it damages insulation and UV protection.",
      "Check brush bristles for sharp edges or loose wires.",
      "Introduce nail tools gradually; cut only the tip, avoiding the quick.",
    ],
    relatedCategories: ["feeding", "smart-tech", "beds-comfort"],
  },
  feeding: {
    intro:
      "Mealtime accessories seem simple until you consider portion control, fast eaters, hydration and messy eaters. We evaluate bowls, slow feeders, elevated stands and spill-resistant designs.",
    buyingConsiderations: [
      "Slow feeders genuinely slow eating — check partition depth vs your dog's snout.",
      "Material: stainless steel resists bacteria; ceramic is heavy; plastic can harbor scratches.",
      "Elevated feeders help some large/arthritic dogs — not all.",
      "Capacity matched to meal size to avoid over/under-filling.",
      "Non-slip base matters on slick floors.",
    ],
    safetyConsiderations: [
      "Avoid plastic bowls for dogs with facial fold dermatitis — moisture traps bacteria.",
      "Elevated feeders are not recommended for large, deep-chested breeds (bloat risk) — consult your vet.",
      "Check for lead-free, food-safe certifications on ceramic.",
    ],
    relatedCategories: ["grooming", "toys-enrichment", "walking-travel"],
  },
  "walking-travel": {
    intro:
      "The right harness changes everything about walks — comfort for your dog, control for you, and safety for both. We compare harness styles, leashes, carriers and travel gear by fit and function.",
    buyingConsiderations: [
      "Harness style: back-clip for casual walkers, front-clip for pullers, no-pull designs vary widely.",
      "Two-finger fit rule under straps — snug without pressure points.",
      "Handle padding and leash attachment points.",
      "Carriers: airline-approved dimensions if you fly; ventilation and secure zippers for car travel.",
      "Reflective trim for dawn/dusk walks.",
    ],
    safetyConsiderations: [
      "Never attach a leash to a collar for dogs that pull — risk of tracheal damage.",
      "Check hardware (D-rings, buckles) for rated strength.",
      "Carriers must be well-ventilated and escape-proof; never leave a dog in a parked car.",
    ],
    relatedCategories: ["training", "smart-tech", "beds-comfort"],
  },
  "smart-tech": {
    intro:
      "GPS trackers, activity monitors and smart cameras can genuinely help — when the data is accurate and the subscription math makes sense. We evaluate battery life, coverage, app quality and durability.",
    buyingConsiderations: [
      "Real-world GPS accuracy in your area (urban canyons, rural dead zones).",
      "Battery life vs tracking frequency trade-offs.",
      "Subscription cost — device price is rarely the whole story.",
      "Water resistance rating for your climate and dog.",
      "App quality: battery alerts, safe-zone setup, data export.",
    ],
    safetyConsiderations: [
      "Ensure the device is securely attached — a lost tracker is useless.",
      "Check EMF/safety guidance for wearable devices on small dogs.",
      "Subscription auto-renewal terms — read before buying.",
    ],
    relatedCategories: ["walking-travel", "training", "grooming"],
  },
  "beds-comfort": {
    intro:
      "Dogs sleep 12–14 hours a day — a good bed is one of the highest-impact purchases you can make, especially for seniors and large breeds. We compare orthopedic support, crate mats, elevated beds and washable covers.",
    buyingConsiderations: [
      "Support: memory foam density for seniors and large breeds; bolsters for curl sleepers.",
      "Washable covers — this is non-negotiable for real-world use.",
      "Size: your dog should be able to stretch fully; measure nose-to-tail plus a few inches.",
      "Chew resistance if your dog is a destructive sleeper.",
      "Non-slip bottom for hard floors.",
    ],
    safetyConsiderations: [
      "Avoid beds with removable small parts (zippers, tags) for chewers.",
      "Check foam certifications — CertiPUR-US or equivalent for off-gassing.",
      "Orthopedic claims vary; pressure relief is real, 'medical' claims need vet context.",
    ],
    relatedCategories: ["grooming", "toys-enrichment", "feeding"],
  },
};
