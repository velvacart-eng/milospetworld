/**
 * Editorial context per published guide: category slug (drives the licensed
 * cover photo) + useful internal links. Published bodies are immutable, so
 * internal linking lives in the template layer, not the article content.
 */
export const GUIDE_CONTEXT: Record<
  string,
  { categorySlug: string; categoryName: string; related: { slug: string; title: string }[] }
> = {
  "essential-puppy-supplies-new-dog-owners": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "how-to-choose-the-right-dog-harness", title: "How to Choose the Right Dog Harness" },
      { slug: "essential-dog-grooming-tools-for-home-use", title: "Essential Dog Grooming Tools for Home Use" },
    ],
  },
  "how-to-choose-the-right-dog-harness": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "how-to-keep-your-dog-mentally-stimulated", title: "How to Keep Your Dog Mentally Stimulated" },
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
    ],
  },
  "how-to-keep-your-dog-mentally-stimulated": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "how-to-choose-the-right-dog-harness", title: "How to Choose the Right Dog Harness" },
      { slug: "essential-dog-grooming-tools-for-home-use", title: "Essential Dog Grooming Tools for Home Use" },
    ],
  },
  "essential-dog-grooming-tools-for-home-use": {
    categorySlug: "grooming",
    categoryName: "Grooming & Hygiene",
    related: [
      { slug: "how-to-choose-a-comfortable-dog-bed", title: "How to Choose a Comfortable Dog Bed" },
      { slug: "how-to-keep-your-dog-mentally-stimulated", title: "How to Keep Your Dog Mentally Stimulated" },
    ],
  },
  "how-to-choose-a-comfortable-dog-bed": {
    categorySlug: "beds-comfort",
    categoryName: "Beds & Comfort",
    related: [
      { slug: "essential-dog-grooming-tools-for-home-use", title: "Essential Dog Grooming Tools for Home Use" },
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
    ],
  },
  "best-automatic-pet-feeders": {
    categorySlug: "feeding",
    categoryName: "Feeding & Hydration",
    related: [
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
      { slug: "how-to-choose-a-comfortable-dog-bed", title: "How to Choose a Comfortable Dog Bed" },
    ],
  },
  "best-dog-puzzle-toys-for-mental-stimulation": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "how-to-keep-your-dog-mentally-stimulated", title: "How to Keep Your Dog Mentally Stimulated" },
      { slug: "best-fetch-toys-for-dogs", title: "Best Fetch Toys for Dogs" },
    ],
  },
  "best-fetch-toys-for-dogs": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "best-dog-puzzle-toys-for-mental-stimulation", title: "Best Dog Puzzle Toys for Mental Stimulation" },
      { slug: "how-to-keep-your-dog-mentally-stimulated", title: "How to Keep Your Dog Mentally Stimulated" },
    ],
  },
  "how-to-choose-a-no-pull-dog-harness": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "how-to-choose-the-right-dog-harness", title: "How to Choose the Right Dog Harness" },
      { slug: "how-to-stop-leash-pulling", title: "How to Stop Leash Pulling" },
    ],
  },
  "how-to-choose-an-online-dog-training-program": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
      { slug: "positive-reinforcement-vs-dominance-training", title: "Positive Reinforcement vs Dominance Training" },
    ],
  },
  "crate-training-your-dog": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "house-training-a-puppy-guide", title: "House Training a Puppy" },
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
    ],
  },
  "house-training-a-puppy-guide": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "crate-training-your-dog", title: "Crate Training Your Dog" },
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
    ],
  },
  "how-much-exercise-does-my-dog-need": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "how-to-keep-your-dog-mentally-stimulated", title: "How to Keep Your Dog Mentally Stimulated" },
      { slug: "how-to-stop-leash-pulling", title: "How to Stop Leash Pulling" },
    ],
  },
  "how-to-stop-leash-pulling": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "how-to-choose-a-no-pull-dog-harness", title: "How to Choose a No-Pull Dog Harness" },
      { slug: "how-to-choose-the-right-dog-harness", title: "How to Choose the Right Dog Harness" },
    ],
  },
  "positive-reinforcement-vs-dominance-training": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "how-to-choose-an-online-dog-training-program", title: "How to Choose an Online Dog Training Program" },
      { slug: "reading-dog-body-language", title: "Reading Dog Body Language" },
    ],
  },
  "reading-dog-body-language": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "separation-anxiety-in-dogs", title: "Separation Anxiety in Dogs" },
      { slug: "positive-reinforcement-vs-dominance-training", title: "Positive Reinforcement vs Dominance Training" },
    ],
  },
  "separation-anxiety-in-dogs": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "reading-dog-body-language", title: "Reading Dog Body Language" },
      { slug: "crate-training-your-dog", title: "Crate Training Your Dog" },
    ],
  },
};
