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
};
