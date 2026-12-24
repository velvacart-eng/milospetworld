export const siteConfig = {
  name: "Milo's Pet World",
  tagline: "Better Choices. Happier Pets.",
  description:
    "Evidence-based product discovery, comparisons and buying guides for dogs — researched by humans, powered by technology. Honest picks for happier pets.",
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
  {
    slug: "gifts-keepsakes",
    name: "Gifts & Keepsakes",
    description: "Custom portraits, prints and personalized gifts featuring your dog.",
    href: "/dogs/gifts-keepsakes",
  },
] as const;

/**
 * Problem-oriented discovery needs. Each maps to a genuinely relevant
 * implemented category page — never to empty coming-soon pages.
 */
export const shopByNeeds = [
  {
    slug: "keep-my-dog-entertained",
    name: "Keep My Dog Entertained",
    href: "/dogs/toys-enrichment",
  },
  { slug: "train-my-new-puppy", name: "Train My New Puppy", href: "/dogs/training" },
  { slug: "manage-shedding", name: "Manage Shedding", href: "/dogs/grooming" },
  { slug: "keep-paws-clean", name: "Keep Paws Clean", href: "/dogs/grooming" },
  { slug: "improve-feeding-routines", name: "Improve Feeding Routines", href: "/dogs/feeding" },
  { slug: "monitor-my-dog", name: "Monitor My Dog", href: "/dogs/smart-tech" },
  { slug: "travel-with-my-dog", name: "Travel With My Dog", href: "/dogs/walking-travel" },
  { slug: "comfortable-space", name: "Create a Comfortable Space", href: "/dogs/beds-comfort" },
  { slug: "improve-leash-manners", name: "Improve Leash Manners", href: "/dogs/training" },
  { slug: "affordable-essentials", name: "Find Affordable Essentials", href: "/dogs" },
  { slug: "prepare-for-a-new-puppy", name: "Prepare for a New Puppy", href: "/dogs/training" },
  { slug: "gifts-for-dog-lovers", name: "Find Gifts for Dog Lovers", href: "/dogs/gifts-keepsakes" },
] as const;

/** Happy Pet Journal content categories (SPEC-02 §17). */
export const journalCategories = [
  "Training & Behavior",
  "Play & Enrichment",
  "Grooming & Hygiene",
  "Feeding Routines",
  "Walking & Travel",
  "Pet Technology",
  "New Puppy Essentials",
  "Everyday Pet Care",
] as const;

export type NavItem = {
  label: string;
  href: string;
  /** Render as an accessible mega-menu panel with these children. */
  megaMenu?: boolean;
  children?: readonly { label: string; href: string; description?: string }[];
};

type NavEntry = NavItem & {
  /**
   * False while the destination is a noindex coming-soon page. Planned
   * sections rejoin navigation automatically when their routes publish
   * real content — flip this flag, nothing else.
   */
  available: boolean;
};

const allNavSections: readonly NavEntry[] = [
  { label: "Home", href: "/", available: true },
  {
    label: "Dog Products",
    href: "/dogs",
    megaMenu: true,
    available: true,
    children: [
      ...dogCategories.map((c) => ({
        label: c.name,
        href: c.href,
        description: c.description,
      })),
      {
        label: "Online Training Programs",
        href: "/training",
        description: "Reward-based courses, academies and apps — reviewed honestly.",
      },
    ],
  },
  { label: "Shop by Brand", href: "/brands", available: true },
  { label: "Dog Care Guides", href: "/guides", available: true },
  { label: "Journal", href: "/journal", available: true },
  { label: "Free Tools", href: "/tools", available: true },
  { label: "Shop", href: "https://shop.milospetworld.com", available: true },
  { label: "About Milo", href: "/meet-milo", available: true },
] as const;

/** Navigation actually rendered — live sections only, no coming-soon links. */
export const navSections: readonly NavItem[] = allNavSections.filter((s) => s.available);
