export const siteConfig = {
  name: "Milo's Pet World",
  tagline: "Better Choices. Happier Pets.",
  description:
    "Evidence-based product discovery, comparisons and buying guides for dogs — researched by humans, powered by technology.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://milospetworld.com",
  locale: "en-US",
  defaultRegion: "US",
} as const;

export const navSections = [
  {
    label: "Dogs",
    href: "/dogs",
    children: [
      { label: "All dog categories", href: "/dogs" },
      { label: "Training", href: "/dogs/training" },
      { label: "Toys & Enrichment", href: "/dogs/toys-enrichment" },
      { label: "Grooming", href: "/dogs/grooming" },
      { label: "Feeding", href: "/dogs/feeding" },
      { label: "Walking & Travel", href: "/dogs/walking-travel" },
      { label: "Smart Tech", href: "/dogs/smart-tech" },
      { label: "Beds & Comfort", href: "/dogs/beds-comfort" },
    ],
  },
  { label: "Product Discovery", href: "/products" },
  { label: "Buying Guides", href: "/guides" },
  { label: "Comparisons", href: "/compare" },
  { label: "Pet Tools", href: "/tools" },
  { label: "The Happy Pet Journal", href: "/journal" },
] as const;

export const dogCategories = [
  {
    slug: "training",
    name: "Training",
    description: "Clickers, treat pouches, long lines and rewards that make learning stick.",
    href: "/dogs/training",
  },
  {
    slug: "toys-enrichment",
    name: "Toys & Enrichment",
    description: "Puzzle toys, durable chews and fetch gear for a tired, happy dog.",
    href: "/dogs/toys-enrichment",
  },
  {
    slug: "grooming",
    name: "Grooming",
    description: "Brushes, shampoos and coat-care essentials for every coat type.",
    href: "/dogs/grooming",
  },
  {
    slug: "feeding",
    name: "Feeding",
    description: "Bowls, slow feeders, hydration and mealtime accessories.",
    href: "/dogs/feeding",
  },
  {
    slug: "walking-travel",
    name: "Walking & Travel",
    description: "Harnesses, leashes, carriers and travel gear for every adventure.",
    href: "/dogs/walking-travel",
  },
  {
    slug: "smart-tech",
    name: "Smart Tech",
    description: "Trackers, cameras and tech that keeps you connected to your dog.",
    href: "/dogs/smart-tech",
  },
  {
    slug: "beds-comfort",
    name: "Beds & Comfort",
    description: "Orthopedic beds, crates and cozy spots for better rest.",
    href: "/dogs/beds-comfort",
  },
] as const;
