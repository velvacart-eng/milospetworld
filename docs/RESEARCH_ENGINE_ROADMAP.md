# Research Engine Roadmap

**Status: documented plan only — NOT implemented (SPEC-08 through SPEC-13).**
This document defines the pipeline architecture so future specs build toward
it without conflicting decisions.

## Planned pipeline

```
Product discovery
  → Authorized source collection
  → Evidence extraction
  → Claim verification
  → Conflict detection
  → Product safety evaluation
  → Editorial assessment
  → Commercial assessment
  → AI content drafting
  → Human approval          (HARD GATE — nothing publishes without it)
  → Publication
  → Evidence & offer monitoring (continuous)
```

## Evidence model — claims must be typed

Every extracted claim carries one of these types; they are never blended:

| Type                       | Meaning                                                    |
| -------------------------- | ---------------------------------------------------------- |
| `manufacturer_claim`       | What the brand says — unverified until corroborated        |
| `independent_fact`         | Supported by tests, studies, standards bodies              |
| `customer_opinion`         | Owner feedback — sentiment, never fact                     |
| `editorial_interpretation` | Our analysis — labeled as such                             |
| `unknown`                  | Explicitly marked when evidence is insufficient            |
| `hands_on_test`            | Genuine first-party testing (requires documented protocol) |

## Planned tables (SPEC-08+)

- `research_sources` — authorized sources with terms/robots compliance flags
- `evidence` — extracted claims linked to sources + type above
- `claim_verifications` — verification status + verifier (human or pipeline)
- `product_versions` — formulation/spec snapshots for change detection
- `safety_flags` — recalls, hazards, unresolved concerns (blocks recommendations)

## Scoring independence (SPEC-11)

`product_scores` criteria and weights are editorial decisions stored
separately from `offers`. No query, job or AI prompt may feed commission
data into scoring inputs. Reviews must be able to prove this separation.

## AI role boundaries (SPEC-09/10/12)

- AI assists: source summarization, evidence organization, draft generation.
- AI never: publishes, sets scores, verifies claims, or bypasses approval.
- All AI output carries provenance metadata (provider, model, prompt version).
- Budget enforced via `AI_MONTHLY_BUDGET_USD`; provider abstraction in
  `src/lib/ai/providers/` (Gemini default per `.env.example`).

## Source authorization

Only sources we are permitted to collect from (official specs, licensed
review datasets, public recalls databases, owner communities per their
terms). No paywalled scraping, no ToS violations. SSRF protections required
before any URL-fetching worker exists (see SECURITY_REQUIREMENTS).
