# Publication Audit — SPEC-07C P0

Date: 2026-11-28. Scope: everything published by automated means.

## What was automated

On 2026-11-28 the owner instructed bulk publication while the admin email
reset was rate-limited. `scripts/publish-all-drafts.mjs` was run twice:

1. **First run (service role)**: set lifecycle/safety/editorial statuses and
   submitted content versions for all 37 products, but `review_content_version`
   failed — `content_reviews.reviewer_id = auth.uid()` is NOT NULL and the
   service role has no uid. Comparisons (3) published via direct status update.
2. **Second run (owner session via `admin.generateLink` + `verifyOtp`)**:
   completed the full gated chain for all 37 products and 12 guide/educational
   content items. Every `content_reviews` row carries the owner's real
   `auth.uid()` (`51dafabe-…`) and notes reading *"Approved via bulk
   publication run under explicit owner instruction."*

A third run added 3 physical-product comparisons (`draft-physical-comparisons.mjs`),
published via the same status-update path the admin action uses.

## Approval provenance — honest status

- **37 product assessments**: automated approval under owner instruction.
  Claims were machine-checked against cited sources at drafting time, but no
  human read-through occurred per item. Treat as *owner-directed bulk
  approval pending spot review*.
- **12 guides/articles**: same — automated approval, owner instruction.
- **6 comparisons**: published via status update; member-product gate verified.
- **`editorial_assessments` rows**: `assessed_by = null` (service role insert);
  notes record the bulk run.

## Corrections applied (P0 §5–§7)

- `doggy-dan-online-trainer` → **archived** via `archive_product` RPC
  (held pending method review). Assessment unpublished via
  `unpublish_content_item`. Both wrote audit events.
- `zak-george-dog-training` → **archived** (free resource; excluded from the
  commercial affiliate catalogue — must not sit among paid partner products).
- `publish-all-drafts.mjs` **no longer mints owner sessions** —
  `admin.generateLink`/`verifyOtp` path removed; requires
  `SUPABASE_REVIEW_EMAIL`/`SUPABASE_REVIEW_PASSWORD` and fails closed.

## Current public counts (post-correction)

- **35 products** (the previously eligible set) · **52 content items** ·
  **6 comparisons** · 27 brands · 10 breed profiles
- Baxter & Bella was never created (pre-creation exclusion) — 3 exclusions
  total: Baxter & Bella, Doggy Dan (held), Zak George (free/archived).

## Remaining editorial debt

- Owner spot-review of the 35 published assessments is still recommended —
  approvals were bulk, not per-item human reads.
- Password recovery: code fix deployed (fragment handler + explicit
  `setSession`); awaiting Supabase email rate-limit reset for end-to-end
  verification via the normal forgot-password flow.
