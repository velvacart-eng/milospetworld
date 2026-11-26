# Homepage Section Contracts

Every homepage section is an independently reusable component. Sections that
depend on products, articles, offers or integrations **must render `null`**
when their data is empty — never an empty grid, fake card, or placeholder
price. See `src/components/home/` and `src/app/(public)/page.tsx`.

## Section inventory

| #   | Section                | Component (file)                            | Visibility         | Data contract                                             |
| --- | ---------------------- | ------------------------------------------- | ------------------ | --------------------------------------------------------- |
| 1   | Announcement bar       | `Header` in `layout/footer.tsx`             | Always             | Static copy; links to `/affiliate-disclosure`             |
| 2   | Hero                   | `Hero` (`home/hero.tsx`)                    | Always             | Spec copy; CTA → `/dogs`, `/how-we-research`              |
| 3   | Editorial principles   | `PrinciplesStrip` (`home/sections.tsx`)     | Always             | 4 commitments → trust pages; no badges/certifications     |
| 4   | Explore by category    | `ExploreByCategory` (`home/sections.tsx`)   | Always             | `dogCategories` config (7 cards)                          |
| 5   | Discover by need       | `DiscoverByNeed` (`home/sections.tsx`)      | Always             | `shopByNeeds` config (12 needs → real category pages)     |
| 6   | Milo's Picks           | `MilosPicks` (`home/data-sections.tsx`)     | **Data-dependent** | `ProductCardData[]`; empty → hidden                       |
| 7   | Dog training resources | `TrainingResources` (`home/sections.tsx`)   | Always             | 6 fixed topics; honest note re: course assessment         |
| 8   | Featured comparisons   | `FeaturedComparisons` (`data-sections.tsx`) | **Data-dependent** | `ComparisonCardData[]`; empty → hidden                    |
| 9   | Featured buying guides | `FeaturedGuides` (`data-sections.tsx`)      | **Data-dependent** | `ArticleCardData[]`; empty → hidden                       |
| 10  | Free pet tools         | `FreeTools` (`data-sections.tsx`)           | **Data-dependent** | tool entries; empty → hidden                              |
| 11  | Happy Pet Journal      | `JournalSection` (`data-sections.tsx`)      | **Data-dependent** | `ArticleCardData[]` + `journalCategories`; empty → hidden |
| 12  | Newsletter             | `NewsletterSection` (`data-sections.tsx`)   | **Disabled**       | `enabled` prop false until consent-aware backend exists   |
| 13  | About / trust strip    | `AboutStrip` (`home/sections.tsx`)          | Always             | Fixed copy; links to 4 trust pages                        |
| 14  | Affiliate disclosure   | `AffiliateDisclosure` (`layout/`)           | Always             | Static transparency block                                 |
| 15  | Footer                 | `Footer` (`layout/footer.tsx`)              | Always             | Explore / About / Transparency groups                     |

## Data-dependent card contracts

### `ProductCardData` (`components/products/product-card.tsx`)

Supports: image, name, brand, category, research status, editorial summary,
verified editorial score (only when real), authorized merchant price,
affiliate disclosure note, product-details link, comparison action.
**Never render mock products in production** — fixtures only in tests.

### `ArticleCardData` (`components/content/article-card.tsx`)

Supports: title, description, authorized image, publication date,
last-reviewed date, real author info, product category, destination URL.
No fake authors or invented credentials.

## Rules for future specs

- Pass data in as props; sections stay presentational.
- Gate every commercial section on `data.length > 0` (or explicit `enabled`).
- Prices only when merchant-authorized and current; always pair with
  `AffiliateDisclosure`.
- New homepage sections must be added to this contract and to `page.tsx`
  in the spec'd order.
