# Assessment Publication Gates (SPEC-05)

The rules that decide when an assessment may become public. Enforced in
SQL inside the 0020 projection views — the application cannot bypass them.

## Required for public exposure

All of the following must hold simultaneously:

| Gate | Source |
| ---- | ------ |
| Content item `workflow_status = 'published'` | `content_items` |
| `published_version_id` → version with `status = 'published'` | `content_versions` |
| Version carries an `approved` `content_reviews` row | `content_reviews` |
| Live `publication_records` row for that item+version | `publication_records` |
| `kind = 'product_assessment'` | `content_items` |
| Product `editorial_status = 'published'` | `products` |
| Product `lifecycle_status = 'active'` | `products` |
| Product `safety_review_status = 'cleared'` | `products` |
| No open critical safety flag | `product_safety_flags` |

## Critical safety flags

A `product_safety_flags` row with `severity = 'critical'`,
`resolution_status = 'open'`, and `verification_status` in
(`unverified`, `under_review`, `confirmed`) **immediately blocks** all
public assessment views for that product — including already-published
content. Resolution or verification downgrade restores eligibility.

## Draft isolation

- Draft/new versions live in `content_versions` with
  `status != 'published'` and are invisible to every public view.
- `published_version_id` only ever points at the approved+published
  version; edits produce a new version that must re-pass review before
  publication.
- `product_assessment_profiles` freezes once its version is approved —
  structured fields cannot drift from the approved text.

## Unpublish / archive

`unpublish_content_item()` sets `workflow_status = 'approved'`, restores
the version to `approved`, and closes `publication_records`
(`unpublished_at`). Every gate above then fails → the assessment
disappears publicly on the next read. Re-publish requires the version to
be `approved` again plus a fresh `publication_records` row.

## Scores

A numerical score appears only when the latest `editorial_assessments`
row is `complete` **and** `evidence_sufficient`. Otherwise the breakdown
view returns zero rows and no score is rendered anywhere.

## Commercial separation

`commercial_assessments` has no public projection. Affiliate/commercial
scoring never influences editorial verdicts, scores, or public content.
