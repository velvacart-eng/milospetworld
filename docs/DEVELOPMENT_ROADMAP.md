# Development Roadmap

Full spec index lives in `docs/PROJECT_MASTER_SPEC.md` §11. This file adds
execution notes: dependencies, risks and entry criteria per spec.

| Spec    | Scope                              | Depends on    | Entry criteria                                     |
| ------- | ---------------------------------- | ------------- | -------------------------------------------------- |
| SPEC-02 | Complete homepage + responsive nav | SPEC-00/01 ✅ | ✅ Merged (PR #2)                                  |
| SPEC-03 | Supabase schema, auth, RLS         | SPEC-00/01 ✅ | ✅ Merged (PR #2) — remote verified                |
| SPEC-04 | Product catalogue + category pages | SPEC-03       | ✅ Merged (PR #3 + PR #4)                          |
| SPEC-05 | Individual product pages           | SPEC-04       | 🔄 In progress — PR pending; assessment projections + premium page + gated image pipeline built |
| SPEC-06 | Admin dashboard                    | SPEC-03       | RBAC roles defined                                 |
| SPEC-07 | Merchants + affiliate management   | SPEC-03/06    | Affiliate program applications approved            |
| SPEC-08 | Research sources + evidence engine | SPEC-03/09    | Source allowlist + legal review                    |
| SPEC-09 | AI provider abstraction + budgets  | —             | Provider accounts + budget caps approved           |
| SPEC-10 | Discovery/research workflow        | SPEC-08/09    | Evidence schema migrated                           |
| SPEC-11 | Editorial + commercial scoring     | SPEC-10       | Scoring criteria documented                        |
| SPEC-12 | Content generation + versioning    | SPEC-10/11    | Prompt library + provenance schema                 |
| SPEC-13 | Approval + publication gates       | SPEC-12       | Editorial workflow sign-off                        |
| SPEC-14 | Comparison engine                  | SPEC-05/11    | Comparison data model                              |
| SPEC-15 | Buying guides + problem pages      | SPEC-13       | Guide template approved                            |
| SPEC-16 | Search + filtering                 | SPEC-04       | Postgres FTS vs dedicated search decision          |
| SPEC-XX | Catalogue query engine (DB-side)    | SPEC-04       | Triggered by observed scale — see below            |
| SPEC-17 | Affiliate tracking + analytics     | SPEC-07       | Click endpoint + GA decision                       |
| SPEC-18 | Background workers + monitoring    | SPEC-03/09    | Queue/cron infrastructure choice                   |
| SPEC-19 | Advanced SEO + structured data     | SPEC-04/05/15 | Verified catalogue data only                       |
| SPEC-20 | Interactive pet tools              | —             | Tool specs (checklist, harness finder, calculator) |
| SPEC-21 | Security/perf/a11y audit           | all above     | Pre-launch gate                                    |
| SPEC-22 | Initial verified catalogue         | SPEC-08–13    | Minimum viable researched set                      |
| SPEC-23 | Production deployment + launch     | SPEC-21/22    | All gates green, domain/DNS ready                  |

## Catalogue scalability trigger (SPEC-04 §1.2)

`/products` currently filters, sorts, facets and paginates in application
memory over the public projections. This is acceptable for a curated
catalogue but has a hard ceiling. Schedule the DB-side query engine
(indexed filtering, stable sorting, cursor/keyset pagination, exact
counts, market-scoped price filtering, facet aggregation, benchmarks +
query-plan verification) when **any** trigger is observed:

- published products > ~2,000 rows, or
- `/products` p95 response > ~800 ms, or
- catalogue-read egress becomes a measurable cost, or
- facet computation dominates request CPU.

Do not wait for an arbitrary catalogue size — migrate on measured
latency/resource signals. See `docs/PRODUCT_CATALOGUE.md` and
`docs/SPEC-04_IMPLEMENTATION_REPORT.md` §11.

## Standing risks

- **Affiliate program eligibility** — some networks reject new sites; apply
  early (SPEC-07) but expect delays.
- **AI costs** — budget caps enforced from day one (`AI_MONTHLY_BUDGET_USD`).
- **Content velocity vs quality** — editorial gate is non-negotiable; plan
  publishing cadence accordingly.
- **Vercel deploy identity** — commits must be authored by the GitHub
  account tied to the Vercel team (see team memory on email mapping).
  Interim: SPEC-02 commits are authored as `hexkeyllc@gmail.com` because
  `iamvijaymehra@gmail.com` was flagged by GitHub and cannot be linked to
  Vercel; revisit author identity before SPEC-23 production deploy.
