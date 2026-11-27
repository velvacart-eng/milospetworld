# Owner Review Path — Launch Assessments

How the 10 draft product assessments go live **without** Devin minting
sessions, impersonating reviewers, or using the service role for gated
actions. Everything runs through the normal-auth RPC workflow as a real
user account.

## What exists now (drafts, invisible publicly)

- 10 `content_items` (`kind='product_assessment'`, slug
  `assessment-<product-slug>`) + v1 draft `content_versions`
- `product_assessment_profiles` structured fields + citations
- Created by `scripts/draft-assessments.mjs` (service role, insert-only,
  drafts — no gate bypass)

## Option A — owner runs the publish script (recommended)

The repo includes `scripts/publish-launch-assessments.mjs`. The owner
runs it locally with **their own** credentials — no password sharing,
no impersonation:

```bash
NEXT_PUBLIC_SUPABASE_URL=... NEXT_PUBLIC_SUPABASE_ANON_KEY=... \
SUPABASE_REVIEW_EMAIL=<owner-email> SUPABASE_REVIEW_PASSWORD=<owner-password> \
node scripts/publish-launch-assessments.mjs
```

(URL/anon key are already in `.env.local` — only the two credential vars
are needed.) The script authenticates via `signInWithPassword` (normal
auth) and executes, per product, in order:

1. `set_product_lifecycle_status` → `active`
2. `set_product_safety_status` → `cleared`
3. `set_product_editorial_status` → `approved`
4. Insert `editorial_assessments` row (`status=complete`, rubric
   `physical-product-editorial` v1) if none exists
5. `submit_content_version` → `ready_for_review`
6. `review_content_version` → `approved` (reviewer = the signed-in user)
7. `publish_product` (full blocker check in SQL)
8. `publish_content_item` → live at `/products/<slug>/assessment`

Every step is permission-checked (`products.write`, `safety.review`,
`editorial.write`, `editorial.review`, `content.publish`,
`products.publish`) and audit-logged. Failures abort that product only.

## Option B — delegated editor account

If a non-owner should run it: owner creates the user at `/admin/users`
with a role granting all six permissions above (super_admin satisfies
all; otherwise compose a role). That user runs the same script with
their own credentials.

## What the owner should review BEFORE running

- Spot-check 2–3 assessments at `/admin/editorial` (read-only list shows
  items/versions) or directly in Supabase Studio → `content_versions`
  body_markdown for `assessment-*` items.
- Confirm verdicts match editorial judgment — the script approves as
  the signed-in reviewer, so the human approval IS the review.
- Products remain `is_affiliate_eligible=false` with zero affiliate
  links — publishing assessments does not monetize anything.

## After publishing

- `/products/<slug>` shows the assessment card; `/products/<slug>/assessment`
  renders the full page; homepage "Milo's Picks" populates (300s revalidate).
- To unpublish later: `unpublish_content_item(item_id)` + product status
  transitions — all audit-logged.
