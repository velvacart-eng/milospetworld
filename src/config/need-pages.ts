/**
 * Original editorial intros for /shop-by-need/[slug] pages (SPEC-04 §12).
 * Keyed by the seeded customer_needs slugs. Each page also shows live
 * product/category/content data — this copy provides the human context.
 */
export interface NeedPageContent {
  intro: string;
  considerations: string[];
}

export const needPageContent: Record<string, NeedPageContent> = {
  "keep-my-dog-entertained": {
    intro:
      "A tired dog is usually a happy dog — but 'entertainment' isn't one product category. The right pick depends on whether your dog needs mental work, physical outlets, or simply a safer way to chew when home alone.",
    considerations: [
      "Match the toy to your dog's chew strength — a puzzle for a gentle chewer becomes a hazard for a power chewer.",
      "Rotate toys rather than leaving everything out; novelty drives engagement.",
      "Supervise new toys for the first few sessions, especially anything with cords, stuffing or small parts.",
    ],
  },
  "train-my-new-puppy": {
    intro:
      "The first weeks set patterns that last years. Puppy training gear works best when it rewards the behaviour you want — timing and consistency matter more than the brand on the pouch.",
    considerations: [
      "Choose rewards sized for a puppy's stomach — training treats should be pea-sized.",
      "Avoid choke chains and prong collars for young puppies; positive reinforcement builds trust.",
      "Plan for accidents: enzymatic cleaners prevent repeat marking far better than scolding.",
    ],
  },
  "manage-shedding": {
    intro:
      "Shedding is normal — most dogs blow their coat seasonally. The goal isn't stopping it, it's keeping loose hair off your floors, clothes and (for some owners) allergies.",
    considerations: [
      "A deshedding tool used weekly beats daily brushing with the wrong brush for double-coated breeds.",
      "Bathing with a deshedding shampoo helps, but over-bathing dries skin — once a month is plenty.",
      "Diet plays a real role: omega-3 fatty acids support coat health from the inside.",
    ],
  },
  "keep-paws-clean": {
    intro:
      "Paw care is the most neglected part of dog hygiene — and the most obvious when you come inside after a muddy walk. A small routine prevents cracked pads and tracked-in mess.",
    considerations: [
      "Wipe paws after every muddy or salted walk; salt and grit crack pads over winter.",
      "Paw balm works best applied at night so it absorbs before walks.",
      "Check between toes regularly — trapped debris causes irritation faster than most owners expect.",
    ],
  },
  "improve-feeding-routines": {
    intro:
      "Mealtime is training time whether you planned it or not. Slow feeders, puzzle bowls and portion discipline turn gulping into an activity that tires the mind and steadies digestion.",
    considerations: [
      "Fast eaters benefit most from slow feeders — they reduce bloat risk and post-meal zoomies.",
      "Match bowl size to your dog: oversized slow feeders just add empty space.",
      "Elevated feeders help some large breeds but consult your vet for dogs with bloat risk.",
    ],
  },
  "monitor-my-dog": {
    intro:
      "Trackers, cameras and activity monitors answer a simple question: what is my dog actually doing? Good monitoring data turns 'I think he's fine' into evidence.",
    considerations: [
      "GPS trackers need cellular coverage — check that your walks and home area have signal.",
      "Activity monitors measure movement, not wellbeing; use trends, not single days.",
      "Cameras with two-way audio help with separation anxiety but aren't a substitute for company.",
    ],
  },
  "travel-with-my-dog": {
    intro:
      "Safe travel is non-negotiable: an unrestrained dog in a car is a danger to everyone inside. The right gear depends on your vehicle, your dog's size and how far you go.",
    considerations: [
      "Harnesses must be crash-tested for vehicle use — a walking harness is not a car restraint.",
      "Carriers should let your dog stand, turn and lie down; measure your dog before buying.",
      "Acclimatise gradually — most travel anxiety fades with short, positive trips first.",
    ],
  },
  "comfortable-space": {
    intro:
      "Dogs sleep 12–14 hours a day. A good bed isn't luxury — it's recovery. Orthopedic support matters most for seniors, large breeds and dogs with joint issues.",
    considerations: [
      "Memory foam beds suit most dogs; older dogs benefit from bolstered edges for head support.",
      "Measure your dog stretched out — a bed that's too small defeats the purpose.",
      "Washable covers are essential; look for removable, machine-washable designs.",
    ],
  },
  "improve-leash-manners": {
    intro:
      "Pulling on leash is the most common complaint in dog ownership — and one of the most fixable. The right equipment removes the reward for pulling while training catches up.",
    considerations: [
      "Front-clip harnesses reduce pulling leverage without restricting movement.",
      "Head halters offer more control but need careful, positive introduction.",
      "No equipment replaces training — pair any tool with consistent loose-leash rewards.",
    ],
  },
  "affordable-essentials": {
    intro:
      "Core supplies don't need to be expensive to be safe. The trick is knowing which items deserve investment (collars, crates) and which are fine to buy sensibly.",
    considerations: [
      "Never cheap out on anything your dog chews destructively — safety hardware should be solid.",
      "Bedding and bowls are areas where budget options perform well if materials are non-toxic.",
      "Check weight ratings — an undersized crate or oversized bowl causes real problems.",
    ],
  },
  "prepare-for-a-new-puppy": {
    intro:
      "A new puppy needs surprisingly little gear — but the few essentials must be right. This list covers the first-week setup without the overwhelm of a 40-item checklist.",
    considerations: [
      "Start with a correctly sized crate, a collar, ID tag, food and bowls — everything else can wait.",
      "Puppy-proof before the puppy arrives: cables, plants and small objects are the real hazard list.",
      "Buy toys sized for a puppy — adult toys are choking hazards at this stage.",
    ],
  },
  "gifts-for-dog-lovers": {
    intro:
      "The best dog gifts solve a real problem the owner has mentioned — or make daily life visibly easier. When in doubt, experiences and consumables beat another gadget.",
    considerations: [
      "Ask about the dog's size, age and chew style before choosing toys or gear.",
      "Consumables (treats, shampoo, joint supplements) are safe gifts that never go to waste.",
      "For the human half of the equation, quality leashes and travel gear make thoughtful gifts.",
    ],
  },
};
