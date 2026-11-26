# Design System

Tokens live in `src/app/globals.css` via Tailwind CSS 4 `@theme`. Components
live in `src/components/ui/` (primitives) and feature folders
(`components/products`, `components/content`, `components/layout`,
`components/brand`).

## Tokens

| Token                                | Value           | Use                                               |
| ------------------------------------ | --------------- | ------------------------------------------------- |
| `--color-primary`                    | `#245C46`       | Forest green — CTAs, links, headings accents      |
| `--color-honey`                      | `#E7A936`       | Golden honey — highlights, badges, mascot accents |
| `--color-cream`                      | `#FFF8EC`       | Page background                                   |
| `--color-charcoal`                   | `#26332E`       | Body text, footer                                 |
| `--color-soft-green`                 | `#F4F7F4`       | Subtle section/card backgrounds                   |
| `--color-border`                     | `#DDE5DF`       | Borders                                           |
| `--color-honey-light`                | `#FDF0D8`       | Disclosure/info backgrounds                       |
| `--font-heading`                     | Nunito Sans     | h1–h6 via `Heading` or `font-heading`             |
| `--font-body`                        | Inter           | Body copy                                         |
| `--radius-card` / `--radius-control` | 1rem / 0.625rem | Cards / controls                                  |
| `--container-content`                | 90rem (~1440px) | Max content width via `Container`                 |

## Primitives (`components/ui/`)

- `Container` — max-width + responsive padding wrapper.
- `Section` — vertical rhythm section.
- `Heading` — level 1–4 with size variants.
- `Button` / `ButtonLink` — variants: primary, honey, secondary, outline,
  ghost; sizes sm/md/lg. Use `buttonClasses()` to style links/buttons alike.
- `Badge` — primary, honey, outline, soft.
- `Card` family — Card, CardHeader, CardTitle, CardDescription, CardContent,
  CardFooter.
- `Input`, `SearchField`, `Select` — form controls, consistent focus rings.
- `Dialog` — Radix-based accessible modal (trigger/content/title/description).
- `Breadcrumb` — items `[{label, href?}]`, last item is current page.
- `Pagination` — page-windowed links with ellipsis.
- `Skeleton`, `ProductCardSkeleton` — loading states.
- `EmptyState`, `ErrorState` — honest empty/failure UI.

## Feature components

- `ProductCard` — renders only real data fields; never fabricates price,
  rating or offers. Shows "Under review" badge for non-published items.
- `CategoryCard` — linked category tile.
- `ArticleCard` — guide/journal card with read-time.
- `AffiliateDisclosure` — required wherever affiliate links appear.
- `Wordmark` — temporary text logo (replace with approved assets later).
- `Header`/`Footer`/`MobileNav` — public shell.
- `ComingSoonPage` — noindex placeholder for unshipped routes.
- `TrustPage` — shared layout for legal/editorial content pages.

## Rules

- Mobile-first, semantic HTML, one `h1` per page, logical heading order.
- Keyboard-navigable; visible `:focus-visible` ring (primary green).
- Accessible names on icon-only controls (`aria-label`).
- No generic SaaS dashboard styling on public pages.
- No fabricated ratings, badges, review counts, or stock counters.
- New primitives go in `ui/`; compose them in feature components.
