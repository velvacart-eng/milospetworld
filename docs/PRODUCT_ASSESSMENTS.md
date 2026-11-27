# Product Assessments (SPEC-05)

How Milo's Pet World publishes evidence-based product assessments and how
they reach the public site.

## Model

An **assessment** is a `content_items` row with `kind = 'product_assessment'`
whose **published `content_versions` row** carries the full editorial
content (Markdown body). A `product_assessment_profiles` row (migration
0020) binds structured fields to that exact version:

- `verdict` — recommended / recommended_with_caveats / not_recommended
- `assessment_summary` — one-paragraph editorial summary
- `key_benefits`, `trade_offs`, `best_suited_for`,
  `important_considerations` — JSON arrays of `{text, basis}` entries;
  `basis: "evidence"` requires supporting citations, `"interpretation"` is
  rendered with an "Editorial judgement" label
- `safety_notes`, `evidence_confidence` (limited / moderate / strong)

The product↔assessment link is `content_products` with `role = 'subject'`
on the **version**, so a product can accumulate versioned assessments over
time while each published page always points at one exact version.

## Freeze rule

`product_assessment_profiles` cannot be inserted, updated or deleted once
its `content_version` reaches `approved`, `published` or `archived`
(trigger `product_assessment_profiles_frozen_trg`). Corrections require a
new content version — published assessments can never be silently edited.

## Public projections (migration 0020)

All public reads go through security-barrier views; base tables stay
staff-only:

| View | Exposes |
| ---- | ------- |
| `public_product_assessments` | Published assessment + profile fields for eligible products only |
| `public_product_assessment_citations` | Minimal citation labels/kinds/source names for the published version |
| `public_product_score_breakdown` | Per-criterion scores for the latest **complete + evidence-sufficient** editorial assessment |

Every view re-checks the full gate chain in SQL:

1. `content_items.workflow_status = 'published'` and
   `published_version_id` points at a `content_versions` row with
   `status = 'published'` — the **exact approved version**, never a draft.
2. An approving `content_reviews` row exists for that version.
3. A live `publication_records` row (`unpublished_at is null`) exists.
4. Product gates: `editorial_status = 'published'`,
   `lifecycle_status = 'active'`, `safety_review_status = 'cleared'`,
   and **no open critical safety flag** (`unverified`/`under_review`/
   `confirmed` severities block immediately).
5. `kind = 'product_assessment'` only — buying guides, comparisons and
   other content kinds never appear here.

Consequence: unpublishing content or flagging a critical safety issue
removes the assessment from public views on the next request — no cache
or app-layer state can keep it visible.

## Scores

`public_product_score_breakdown` only returns rows when the latest
`editorial_assessments` row is `status = 'complete'` **and**
`evidence_sufficient = true`. Insufficient evidence → empty result → the
UI renders no numerical score. Scores are editorial judgements weighted
by `scoring_criteria.weight_pct`; they are never customer ratings.

`commercial_assessments` remain private (staff-only RLS, anon-revoked)
and are never joined into public projections.

## Rendering

- `/products/[slug]` — `AssessmentSummaryCard` (verdict, summary, top
  benefits, evidence confidence, link) when a published assessment exists.
- `/products/[slug]/assessment` — full page: verdict + confidence badges,
  Markdown body, structured sections, safety notes, score breakdown,
  citations, Article + BreadcrumbList JSON-LD. Returns 404 when no
  published assessment exists.

Repository: `src/lib/db/assessments.ts` (projection views only — no base
table access, no service-role client).
