# Database Schema — Milo's Pet World (SPEC-03 + SPEC-04)

PostgreSQL (Supabase) schema implemented by `supabase/migrations/0001`–`0023`.
All domain tables use UUID primary keys, `timestamptz` timestamps (UTC),
integer minor units for money, ISO 4217 currencies, explicit lifecycle
statuses and prefer archive states over deletion.

## Domain map

| Area | Tables |
|---|---|
| Identity & RBAC | `profiles`, `roles`, `permissions`, `role_permissions`, `user_roles` |
| Markets & taxonomy | `markets`, `pet_types`, `categories` (hierarchical, cycle-safe), `customer_needs`, `category_customer_needs`, `brands`, `brand_markets` |
| Product catalogue | `products`, `product_categories`, `product_customer_needs`, `product_variants`, `product_identifiers`, `product_media`, `product_features`, `product_specifications`, `product_relationships`, `product_internal_notes` |
| Attributes (EAV) | `attribute_definitions`, `category_attributes`, `product_attribute_values` (values distinguish `unknown` / `not_applicable` / `verified`) |
| Merchants & affiliate | `affiliate_networks`, `merchants`, `merchant_markets`, `affiliate_programs`, `affiliate_program_markets`, `affiliate_program_terms`, `product_offers`, `offer_price_history`, `affiliate_links` |
| Research & evidence | `research_sources`, `source_documents`, `source_snapshots`, `research_runs`, `research_tasks`, `evidence_items`, `product_claims`, `claim_evidence` |
| Safety | `product_safety_reviews`, `product_safety_flags`, `product_recall_records` |
| Scoring | `scoring_rubrics`, `scoring_criteria`, `editorial_assessments`, `editorial_assessment_scores`, `commercial_assessments`, `commercial_assessment_scores` (editorial ≠ commercial, always) |
| Editorial content | `content_items`, `content_versions` (immutable after submission), `content_products`, `content_categories`, `content_citations`, `content_reviews`, `publication_records`, `content_redirects` |
| Comparisons | `comparisons`, `comparison_products` (2–4 enforced), `comparison_criteria`, `comparison_results` |
| AI infrastructure | `ai_providers`, `ai_models`, `ai_budget_limits`, `ai_usage_events`, `ai_prompt_versions`, `background_jobs`, `job_attempts` |
| Analytics & audit | `affiliate_click_events`, `affiliate_conversion_events` (idempotent imports), `affiliate_import_batches`, `audit_events` (append-only), `system_settings`, `feature_flags` |

## Key design decisions

- **Money**: `price_amount_minor bigint` + `char(3)` ISO currency. No floats.
- **Offers vs product type**: a physical product can carry affiliate offers
  today and direct-commerce offers later — channel lives on `product_offers`,
  never on `products.product_type`.
- **Commercial partner lifecycle**: `partner_status` enum
  (`discovered → under_review → application_pending → approved/rejected/
  suspended/inactive`) — nothing is seeded as an approved partnership.
- **Content workflow**: `content_items.workflow_status`
  (draft → researching → awaiting_evidence → ready_for_review →
  changes_requested → approved → published → archived).
  `content_versions` become immutable once `submitted_for_review_at` is set;
  approval binds to a specific version; publishing goes through
  `publish_content_item()` only.
- **Safety**: unresolved `critical` flags auto-flip
  `products.safety_review_status` to `flagged` via trigger and block all
  public projections until reviewed.
- **Dropshipping-ready**: `product_identifiers` (gtin/upc/ean/asin/mpn/
  merchant_sku) and `product_variants` are designed so supplier mappings,
  warehouse inventory and direct-commerce offers can be added later without
  duplicating the catalogue. Commerce feature flags ship disabled.

## Public surface

Anonymous/authenticated clients never read base tables for public content.
SPEC-04 (`0018`) extended the projection layer; all views are
`security_barrier` and gate on `published + active + safety-cleared`:

SPEC-03 views:

- `public_products` — published + active + safety-cleared products
- `public_product_categories` — category links for published products
- `public_product_offers` — verified, active, approved, unexpired offers on
  active markets; price columns are NULL unless
  `price_display_eligibility = 'allowed'`
- `public_content` — published content items + their live version
- `public_comparisons` — published comparisons

SPEC-04 views (`0018_public_catalogue.sql`):

- `public_product_catalog` — rich card/detail projection: brand, primary
  category, editorial score (only when `evidence_sufficient`), approved
  primary image, stored `search_vector`
- `public_product_variants`, `public_product_media` (approved only),
  `public_product_attributes` (verified values only),
  `public_product_needs`, `public_brands`,
  `public_product_content`, `public_content_categories`

SPEC-04 functions/indexes (`0018`):

- `products.search_vector` tsvector + GIN; pg_trgm GIN indexes on
  products/brands/categories/customer_needs names
- `mpw_similarity`, `mpw_trgm_match` helpers; `search_discovery(text,int)`
  SECURITY INVOKER RPC (kind/title/description/href/rank_score)

SPEC-04 storage (`0019_media_staging.sql`): private
`product-media-staging` / `editorial-media-staging` buckets — unapproved
uploads are unreachable by URL; public buckets are publication targets only.

SPEC-05 (`0020_product_assessments_media.sql`):

- `product_assessment_profiles` — structured assessment fields bound to a
  `content_versions` row; frozen by trigger once the version is
  approved/published/archived. Staff-only (no anon access).
- `media_generation_assets` — controlled image pipeline records
  (category, source, prompt provenance, staging/public locations, hash,
  dimensions, cost, review + publication audit columns). Status columns
  are writable only via lifecycle functions.
- `media_asset_status` / `media_asset_category` / `media_asset_source`
  enums; `ai_operation` gains `'image_generation'`.
- Lifecycle functions (SECURITY DEFINER, permission-checked,
  audit-logged): `media_asset_begin_generation`,
  `media_asset_mark_staged`, `media_asset_submit_for_review`,
  `media_asset_mark_failed`, `review_media_asset`,
  `publish_media_asset`.
- Atomic budget functions: `media_generation_budget_allows`,
  `media_generation_budget_reserve`,
  `media_generation_budget_reconcile` — advisory-locked reservation
  against `ai_budget_limits` scope `operation:image_generation`
  (seeded $0/month → fails closed).
- Permission `media.generate` granted to super_admin/admin roles.

SPEC-05A hardening (`0021_media_hardening.sql`):

- `ai_usage_events` gains `media_asset_id`, `requested_by`,
  `reconciled_at`, `reconciled_by`, `error_class` — every reservation is
  bound to an immutable asset + authenticated requester.
- `media_generation_budget_reserve(cost, currency, asset)` requires a
  `requested`/`ai_generated` asset; nonnegative cost; ISO currency
  matching all active limits.
- `media_generation_budget_reconcile` permits only `pending →
  succeeded|failed|blocked_budget`; terminal rows immutable except an
  identical idempotent repeat; requester/`ai.manage`/service only.
- `media_generation_reconcile_abandoned(interval)` — elevated-only
  recovery of stale pending reservations (settles `failed`, cost 0).
- `media_generation_assets` gains `orphan_public_bucket`,
  `orphan_public_path`, `orphan_recorded_at` + unique partial index on
  `(public_bucket, public_path)`; `publish_media_asset` requires
  provenance/reviewer/hash and `<category>/<asset_id>/<file>` paths.
- Orphan helpers: `media_asset_record_orphan` (refuses published),
  `media_asset_orphans` (cleanup queue), `media_asset_clear_orphan`
  (returns location; non-published only).

SPEC-05B (`0022_media_accounting_integrity.sql`):

- `ai_models.image_cost_minor` — per-image price used to derive
  reservation estimates inside `media_generation_budget_reserve`
  (signature now `(asset, provider_key, model_key)`); NULL ⇒ fail closed.
  Usage events record `provider_id`/`model_id`.
- Reconcile restricted to service role / `ai.manage`; budget spend
  includes `failed` rows with `actual_cost_minor > 0`.
- `media_generation_reconcile_abandoned` is billing-aware:
  `requested`-state assets settle unbilled (cost 0,
  `abandoned_unbilled`); later states settle `failed` retaining the
  estimate (`abandoned_billing_unknown`); interval validated ≤7 days.
- `media_asset_record_orphan` validates bucket + asset-namespaced path;
  `media_asset_clear_orphan` rechecks active publication references.
- Authenticated write/update/delete policies removed from public
  `product-media`/`editorial-media` buckets — publication copies are
  service-role writes only.
- Public views (security_barrier, granted to anon+authenticated):
  `public_product_assessments`, `public_product_assessment_citations`,
  `public_product_score_breakdown` — full publication gate chain
  re-checked in SQL (see `docs/ASSESSMENT_PUBLICATION.md`).
- Latent fixes: `publish_content_item`/`unpublish_content_item` now move
  `content_versions.status` correctly (published versions could never
  re-publish before); `ai_budget_limits.updated_at` column added (the
  `set_updated_at` trigger previously broke every UPDATE).

SPEC-06 (`0023_admin_workspace.sql`):

- `my_permissions()` — SECURITY DEFINER `setof text` returning the caller's
  active permission keys (joins `user_roles`→`roles`→`role_permissions`→
  `permissions`, active only). One RPC powers permission-aware admin nav;
  execute granted to `authenticated`/`service_role`, revoked from
  `public`/`anon`.
- `admin_grant_role`/`admin_revoke_role` hardened: `super_admin` target
  requires the caller to hold `super_admin`; the last active `super_admin`
  cannot be revoked by any caller including service role. Existing
  `admin.roles.manage` gate, self-action protection and audit writes kept.
- Admin-query indexes: product sort/status, audit range/filter, open safety
  flags, research/editorial/media job queues, offers, taxonomy link tables.

See `docs/RLS_POLICY_MATRIX.md`, `docs/PUBLIC_DATA_ACCESS.md`,
`docs/DATABASE_ERD.md` and `docs/PRODUCT_CATALOGUE.md`.
