# Publication Gates (SPEC-03 §14)

Publication eligibility is enforced **in the database**, not just the UI.
All gates are `SECURITY DEFINER` functions with fixed `search_path`,
explicit permission checks and audit writes. Direct table writes cannot
bypass them: `publication_records` has no write policies, and the
`public_*` views only expose rows that already satisfy every condition.

## Product gate — `product_publication_blockers(product_id)`

Returns a `text[]` of unmet requirements; empty = eligible. Checks:

| Blocker | Requirement |
|---|---|
| `product_not_found` | row exists |
| `missing_identity_fields` | name, slug, short_description non-empty |
| `missing_primary_category` | a `product_categories` row with `is_primary` |
| `lifecycle_not_active` | `lifecycle_status = 'active'` |
| `no_evidence` | ≥1 `evidence_items` row for the product |
| `editorial_review_incomplete` | ≥1 `editorial_assessments` with `status='complete'` |
| `safety_review_not_cleared` | `safety_review_status = 'cleared'` |
| `critical_safety_flag_open` | no open critical flag (unverified/under_review/confirmed) |
| `no_approved_assessment_version` | an approved `content_versions` row of kind `product_assessment` referencing the product as `subject` |

`publish_product(product_id)` requires `products.publish` (or service
role), re-evaluates the blockers inside the same transaction, then sets
`editorial_status='published'` and writes an audit event.
`archive_product(product_id, reason)` requires `products.archive`.

## Offer gate — `offer_publication_blockers(offer_id)`

Everything in the product gate **plus**:

- `offer_status = 'active'`, not expired, `last_verified_at` present and
  **fresh** (≤ 180 days — stale verification hides the offer until
  re-verified; constant in `0017`)
- `is_affiliate_eligible`, availability ≠ `discontinued`
- `price_display_eligibility ≠ 'prohibited'`
- merchant `partner_status = 'approved'`
- market `is_active`
- program (when present) `status='active'` AND `partner_status='approved'`

The `public_product_offers` view applies the same filters at read time —
even if a row slips through, it cannot surface publicly. Price columns are
NULL unless display is `allowed`.

## Content gate — `publish_content_item(item_id, version_id)`

Requires `content.publish`. The version must belong to the item, have
`status='approved'`, and have at least one `content_reviews` row with
`decision='approved'` **for that exact version**. Publishing sets
`published_version_id`, stamps `first_published_at`, and appends a
`publication_records` row. `unpublish_content_item` returns the item to
`approved` workflow state and closes the open publication record.

Editing approved content must create a new `content_versions` row —
submitted versions are immutable (trigger-enforced), so the live version
can never change silently.

## Write-path enforcement (migration 0017)

RLS is row-level only, so publication-sensitive **columns** are protected
by column-level grants: `products.{lifecycle_status,editorial_status,
safety_review_status,last_reviewed_at}`, `content_items.{workflow_status,
published_version_id,first_published_at,last_substantive_update_at}`,
`content_versions.{status,submitted_*,approved_*}`,
`product_offers.offer_status`, `affiliate_programs.{status,
partner_status}`, `merchants.status`, `affiliate_networks.status` cannot
be written via plain INSERT/UPDATE by `authenticated` — even by holders
of the corresponding manage permission. They change only through the
permission-checked, audit-logged functions: `publish_product`,
`archive_product`, `set_product_editorial_status` (rejects
`published`/`archived`), `set_product_safety_status` (`safety.review`),
`set_product_lifecycle_status`, `set_content_workflow_status` (rejects
`published`), `submit_content_version`, `review_content_version`
(`editorial.review`, reviewer-bound), `set_offer_status`,
`set_program_status` (`affiliates.manage`), `set_partner_status`
(`affiliates.approve` — super_admin only).

## Safety auto-block

Trigger `product_safety_flags_block_trg`: inserting/updating a flag with
`severity='critical'` + `resolution_status='open'` + verification in
(`unverified`,`under_review`,`confirmed`) flips the product's
`safety_review_status` to `flagged` and writes a `safety.flag_block`
audit event. Both public views exclude non-`cleared` products
immediately — recommendation and offer exposure stop until a reviewer
(`safety.review`) resolves the flag and restores `cleared`.

## Tests

`tests/unit/database.test.ts` verifies: blockers reported for an
incomplete product, `publish_product` rejects unauthorized callers and
blocked products, critical flag flips safety status, offer expiry hides
public offers, submitted versions are immutable.
