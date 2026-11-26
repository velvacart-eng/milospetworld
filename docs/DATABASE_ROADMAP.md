# Database Roadmap

Status: **foundation schema applied in `supabase/migrations/0001_init.sql`**
(SPEC-00/01). SPEC-03 owns the full schema, auth flows and RLS hardening.

## Current schema (foundation)

| Table                              | Purpose                                                | Public read                 |
| ---------------------------------- | ------------------------------------------------------ | --------------------------- |
| `profiles`                         | User profiles + role (`user`/`editor`/`admin`)         | own row only                |
| `categories`                       | Taxonomy, `species`-aware (dog first)                  | all                         |
| `products`                         | Catalogue entries, `content_status` lifecycle          | `published` only            |
| `product_categories`               | Product↔category join                                  | all                         |
| `product_scores`                   | Per-criterion scores + evidence JSONB                  | via published products      |
| `offers`                           | Merchant/country-specific affiliate offers             | active + published products |
| `comparisons` / `comparison_items` | Editorial comparisons                                  | published only              |
| `articles`                         | Guides (`type='guide'`) and journal (`type='journal'`) | published only              |
| `affiliate_clicks`                 | Click attribution events                               | none (server writes only)   |

Conventions: `uuid` PKs (`gen_random_uuid`), `slug` uniques, `created_at` /
`updated_at` (trigger-maintained), `content_status` enum
(`draft → in_review → published → archived`), RLS enabled everywhere.

## Type generation workflow

1. Apply migrations (`supabase db push` or SQL editor).
2. `npm run db:types` → regenerates `src/types/database.types.ts`.
3. Import types in data-access code; never hand-edit generated file.

## SPEC-03 scope (not yet built)

- Full auth flows (`/auth/*`), role-based admin access.
- RLS policy audit: editor/admin write policies via `profiles.role`.
- Storage buckets for authorized product imagery (private by default).
- `research_sources`, `evidence`, `claims`, `product_versions` tables
  (see RESEARCH_ENGINE_ROADMAP).
- Seed expansion: real categories only — no fake products.

## Rules

- Forward-only migrations; never edit applied migrations.
- No product/review/rating seed data until SPEC-22 (verified catalogue).
- Country column pattern (`offers.country`) is the expansion path for
  UK/CA/AU — default `US`.
