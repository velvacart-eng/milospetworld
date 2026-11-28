# Comparison Audit — SPEC 07D §E

Generated: 2026-11-28 · Source: live `comparisons`, `comparison_criteria`, `comparison_results`, `comparison_products` tables.

## Verification results

| Check | Result |
|---|---|
| Criteria weight sums | ✅ All 6 comparisons sum to exactly 100% |
| Criteria per comparison | 4 each (category-appropriate keys) |
| Product eligibility | ✅ All members are published products in `public_product_catalog` (view enforces gate) |
| Verdict consistency | ✅ Verdicts are per-criterion (`recommended`/`neutral`/`not_recommended`); page shows weighted 0–10 scores per criterion — **no overall winner is declared**, consistent with "no winner without comparable evidence" |
| Score coverage | ⚠️ **4 product slots have only 3 of 4 criteria scored** — see below |

## Weighted standings (computed from stored scores)

| Comparison | Standings (weighted /10) |
|---|---|
| online-dog-training-programs-compared | Brain Training 8.1 = SpiritDog 8.1 > K9 of Mine 7.4 > K9TI 6.9 |
| positive-reinforcement-dog-academies | 3 Lost Dogs 8.3 > Fenzi 7.6 > Pupford 7.4 > Dogmantics 6.7 |
| durable-fetch-and-enrichment-toys | KONG Flyer 8.2 > West Paw Toppl 8.1 > KONG Wubba 5.3* > Chuckit Launcher 5.3* |
| kong-classic-vs-west-paw-toppl | West Paw Toppl 8.4 > KONG Classic 8.2 |
| best-dog-harnesses-compared | Ruffwear Front Range 8.4 > Kurgo 7.7 > Easy Walk 7.3 > Gentle Leader 6.1* |
| best-puzzle-toys-for-dogs-compared | LickiMat 7.6 = KONG Wobbler 7.6 > Nina Ottosson 7.5 > Hide-a-Squirrel 5.7* |

\* partial coverage (3/4 criteria) — standings skew low; do not read as definitive.

## Findings requiring editorial action

1. **Missing criterion scores** — these product×comparison pairs lack one criterion score each; rankings involving them are provisional:
   - durable-fetch-and-enrichment-toys: KONG Wubba, Chuckit! Ultra Ball Launcher
   - best-dog-harnesses-compared: PetSafe Gentle Leader Headcollar
   - best-puzzle-toys-for-dogs-compared: Outward Hound Hide A Squirrel
2. **Exact ties** (8.1/8.1, 7.6/7.6) — page correctly avoids crowning a winner; consider tie-break narrative in content if desired.
3. **Evidence backing** — `comparison_results.evidence_ids` should be populated per score; verify during editorial review.

## Recommended next step

Human editor completes the 4 missing criterion scores (or marks them insufficient-evidence), then re-publishes affected comparison versions. No automatic scoring applied — consistent with publication gates.
