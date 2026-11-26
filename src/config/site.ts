export const siteConfig = {
  name: "Milo's Pet World",
  tagline: "Better Choices. Happier Pets.",
  description:
    "Evidence-based product discovery, comparisons and buying guides for dogs — researched by humans, powered by technology.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://milospetworld.com",
  locale: "en-US",
  defaultRegion: "US",
} as const;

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
    name: "Grooming & Hygiene",
    description: "Brushes, shampoos and coat-care essentials for every coat type.",
    href: "/dogs/grooming",
  },
  {
    slug: "feeding",
    name: "Feeding & Hydration",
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
    name: "Smart Pet Technology",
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

export type NavItem = {
  label: string;
  href: string;
  /** Render as an accessible mega-menu panel with these children. */
  megaMenu?: boolean;
  children?: readonly { label: string; href: string; description?: string }[];
};

export const navSections: readonly NavItem[] = [
  {
    label: "Dogs",
    href: "/dogs",
    megaMenu: true,
    children: dogCategories.map((c) => ({
      label: c.name,
      href: c.href,
      description: c.description,
    })),
  },
  { label: "Dog Training", href: "/dogs/training" },
  { label: "Product Discovery", href: "/products" },
  { label: "Buying Guides", href: "/guides" },
  { label: "Comparisons", href: "/compare" },
  { label: "Pet Tools", href: "/tools" },
  { label: "The Happy Pet Journal", href: "/journal" },
] as const;
