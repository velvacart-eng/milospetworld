# Design System

Tokens live in `src/app/globals.css` via Tailwind CSS 4 `@theme`. Components
live in `src/components/ui/` (primitives) and feature folders
(`components/home`, `components/products`, `components/content`,
`components/layout`, `components/brand`).

SPEC-02 additions: homepage section components (`components/home/`),
mega menu + mobile drawer + search dialog (`components/layout/`),
`prefers-reduced-motion` global override, and `next/image` for all
photographic slots (SVG brand marks stay `<img>`).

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

- `ProductCard` — renders only real data fields (image, name, brand,
  category, research status, editorial summary, verified score, authorized
  price); never fabricates price, rating or offers.
- `CategoryCard` — linked category tile with authorized image or original
  icon fallback and accessible alt text.
- `ArticleCard` — guide/journal card with image, dates, author, read-time.
- `AffiliateDisclosure` — required wherever affiliate links appear.
- `Wordmark` — uses centralized brand assets (`config/assets.ts`); falls
  back gracefully while photo slots are `null`.
- `Header`/`Footer`/`DesktopNav`/`MobileNav`/`SearchButton`/`SearchDialog` —
  public shell; mega menu and drawer are keyboard-accessible.
- `ComingSoonPage` — noindex placeholder for unshipped routes.
- `TrustPage` — shared layout for legal/editorial content pages.
- Homepage sections (`components/home/`) — see
  `docs/HOMEPAGE_SECTION_CONTRACTS.md` for visibility/data rules.

## Rules

- Mobile-first, semantic HTML, one `h1` per page, logical heading order.
- Keyboard-navigable; visible `:focus-visible` ring (primary green).
- Accessible names on icon-only controls (`aria-label`).
- No generic SaaS dashboard styling on public pages.
- No fabricated ratings, badges, review counts, or stock counters.
- New primitives go in `ui/`; compose them in feature components.
