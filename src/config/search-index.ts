import { dogCategories, shopByNeeds, siteConfig } from "@/config/site";

/**
 * Static search index (SPEC-02 §22). Covers implemented pages, dog
 * categories and needs only — product results arrive with the catalogue
 * in SPEC-04/16. No external search service, no invented results.
 */
export type SearchEntry = {
  title: string;
  description: string;
  href: string;
  type: "page" | "category" | "need";
  keywords?: string;
};

const infoPages: SearchEntry[] = [
  {
    title: "About Us",
    description: "What Milo's Pet World is and how we work.",
    href: "/about",
    type: "page",
    keywords: "about team company",
  },
  {
    title: "Meet Milo",
    description: "The golden retriever behind the brand.",
    href: "/meet-milo",
    type: "page",
    keywords: "mascot dog brand",
  },
  {
    title: "How We Research",
    description: "Our evidence methodology for product assessments.",
    href: "/how-we-research",
    type: "page",
    keywords: "methodology research evidence",
  },
  {
    title: "Editorial Policy",
    description: "Standards for content creation and approval.",
    href: "/editorial-policy",
    type: "page",
    keywords: "editorial policy standards",
  },
  {
    title: "Affiliate Disclosure",
    description: "How we earn commissions — plainly explained.",
    href: "/affiliate-disclosure",
    type: "page",
    keywords: "affiliate commission disclosure",
  },
  {
    title: "Contact",
    description: "Corrections, suggestions and questions.",
    href: "/contact",
    type: "page",
    keywords: "contact email support",
  },
  {
    title: siteConfig.name,
    description: siteConfig.description,
    href: "/",
    type: "page",
    keywords: "home start",
  },
  {
    title: "Product Catalogue",
    description: "Browse all researched dog products with filters and sorting.",
    href: "/products",
    type: "page",
    keywords: "products catalogue shop buy",
  },
  {
    title: "Shop by Need",
    description: "Find dog products by the situation you're solving.",
    href: "/shop-by-need",
    type: "page",
    keywords: "need situation help",
  },
  {
    title: "Brands",
    description: "Brands with products researched on Milo's Pet World.",
    href: "/brands",
    type: "page",
    keywords: "brands manufacturers",
  },
];

export const searchIndex: SearchEntry[] = [
  ...infoPages,
  ...dogCategories.map((c) => ({
    title: c.name,
    description: c.description,
    href: c.href,
    type: "category" as const,
    keywords: `dog ${c.slug.replace(/-/g, " ")}`,
  })),
  ...shopByNeeds.map((n) => ({
    title: n.name,
    description: `Dog products and guidance for: ${n.name.toLowerCase()}.`,
    href: `/shop-by-need/${n.slug}`,
    type: "need" as const,
    keywords: `need ${n.slug.replace(/-/g, " ")}`,
  })),
];

/** Case-insensitive substring match over title, description and keywords. */
export function searchEntries(query: string, limit = 12): SearchEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return searchIndex
    .filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.keywords?.toLowerCase().includes(q),
    )
    .slice(0, limit);
}
