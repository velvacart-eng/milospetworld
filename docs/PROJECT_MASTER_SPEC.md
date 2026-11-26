# Milo's Pet World — Master Project Specification

> This document is the source of truth for all future implementation work.
> Coding agents MUST read this before starting any SPEC. If a task conflicts
> with this document, stop and ask — do not silently deviate.

## 1. Product

**Milo's Pet World** — an international pet product discovery, affiliate
marketing and educational platform.

- Production domain: `https://milospetworld.com`
- Tagline: **Better Choices. Happier Pets.**
- Mascot: Milo, a friendly Golden Retriever wearing a forest-green bandana
- Initial market: dogs, United States. Future: UK, CA, AU; then cats/other pets.
- Business model: 80% organic / 20% paid acquisition target (subject to
  affiliate program and ad-network eligibility).

This is a long-term commercial project. No demo-grade shortcuts, no fabricated
data, no fake trust signals.

## 2. Technology stack (mandatory)

| Layer                 | Choice                                         |
| --------------------- | ---------------------------------------------- |
| Framework             | Next.js 16 App Router                          |
| UI                    | React 19, TypeScript strict                    |
| Styling               | Tailwind CSS 4 (CSS-first `@theme` tokens)     |
| Components            | shadcn-style primitives in `src/components/ui` |
| Icons                 | lucide-react                                   |
| Database/Auth/Storage | Supabase (PostgreSQL, Auth, Storage)           |
| Validation            | Zod                                            |
| Tests                 | Vitest (unit), Playwright (e2e)                |
| Lint/Format           | ESLint flat config, Prettier                   |
| Hosting               | Vercel                                         |
| Package manager       | npm, committed lockfile                        |

Forbidden: WordPress, WooCommerce, Shopify, Firebase, separate backend framework.

## 3. Brand system

- Colors: primary `#245C46` forest green, honey `#E7A936`, cream `#FFF8EC`,
  charcoal `#26332E`, white, soft green `#F4F7F4`, border `#DDE5DF`,
  light honey `#FDF0D8`.
- Type: headings Nunito Sans, body Inter (via `next/font/google`).
- Personality: friendly, trustworthy, modern, professional, warm,
  approachable, premium-but-affordable.
- Design rules: mobile-first, ~1440px max content width, rounded cards,
  accessible contrast, no excessive gradients/animation, no generic
  dropshipping/SaaS aesthetic, no fabricated badges/ratings.
- Logo: temporary text-based wordmark (`src/components/brand/wordmark.tsx`)
  until approved assets arrive. Never copy another company's logo or use
  unauthorized pet photography.

## 4. Architecture

Modular monolith. Layers:

- `src/app` — routes only; thin pages composing features/components.
  Route groups: `(public)`, `admin`, `api`, `auth`.
- `src/components` — presentational UI. `ui/` = design system.
- `src/features` — domain modules: catalogue, research, evidence, scoring,
  affiliates, editorial, analytics, search. **Create only when needed.**
- `src/lib` — infrastructure: supabase clients, env, seo, validation, jobs,
  security, ai/.
- `src/config` — static config + feature flags.
- `src/types` — shared domain types + generated DB types.

Rules:

- Server Components by default; Client Components only for interaction.
- Secrets and privileged operations are server-only (`server-only` package
  guards `lib/supabase/server.ts` and `admin.ts`).
- No microservices. No meaningless placeholder files.
- Future routes stay disabled/unindexed until implemented.

## 5. Environment & secrets

See `.env.example` — it is the contract. All env vars are optional at build
time; features activate only when their config is present and fail with clear
errors otherwise. Never simulate auth/db success. Never commit credentials.
`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `RESEND_API_KEY`, `CRON_SECRET`
are server-only.

## 6. Editorial rules (mandatory, non-negotiable)

Never fabricate: reviews, testimonials, sales stats, bestseller rankings,
ratings, search volumes, conversion rates, expert credentials, vet
endorsements, testing experience, citations, prices.

- AI drafts never auto-publish; human approval is a hard gate.
- Unresolved critical safety concerns block recommendations.
- Dog training content prioritizes humane, reward-based methods.
- Only authorized images and permitted source material.
- Scores are independent of affiliate commissions.

## 7. Security baseline

Implemented: env Zod validation, server-only privileged modules, security
headers (CSP foundation, Referrer-Policy, Permissions-Policy,
nosniff, frame deny), `safeRedirectPath` (no open redirects), Zod input
schemas, no hardcoded secrets, RLS on all public tables (SPEC-03 deepens).

Future requirements documented in `docs/SECURITY_REQUIREMENTS.md`:
Supabase RLS review, RBAC, SSRF protection, prompt-injection resistance,
source validation, rate limiting, webhook verification, audit logs, AI
budget enforcement.

## 8. SEO baseline

Centralized metadata + title template, canonical helper, OG + Twitter cards,
robots (env-aware: previews are noindex), sitemap of implemented routes only,
Organization/WebSite JSON-LD with confirmed details only. No fake
Product/Review/AggregateRating structured data.

## 9. Testing & quality gates

`npm run typecheck` · `npm run lint` · `npm test` · `npm run test:e2e` ·
`npm run build` · `npm run format:check`. All must pass before merge.

## 10. Git workflow

- Work happens on `feat/spec-00-01-foundation` (and future `feat/spec-*` branches).
- Meaningful commits; never force-push or rewrite shared history.
- PRs target `main`. No deploy to production domain until SPEC-23.
- Author commits as the GitHub account that owns the repo (Vercel deploy
  eligibility depends on commit author — see team memory).

## 11. Spec roadmap

SPEC-02 homepage/nav completion · SPEC-03 Supabase schema/auth/RLS ·
SPEC-04 catalogue & category pages · SPEC-05 product pages · SPEC-06 admin
dashboard · SPEC-07 merchants/affiliates · SPEC-08 research sources/evidence ·
SPEC-09 AI provider abstraction + budgets · SPEC-10 discovery workflow ·
SPEC-11 scoring · SPEC-12 content generation/versioning · SPEC-13 approval
gates · SPEC-14 comparisons · SPEC-15 guides · SPEC-16 search/filtering ·
SPEC-17 affiliate tracking/analytics · SPEC-18 workers/monitoring ·
SPEC-19 advanced SEO · SPEC-20 interactive tools · SPEC-21 security/perf/a11y
audit · SPEC-22 verified catalogue · SPEC-23 launch.

**Do not implement future specs prematurely.** Each spec gets its own
approval before work begins.
