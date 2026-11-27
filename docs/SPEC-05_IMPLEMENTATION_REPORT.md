# SPEC-05 + SPEC-05A Implementation Report

_Premium product assessment pages + controlled AI image-generation
pipeline._

## 1. Executive summary

SPEC-04's product detail page is now backed by a real assessment model:
published `product_assessment` content with a structured, version-frozen
profile, exposed through security-barrier public views that re-check
every publication and safety gate in SQL. A dedicated assessment page
delivers the evidence-based editorial experience — verdict, weighted
score breakdown, citation-backed benefits/trade-offs, safety notes —
with honest empty states and no fabricated content.

SPEC-05A adds a fully gated image-generation pipeline: provider
interface, Gemini client, private staging buckets, atomic budget
reservation, human review and publication. Generation is disabled by
default at four independent layers; manual upload works with zero AI
configuration.

## 2. SPEC-04 correction outcome

PR #4 (`fix/spec-04-market-pricing`) merged as `2d69767` before this work:
`priceForOffers`/`winningOfferForMarket` resolve prices within exactly
one market and its permitted currency — no cross-market fallback,
fail-closed on missing/ambiguous `market_currency`, and the displayed
price, merchant and verified date all derive from the single winning
offer. Regression suite: 11 market-pricing tests.

## 3. Branch & commits

- Branch: `feat/spec-05-product-assessments`
- Head commit: `4b4b41c` (includes §12a hardening, migration 0021)

## 4. Pull request

https://github.com/gotraveled/milospetworld/pull/5 — **open, awaiting
owner approval; do not merge.** Both Vercel previews pass.

## 5. Files created / modified

**Created**

- `supabase/migrations/0020_product_assessments_media.sql`
- `src/lib/db/assessments.ts` — public assessment repositories
- `src/lib/media-gen/{config,provider,pipeline}.ts` — SPEC-05A pipeline
- `src/lib/admin/media.ts` — staff media helpers
- `src/components/products/assessment.tsx` — assessment UI components
- `src/app/(public)/products/[slug]/assessment/page.tsx`
- `src/app/admin/(panel)/media/{page,actions,media-forms}.tsx`
- `public/brand/{mascot, social-cover}.svg` — original drafts (pending approval)
- `scripts/{spec05-fixtures,capture-spec05-screenshots}.mjs`
- `tests/unit/media-gen.test.ts`
- Docs: `PRODUCT_ASSESSMENTS.md`, `ASSESSMENT_PUBLICATION.md`,
  `IMAGE_GENERATION_ARCHITECTURE.md`, `IMAGE_GENERATION_SECURITY.md`,
  this report
- `docs/screenshots/spec-05/*.png`

**Modified**

- `src/app/(public)/products/[slug]/page.tsx` — assessment summary card
- `src/components/content/content-article.tsx` — exported markdown renderer
- `src/lib/admin/auth.ts` — media permissions grant `/admin` access
- `src/lib/env.ts`, `.env.example` — `IMAGE_GENERATION_ENABLED` flag
- `src/types/database.ts` — regenerated (79 tables, 16 views)
- `tests/unit/database.test.ts` — 6 new SPEC-05/05A DB test groups
- `tests/e2e/smoke.spec.ts` — assessment 404 + admin/media guard tests
- `docs/{BRAND_ASSET_MANIFEST,DATABASE_SCHEMA,RLS_POLICY_MATRIX,
  SEO_ARCHITECTURE,EDITORIAL_POLICY,DEVELOPMENT_ROADMAP,
  IMPLEMENTATION_STATUS}.md`

## 6. Database migration

`0020_product_assessments_media.sql` — applied to remote project and
verified (`79 tables, 16 views, 166 policies, 125 functions`):

- `product_assessment_profiles` + freeze trigger
- 3 public assessment views (security_barrier)
- `media_generation_assets` + status/category/source enums
- 7 lifecycle/budget SECURITY DEFINER functions + grants
- `media.generate` permission → super_admin/admin
- `ai_operation` + `'image_generation'`; budget seeded $0/month
- Fixed latent bugs: `publish/unpublish_content_item` version status,
  `ai_budget_limits.updated_at`

## 7. Public projection & RLS verification

- PGlite: 43/43 DB tests — assessment views expose only fully-gated
  published versions; draft edits invisible; critical flags block;
  insufficient evidence yields no score rows; commercial assessments
  unreachable; media lifecycle transitions enforced; budget fails closed
  at $0 and succeeds under a positive cap with atomic reservation.
- Remote: `verify-remote-rls.mjs` 16/16 PASS post-migration; anon REST
  reads of the three new views return data only for gate-passing rows
  (verified with temporary shot05-* fixtures, since removed).
- No service-role client anywhere in the public read path.

## 8. Screenshots

`docs/screenshots/spec-05/`:

- `product-detail-assessment{,-mobile}.png` — summary card on detail page
- `assessment-page{,-full,-mobile,-scores}.png` — full assessment page

Captured against the production build with temporary `shot05-*` fixtures
(a fully published assessment chain); **all fixtures deleted afterwards**
and remote residue verified zero.

## 9. Image-generation architecture

See `IMAGE_GENERATION_ARCHITECTURE.md`. Provider interface
(`ImageGenerationProvider`) + `GeminiImageProvider`; pipeline:
insert → begin → private staging upload → mark_staged → submit_for_review
→ human review → publish (staging→public copy with rollback).

## 10. Generated asset examples

None — generation stays disabled; no paid API calls were made. Manual
upload path is implemented and exercised by unit/integration tests.

## 11. Provider configuration

`AI_PROVIDER=gemini`, `GEMINI_API_KEY`, `GEMINI_MODEL`,
`IMAGE_GENERATION_ENABLED=false` (default), plus DB-side
`ai_providers.is_enabled` and `ai_budget_limits` cap. Documented in
`.env.example`; no credentials committed.

## 12. Budget enforcement tests

- $0 monthly cap → `media_generation_budget_reserve` raises for staff
- Positive cap → reservation succeeds once; second oversized reservation
  rejected; reconcile records actual cost
- Advisory-lock serialization prevents concurrent overspend
- Anon cannot execute budget functions

## 12a. Final hardening (migration 0021)

Post-review corrections applied on this branch (0020 untouched —
applied remotely already):

- **Reservation binding** — `media_generation_budget_reserve(cost,
  currency, media_asset_id)` requires a `requested`/`ai_generated`
  asset and records `requested_by = auth.uid()`; unbound, manual-upload,
  wrong-state, negative-cost and bad-currency calls all reject.
- **Safe settlement** — reconcile allows only `pending → terminal`;
  terminal rows are immutable except an identical idempotent repeat;
  only the requester, `ai.manage` or service role may reconcile.
- **Failure vs cost** — provider failure before billing settles
  `failed`/no cost; provider success + storage/DB failure settles
  `succeeded` at the estimate; unknown actual cost retains the
  estimate. `media_generation_reconcile_abandoned` recovers stale
  pending reservations (elevated only).
- **Publication** — `publish_media_asset` now requires provenance,
  reviewer and content hash, enforces `<category>/<asset_id>/<file>`
  paths, and a unique `(bucket,path)` index + `approved` predicate
  block duplicates/races. `publishAsset()` pre-checks approval, uses
  `upsert:false`, rolls back the public copy on RPC failure, and
  records recoverable orphans (`media_asset_record_orphan` /
  `media_asset_orphans` / `media_asset_clear_orphan`) that can never
  target a published asset.
- **Image inputs** — new `image-validate.ts` sniffs decoded magic
  bytes (PNG/JPEG/WebP/AVIF; SVG rejected), caps size/dimensions/
  pixels, allow-lists aspect ratios; provider responses are re-sniffed,
  size-capped and time-out at 120 s.

## 12b. SPEC-05B accounting & integrity corrections (migration 0022)

- **Abandoned reservations are billing-aware** — asset still
  `requested` ⇒ confirmed unbilled (`failed`, cost 0,
  `abandoned_unbilled`); anything further ⇒ billing unknown ⇒ `failed`
  retaining the estimate (`abandoned_billing_unknown`). Budget spend
  now counts `failed` rows with positive actual cost. Interval
  validated (0–7 days); active requests untouched.
- **Trusted settlement** — reconcile restricted to service role /
  `ai.manage`; the app settles through `createPrivilegedClient()`.
  Reserve signature is now `(asset, provider_key, model_key)` and
  derives the estimate in-DB from `ai_models.image_cost_minor`
  (new column; NULL ⇒ fail closed). Provider/model ids recorded on the
  usage event; client-supplied cost removed from the form.
- **Billing classification** — `ProviderError.billing`: 4xx =
  unbilled; timeout/network/5xx/malformed = unknown ⇒ estimate
  retained. Provider-success-then-storage-failure still settles
  `succeeded` at cost.
- **Publication/orphan integrity** — orphan record validates public
  bucket + `<category>/<asset_id>/` path and rejects cross-asset
  locations; clear_orphan rechecks live publication references;
  `cleanupOrphanedPublicObjects()` + admin button provide executable
  cleanup. `publishAsset` verifies staged SHA-256 against the approved
  `content_hash` before writing publicly.
- **Storage bypass closed** — authenticated write/update/delete
  policies dropped on `product-media`/`editorial-media`; publication
  copies are service-role writes only (verified remotely via
  `pg_policies`).

## 13. Test results

- Unit: **129/129** (17 files) — incl. 11 market-pricing, 4 media-gen
  gate, 5 image-validate, 6 provider-billing, 5 publish-asset,
  51 DB regression (0021+0022 hostile-RPC/pricing/abandoned/orphan/
  storage-policy cases)
- Playwright: **39/39**
- typecheck ✅ lint ✅ build ✅
- `npm audit --omit=dev`: **0 vulnerabilities**; full audit shows 3
  advisories, all in **dev-only** `vitest`/`tinypool` (pre-existing at
  3.2.7; fix requires breaking vitest 5 upgrade — deferred, no
  production dependency affected)
- Remote: migrations **0020+0021+0022 applied**; RLS 16/16 PASS;
  storage write policies on public media buckets verified removed

## 14. Known limitations / deferred

- Assessment authoring UI (creating profiles/versions) is function-level
  only — editorial workflow UI is SPEC-12/13 scope.
- Generated-image dimensions rely on header sniffing (PNG/JPEG); WebP/AVIF
  fall back to null dimensions — acceptable for staging metadata.
- CWV not measured — not claimed.
- `contentHref` does not map `product_assessment` items into "Related
  reading" (they have a dedicated product-scoped route instead).
