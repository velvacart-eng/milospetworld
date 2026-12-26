/**
 * Editorial context per published piece of content: category slug (drives the
 * licensed cover photo) + useful internal links. Published bodies are immutable,
 * so internal linking lives in the template layer, not the article content.
 *
 * Covers guides, journal articles and comparisons. `type` defaults to "guide";
 * set it for cross-type links so money pages (comparisons) and supporting
 * journal pieces are woven into the same topic clusters.
 */
export type RelatedLink = {
  slug: string;
  title: string;
  type?: "guide" | "journal" | "compare";
};

export const GUIDE_CONTEXT: Record<
  string,
  { categorySlug: string; categoryName: string; related: RelatedLink[] }
> = {
  // ---- Toys & enrichment cluster ----
  "best-dog-puzzle-toys-for-mental-stimulation": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "best-puzzle-toys-for-dogs-compared", title: "Best Puzzle Toys for Dogs Compared", type: "compare" },
      { slug: "kong-classic-vs-west-paw-toppl", title: "KONG Classic vs West Paw Toppl", type: "compare" },
      { slug: "how-to-keep-your-dog-mentally-stimulated", title: "How to Keep Your Dog Mentally Stimulated" },
    ],
  },
  "best-fetch-toys-for-dogs": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "best-fetch-toys-compared", title: "Best Fetch Toys Compared: Chuckit! & KONG", type: "compare" },
      { slug: "best-toys-for-heavy-chewers", title: "Best Toys for Heavy Chewers That Survive" },
      { slug: "durable-fetch-and-enrichment-toys", title: "Durable Fetch & Enrichment Toys Compared", type: "compare" },
    ],
  },
  "best-toys-for-heavy-chewers": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "durable-fetch-and-enrichment-toys", title: "Durable Fetch & Enrichment Toys Compared", type: "compare" },
      { slug: "best-fetch-toys-for-dogs", title: "Best Fetch Toys for Dogs: Balls & Discs" },
      { slug: "kong-classic-vs-west-paw-toppl", title: "KONG Classic vs West Paw Toppl", type: "compare" },
    ],
  },
  "best-dog-enrichment-products": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "best-dog-puzzle-toys-for-mental-stimulation", title: "Best Dog Puzzle Toys for Mental Stimulation" },
      { slug: "how-to-keep-your-dog-mentally-stimulated", title: "How to Keep Your Dog Mentally Stimulated" },
      { slug: "durable-fetch-and-enrichment-toys", title: "Durable Fetch & Enrichment Toys Compared", type: "compare" },
    ],
  },
  "how-to-keep-your-dog-mentally-stimulated": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "best-dog-puzzle-toys-for-mental-stimulation", title: "Best Dog Puzzle Toys for Mental Stimulation" },
      { slug: "best-puzzle-toys-for-dogs-compared", title: "Best Puzzle Toys for Dogs Compared", type: "compare" },
      { slug: "best-dog-enrichment-products", title: "Best Dog Enrichment Products: Beyond Basic Toys" },
    ],
  },
  "how-to-choose-safe-dog-toys": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "best-toys-for-heavy-chewers", title: "Best Toys for Heavy Chewers That Survive" },
      { slug: "best-dog-puzzle-toys-for-mental-stimulation", title: "Best Dog Puzzle Toys for Mental Stimulation" },
      { slug: "best-dog-enrichment-products", title: "Best Dog Enrichment Products: Beyond Basic Toys" },
    ],
  },

  // ---- Harness & walking cluster ----
  "best-harnesses-for-large-dogs": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "best-dog-harnesses-compared", title: "Best Dog Harnesses Compared: Top Brands", type: "compare" },
      { slug: "how-to-choose-a-no-pull-dog-harness", title: "How to Choose a No-Pull Dog Harness" },
      { slug: "how-to-stop-leash-pulling", title: "How to Stop Leash Pulling: Reward-Based" },
    ],
  },
  "how-to-choose-the-right-dog-harness": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "best-harnesses-for-large-dogs", title: "Best Harnesses for Large Dogs: Fit & Strength" },
      { slug: "how-to-choose-a-no-pull-dog-harness", title: "How to Choose a No-Pull Dog Harness" },
      { slug: "best-dog-harnesses-compared", title: "Best Dog Harnesses Compared: Top Brands", type: "compare" },
    ],
  },
  "how-to-choose-a-no-pull-dog-harness": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "best-harnesses-for-large-dogs", title: "Best Harnesses for Large Dogs: Fit & Strength" },
      { slug: "how-to-stop-leash-pulling", title: "How to Stop Leash Pulling: Reward-Based" },
      { slug: "best-dog-harnesses-compared", title: "Best Dog Harnesses Compared: Top Brands", type: "compare" },
    ],
  },
  "best-harnesses-for-puppies": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
      { slug: "how-to-choose-the-right-dog-harness", title: "How to Choose the Right Dog Harness" },
      { slug: "best-dog-harnesses-compared", title: "Best Dog Harnesses Compared: Top Brands", type: "compare" },
    ],
  },
  "how-to-stop-leash-pulling": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "how-to-choose-a-no-pull-dog-harness", title: "How to Choose a No-Pull Dog Harness" },
      { slug: "best-harnesses-for-large-dogs", title: "Best Harnesses for Large Dogs: Fit & Strength" },
      { slug: "how-to-choose-the-right-dog-harness", title: "How to Choose the Right Dog Harness" },
    ],
  },
  "dog-walking-essentials": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "how-to-choose-the-right-dog-harness", title: "How to Choose the Right Dog Harness" },
      { slug: "best-travel-gear-for-dogs", title: "Dog Travel Essentials: Safety, Water, Cleanup" },
      { slug: "winter-walk-safety-for-dogs", title: "Winter Walk Safety for Dogs: Cold, Ice and Salt", type: "journal" },
    ],
  },
  "how-much-exercise-does-my-dog-need": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "how-to-keep-your-dog-mentally-stimulated", title: "How to Keep Your Dog Mentally Stimulated" },
      { slug: "dog-walking-essentials", title: "Dog Walking Essentials: The Everyday Kit" },
      { slug: "best-fetch-toys-for-dogs", title: "Best Fetch Toys for Dogs: Balls & Discs" },
    ],
  },

  // ---- Travel cluster ----
  "best-travel-gear-for-dogs": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "car-safety-for-dogs", title: "Car Safety for Dogs: Restraints & Travel", type: "journal" },
      { slug: "best-portable-dog-bowls-and-bottles", title: "Best Portable Dog Bowls & Bottles" },
      { slug: "dog-walking-essentials", title: "Dog Walking Essentials: The Everyday Kit" },
    ],
  },
  "best-portable-dog-bowls-and-bottles": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "best-travel-gear-for-dogs", title: "Dog Travel Essentials: Safety, Water, Cleanup" },
      { slug: "dog-walking-essentials", title: "Dog Walking Essentials: The Everyday Kit" },
      { slug: "best-slow-feeder-bowls-compared", title: "Best Slow Feeder Bowls Compared", type: "compare" },
    ],
  },
  "car-safety-for-dogs": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "best-travel-gear-for-dogs", title: "Dog Travel Essentials: Safety, Water, Cleanup" },
      { slug: "dog-walking-essentials", title: "Dog Walking Essentials: The Everyday Kit" },
      { slug: "best-dog-first-aid-kit-essentials", title: "Dog First Aid Kit Essentials for Owners" },
    ],
  },
  "winter-walk-safety-for-dogs": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "dog-walking-essentials", title: "Dog Walking Essentials: The Everyday Kit" },
      { slug: "how-to-choose-the-right-dog-harness", title: "How to Choose the Right Dog Harness" },
      { slug: "best-travel-gear-for-dogs", title: "Dog Travel Essentials: Safety, Water, Cleanup" },
    ],
  },

  // ---- Training cluster ----
  "how-to-choose-an-online-dog-training-program": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "online-dog-training-programs-compared", title: "Online Dog Training Programs Compared", type: "compare" },
      { slug: "best-online-puppy-training-programs", title: "Best Online Puppy Training Programs" },
      { slug: "reactive-dog-training-online", title: "Reactive Dog Training Online: What Works" },
    ],
  },
  "best-online-puppy-training-programs": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "how-to-choose-an-online-dog-training-program", title: "How to Choose an Online Dog Training Program" },
      { slug: "online-dog-training-programs-compared", title: "Online Dog Training Programs Compared", type: "compare" },
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
    ],
  },
  "reactive-dog-training-online": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "online-dog-training-programs-compared", title: "Online Dog Training Programs Compared", type: "compare" },
      { slug: "how-to-stop-leash-pulling", title: "How to Stop Leash Pulling: Reward-Based" },
      { slug: "separation-anxiety-in-dogs", title: "Separation Anxiety in Dogs: Signs & Help" },
    ],
  },
  "online-vs-in-person-dog-training": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "how-to-choose-an-online-dog-training-program", title: "How to Choose an Online Dog Training Program" },
      { slug: "online-dog-training-programs-compared", title: "Online Dog Training Programs Compared", type: "compare" },
      { slug: "reactive-dog-training-online", title: "Reactive Dog Training Online: What Works" },
    ],
  },
  "positive-reinforcement-vs-dominance-training": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "positive-reinforcement-dog-academies", title: "Membership Dog Training Academies Compared", type: "compare" },
      { slug: "how-to-choose-an-online-dog-training-program", title: "How to Choose an Online Dog Training Program" },
      { slug: "reading-dog-body-language", title: "Reading Dog Body Language: A Practical Guide" },
    ],
  },
  "reading-dog-body-language": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "separation-anxiety-in-dogs", title: "Separation Anxiety in Dogs: Signs & Help" },
      { slug: "positive-reinforcement-vs-dominance-training", title: "Positive Reinforcement vs Dominance Training" },
      { slug: "introducing-two-dogs-safely", title: "Introducing Two Dogs Safely: Step by Step", type: "journal" },
    ],
  },
  "separation-anxiety-in-dogs": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "reading-dog-body-language", title: "Reading Dog Body Language: A Practical Guide" },
      { slug: "crate-training-your-dog", title: "Crate Training Your Dog: A Step-by-Step Guide" },
      { slug: "helping-dogs-cope-with-fireworks", title: "Helping Dogs Cope With Fireworks: A Calm Plan", type: "journal" },
    ],
  },

  // ---- Puppy cluster ----
  "essential-puppy-supplies-new-dog-owners": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "best-harnesses-for-puppies", title: "Best Harnesses for Puppies: Safe Starts" },
      { slug: "house-training-a-puppy-guide", title: "House Training a Puppy: A Complete Guide" },
      { slug: "crate-training-your-dog", title: "Crate Training Your Dog: A Step-by-Step Guide" },
    ],
  },
  "house-training-a-puppy-guide": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "crate-training-your-dog", title: "Crate Training Your Dog: A Step-by-Step Guide" },
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
      { slug: "best-online-puppy-training-programs", title: "Best Online Puppy Training Programs" },
    ],
  },
  "crate-training-your-dog": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "house-training-a-puppy-guide", title: "House Training a Puppy: A Complete Guide" },
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
      { slug: "separation-anxiety-in-dogs", title: "Separation Anxiety in Dogs: Signs & Help" },
    ],
  },

  // ---- Grooming cluster ----
  "essential-dog-grooming-tools-for-home-use": {
    categorySlug: "grooming",
    categoryName: "Grooming & Hygiene",
    related: [
      { slug: "grooming-tools-for-long-haired-dogs", title: "Grooming Tools for Long-Haired Dogs" },
      { slug: "dog-nail-care-essentials", title: "Dog Nail Care: Trimming, Grinding & When to Stop" },
      { slug: "best-dog-grooming-tools-compared", title: "Best Dog Grooming Tools Compared", type: "compare" },
    ],
  },
  "grooming-tools-for-long-haired-dogs": {
    categorySlug: "grooming",
    categoryName: "Grooming & Hygiene",
    related: [
      { slug: "essential-dog-grooming-tools-for-home-use", title: "Essential Dog Grooming Tools for Home Use" },
      { slug: "dog-nail-care-essentials", title: "Dog Nail Care: Trimming, Grinding & When to Stop" },
      { slug: "best-dog-grooming-tools-compared", title: "Best Dog Grooming Tools Compared", type: "compare" },
    ],
  },
  "dog-nail-care-essentials": {
    categorySlug: "grooming",
    categoryName: "Grooming & Hygiene",
    related: [
      { slug: "essential-dog-grooming-tools-for-home-use", title: "Essential Dog Grooming Tools for Home Use" },
      { slug: "best-dog-grooming-tools-compared", title: "Best Dog Grooming Tools Compared", type: "compare" },
      { slug: "at-home-dental-care-for-dogs", title: "At-Home Dental Care for Dogs: Complete Guide", type: "journal" },
    ],
  },
  "at-home-dental-care-for-dogs": {
    categorySlug: "grooming",
    categoryName: "Grooming & Hygiene",
    related: [
      { slug: "dog-nail-care-essentials", title: "Dog Nail Care: Trimming, Grinding & When to Stop" },
      { slug: "essential-dog-grooming-tools-for-home-use", title: "Essential Dog Grooming Tools for Home Use" },
      { slug: "best-dog-grooming-tools-compared", title: "Best Dog Grooming Tools Compared", type: "compare" },
    ],
  },

  // ---- Beds & comfort cluster ----
  "how-to-choose-a-comfortable-dog-bed": {
    categorySlug: "beds-comfort",
    categoryName: "Beds & Comfort",
    related: [
      { slug: "best-dog-beds-compared", title: "Best Dog Beds Compared: Cooling vs Orthopedic", type: "compare" },
      { slug: "best-cooling-products-for-dogs", title: "Best Cooling Products for Dogs in Summer" },
      { slug: "senior-dog-care-basics", title: "Senior Dog Care Basics: Comfort & Health", type: "journal" },
    ],
  },
  "best-cooling-products-for-dogs": {
    categorySlug: "beds-comfort",
    categoryName: "Beds & Comfort",
    related: [
      { slug: "keeping-dogs-cool-in-summer-heat", title: "Keeping Dogs Cool in Summer Heat: A Safety Guide", type: "journal" },
      { slug: "how-to-choose-a-comfortable-dog-bed", title: "How to Choose a Comfortable Dog Bed" },
      { slug: "best-dog-beds-compared", title: "Best Dog Beds Compared: Cooling vs Orthopedic", type: "compare" },
    ],
  },
  "keeping-dogs-cool-in-summer-heat": {
    categorySlug: "beds-comfort",
    categoryName: "Beds & Comfort",
    related: [
      { slug: "best-cooling-products-for-dogs", title: "Best Cooling Products for Dogs in Summer" },
      { slug: "best-portable-dog-bowls-and-bottles", title: "Best Portable Dog Bowls & Bottles" },
      { slug: "how-to-choose-a-comfortable-dog-bed", title: "How to Choose a Comfortable Dog Bed" },
    ],
  },
  "senior-dog-care-basics": {
    categorySlug: "beds-comfort",
    categoryName: "Beds & Comfort",
    related: [
      { slug: "how-to-choose-a-comfortable-dog-bed", title: "How to Choose a Comfortable Dog Bed" },
      { slug: "best-dog-beds-compared", title: "Best Dog Beds Compared: Cooling vs Orthopedic", type: "compare" },
      { slug: "signs-your-dog-is-in-pain", title: "Signs Your Dog Is in Pain: What Owners Miss", type: "journal" },
    ],
  },
  "senior-dog-cognitive-decline-signs": {
    categorySlug: "beds-comfort",
    categoryName: "Beds & Comfort",
    related: [
      { slug: "senior-dog-care-basics", title: "Senior Dog Care Basics: Comfort & Health", type: "journal" },
      { slug: "signs-your-dog-is-in-pain", title: "Signs Your Dog Is in Pain: What Owners Miss", type: "journal" },
      { slug: "best-dog-beds-compared", title: "Best Dog Beds Compared: Cooling vs Orthopedic", type: "compare" },
    ],
  },

  // ---- Feeding cluster ----
  "best-automatic-pet-feeders": {
    categorySlug: "feeding",
    categoryName: "Feeding & Hydration",
    related: [
      { slug: "best-slow-feeder-bowls-compared", title: "Best Slow Feeder Bowls Compared", type: "compare" },
      { slug: "best-portable-dog-bowls-and-bottles", title: "Best Portable Dog Bowls & Bottles" },
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
    ],
  },
  "how-to-read-dog-food-labels": {
    categorySlug: "feeding",
    categoryName: "Feeding & Hydration",
    related: [
      { slug: "best-slow-feeder-bowls-compared", title: "Best Slow Feeder Bowls Compared", type: "compare" },
      { slug: "best-automatic-pet-feeders", title: "Best Automatic Pet Feeders for Dogs" },
      { slug: "best-portable-dog-bowls-and-bottles", title: "Best Portable Dog Bowls & Bottles" },
    ],
  },
  "holiday-food-hazards-for-dogs": {
    categorySlug: "feeding",
    categoryName: "Feeding & Hydration",
    related: [
      { slug: "best-automatic-pet-feeders", title: "Best Automatic Pet Feeders for Dogs" },
      { slug: "best-slow-feeder-bowls-compared", title: "Best Slow Feeder Bowls Compared", type: "compare" },
      { slug: "your-dogs-first-vet-visit-what-to-expect", title: "Your Dog's First Vet Visit: What to Expect", type: "journal" },
    ],
  },

  // ---- Health & safety ----
  "best-dog-first-aid-kit-essentials": {
    categorySlug: "grooming",
    categoryName: "Grooming & Hygiene",
    related: [
      { slug: "car-safety-for-dogs", title: "Car Safety for Dogs: Restraints & Travel", type: "journal" },
      { slug: "your-dogs-first-vet-visit-what-to-expect", title: "Your Dog's First Vet Visit: What to Expect", type: "journal" },
      { slug: "dog-nail-care-essentials", title: "Dog Nail Care: Trimming, Grinding & When to Stop" },
    ],
  },
  "your-dogs-first-vet-visit-what-to-expect": {
    categorySlug: "grooming",
    categoryName: "Grooming & Hygiene",
    related: [
      { slug: "best-dog-first-aid-kit-essentials", title: "Dog First Aid Kit Essentials for Owners" },
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
      { slug: "at-home-dental-care-for-dogs", title: "At-Home Dental Care for Dogs: Complete Guide", type: "journal" },
    ],
  },
  "signs-your-dog-is-in-pain": {
    categorySlug: "grooming",
    categoryName: "Grooming & Hygiene",
    related: [
      { slug: "senior-dog-care-basics", title: "Senior Dog Care Basics: Comfort & Health", type: "journal" },
      { slug: "your-dogs-first-vet-visit-what-to-expect", title: "Your Dog's First Vet Visit: What to Expect", type: "journal" },
      { slug: "at-home-dental-care-for-dogs", title: "At-Home Dental Care for Dogs: Complete Guide", type: "journal" },
    ],
  },
  "introducing-two-dogs-safely": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "reading-dog-body-language", title: "Reading Dog Body Language: A Practical Guide" },
      { slug: "separation-anxiety-in-dogs", title: "Separation Anxiety in Dogs: Signs & Help" },
      { slug: "how-to-keep-your-dog-mentally-stimulated", title: "How to Keep Your Dog Mentally Stimulated" },
    ],
  },
  "helping-dogs-cope-with-fireworks": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "separation-anxiety-in-dogs", title: "Separation Anxiety in Dogs: Signs & Help" },
      { slug: "reading-dog-body-language", title: "Reading Dog Body Language: A Practical Guide" },
      { slug: "how-to-keep-your-dog-mentally-stimulated", title: "How to Keep Your Dog Mentally Stimulated" },
    ],
  },
  "first-week-with-a-rescue-dog": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "crate-training-your-dog", title: "Crate Training Your Dog: A Step-by-Step Guide" },
      { slug: "reading-dog-body-language", title: "Reading Dog Body Language: A Practical Guide" },
      { slug: "separation-anxiety-in-dogs", title: "Separation Anxiety in Dogs: Signs & Help" },
    ],
  },
  "safe-chews-for-aggressive-chewers": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "best-toys-for-heavy-chewers", title: "Best Toys for Heavy Chewers That Survive" },
      { slug: "how-to-choose-safe-dog-toys", title: "How to Choose Safe Dog Toys: Checklist" },
      { slug: "kong-classic-vs-west-paw-toppl", title: "KONG Classic vs West Paw Toppl", type: "compare" },
    ],
  },
  "dog-anxiety-signs-owners-miss": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "reading-dog-body-language", title: "Reading Dog Body Language: A Practical Guide" },
      { slug: "separation-anxiety-in-dogs", title: "Separation Anxiety in Dogs: Signs & Help" },
      { slug: "online-dog-training-programs-compared", title: "Online Dog Training Programs Compared", type: "compare" },
    ],
  },

  // ---- Comparisons (money pages) ----
  "best-fetch-toys-compared": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "best-fetch-toys-for-dogs", title: "Best Fetch Toys for Dogs: Balls & Discs" },
      { slug: "best-toys-for-heavy-chewers", title: "Best Toys for Heavy Chewers That Survive" },
      { slug: "kong-classic-vs-west-paw-toppl", title: "KONG Classic vs West Paw Toppl", type: "compare" },
    ],
  },
  "best-dog-harnesses-compared": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "best-harnesses-for-large-dogs", title: "Best Harnesses for Large Dogs: Fit & Strength" },
      { slug: "how-to-choose-the-right-dog-harness", title: "How to Choose the Right Dog Harness" },
      { slug: "how-to-choose-a-no-pull-dog-harness", title: "How to Choose a No-Pull Dog Harness" },
    ],
  },
  "best-puzzle-toys-for-dogs-compared": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "best-dog-puzzle-toys-for-mental-stimulation", title: "Best Dog Puzzle Toys for Mental Stimulation" },
      { slug: "how-to-keep-your-dog-mentally-stimulated", title: "How to Keep Your Dog Mentally Stimulated" },
      { slug: "kong-classic-vs-west-paw-toppl", title: "KONG Classic vs West Paw Toppl", type: "compare" },
    ],
  },
  "best-dog-beds-compared": {
    categorySlug: "beds-comfort",
    categoryName: "Beds & Comfort",
    related: [
      { slug: "how-to-choose-a-comfortable-dog-bed", title: "How to Choose a Comfortable Dog Bed" },
      { slug: "senior-dog-care-basics", title: "Senior Dog Care Basics: Comfort & Health", type: "journal" },
      { slug: "best-cooling-products-for-dogs", title: "Best Cooling Products for Dogs in Summer" },
    ],
  },
  "kong-classic-vs-west-paw-toppl": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "best-dog-puzzle-toys-for-mental-stimulation", title: "Best Dog Puzzle Toys for Mental Stimulation" },
      { slug: "best-toys-for-heavy-chewers", title: "Best Toys for Heavy Chewers That Survive" },
      { slug: "best-puzzle-toys-for-dogs-compared", title: "Best Puzzle Toys for Dogs Compared", type: "compare" },
    ],
  },
  "durable-fetch-and-enrichment-toys": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "best-toys-for-heavy-chewers", title: "Best Toys for Heavy Chewers That Survive" },
      { slug: "best-fetch-toys-for-dogs", title: "Best Fetch Toys for Dogs: Balls & Discs" },
      { slug: "best-dog-enrichment-products", title: "Best Dog Enrichment Products: Beyond Basic Toys" },
    ],
  },
  "best-slow-feeder-bowls-compared": {
    categorySlug: "feeding",
    categoryName: "Feeding & Hydration",
    related: [
      { slug: "best-automatic-pet-feeders", title: "Best Automatic Pet Feeders for Dogs" },
      { slug: "best-portable-dog-bowls-and-bottles", title: "Best Portable Dog Bowls & Bottles" },
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
    ],
  },
  "best-dog-grooming-tools-compared": {
    categorySlug: "grooming",
    categoryName: "Grooming & Hygiene",
    related: [
      { slug: "essential-dog-grooming-tools-for-home-use", title: "Essential Dog Grooming Tools for Home Use" },
      { slug: "grooming-tools-for-long-haired-dogs", title: "Grooming Tools for Long-Haired Dogs" },
      { slug: "dog-nail-care-essentials", title: "Dog Nail Care: Trimming, Grinding & When to Stop" },
    ],
  },
  "online-dog-training-programs-compared": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "how-to-choose-an-online-dog-training-program", title: "How to Choose an Online Dog Training Program" },
      { slug: "best-online-puppy-training-programs", title: "Best Online Puppy Training Programs" },
      { slug: "reactive-dog-training-online", title: "Reactive Dog Training Online: What Works" },
    ],
  },
  "positive-reinforcement-dog-academies": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "positive-reinforcement-vs-dominance-training", title: "Positive Reinforcement vs Dominance Training" },
      { slug: "online-dog-training-programs-compared", title: "Online Dog Training Programs Compared", type: "compare" },
      { slug: "how-to-choose-an-online-dog-training-program", title: "How to Choose an Online Dog Training Program" },
    ],
  },
};

/** Resolves a related link to its public path. */
export function relatedHref(link: RelatedLink): string {
  if (link.type === "journal") return `/journal/${link.slug}`;
  if (link.type === "compare") return `/compare/${link.slug}`;
  return `/guides/${link.slug}`;
}
