# RLS Policy Matrix — Milo's Pet World (SPEC-03 §21 + SPEC-04)

Deny-by-default. Every application table has RLS enabled. Internal tables
have **no anonymous policies**; the public sees data only through the
security-barrier projection views (SPEC-03's five + SPEC-04's eight catalogue
views — owner bypasses base RLS by design; views expose explicit column
lists and pre-filtered rows).

Permission checks inside policies call `has_permission()` /
`has_any_permission()` (SECURITY DEFINER, fixed `search_path`, execute
granted to `authenticated`/`service_role` only).

## Access legend

- **public** — `for select using (...)` policy with no role restriction
- **staff:<perm>** — authenticated role + `has_permission('<perm>')`
- **owner-scoped** — row owner only (e.g. `auth.uid() = user_id`)
- **none** — RLS enabled, zero policies → deny all
- **view** — reachable only via the named public projection view

## Matrix (abridged — full policy list: `select * from pg_policies`)

| Table | anon | authenticated (non-privileged) | staff |
|---|---|---|---|
| profiles | none | own row r/w | `admin.users.read` read |
| roles / permissions / role_permissions | none | read | `admin.roles.manage` write |
| user_roles | none | own row read | `admin.roles.manage` grant/revoke (never self via function) |
| markets | public read | public read | `taxonomy.manage` write |
| pet_types | public read (active+public) | same + `products.read_internal` | `taxonomy.manage` write |
| categories / customer_needs / category_customer_needs | public read (active) | same | `taxonomy.manage` write |
| brands / brand_markets | public read | public read | `taxonomy.manage` write |
| products | view only | view only | `products.read_internal` read; `products.write` CUD (publish/archive via functions only) |
| product_categories / customer_needs links / variants / identifiers / features / specifications / relationships / internal_notes | none | none | `products.read_internal` / `products.write` |
| attribute_definitions / category_attributes / product_attribute_values | none | none | `products.read_internal` / `attributes.manage` |
| product_media | none | none | `products.read_internal` / `media.manage` / `media.approve` |
| affiliate_networks / merchants / merchant_markets / affiliate_programs / affiliate_program_markets / affiliate_program_terms / affiliate_links | none (anon revoked) | none | `affiliates.manage` / `offers.manage` |
| product_offers / offer_price_history | none (anon revoked) | none | `affiliates.manage` / `offers.manage` |
| research_sources / source_documents / source_snapshots / research_runs / evidence_items / product_claims / claim_evidence | none (docs/evidence anon-revoked) | none | `research.manage` |
| research_tasks | none | assignee read | `research.manage` |
| product_safety_reviews / flags / recall_records | none (flags anon-revoked) | none | `safety.review` |
| scoring_rubrics / scoring_criteria | none | none | `scoring.manage` |
| editorial_assessments(+scores) | none | none | `editorial.assess` |
| commercial_assessments(+scores) | none (anon-revoked) | none | `assessments.commercial.read/.write` |
| content_items / versions / products / categories / citations / redirects | none (versions anon-revoked) | none | `editorial.write` |
| content_reviews | none (anon-revoked) | none | `editorial.review` insert+read |
| product_assessment_profiles (0020) | none (anon-revoked) | none | `editorial.write`/`editorial.assess` staff CUD; frozen once version approved+ |
| media_generation_assets (0020) | none (anon-revoked) | none | `media.manage`/`media.approve` read; insert `media.manage`/`media.generate`; status cols via functions only |
| publication_records | none | none | `content.publish` read; **writes only via `publish_content_item()`** |
| comparisons + children | none | none | `comparisons.manage` |
| ai_providers / ai_models / ai_budget_limits / ai_usage_events / ai_prompt_versions | none | none | `ai.manage` |
| background_jobs / job_attempts | none | none | `jobs.manage` |
| affiliate_click_events / conversion_events / import_batches | none | none | `analytics.read` |
| audit_events | none | none (DML revoked) | `admin.audit.read` read; append-only |
| system_settings / feature_flags | none | none | `admin.settings.manage` |

## Column-level write restrictions (migration 0017)

RLS gates rows; **column privileges** gate publication-sensitive fields.
For `products`, `content_items`, `content_versions`, `product_offers`,
`affiliate_programs`, `merchants` and `affiliate_networks`, table-level
INSERT/UPDATE was replaced by explicit column grants that **exclude**
status/lifecycle/audit columns. Those columns are writable only through
permission-checked SECURITY DEFINER functions (all audit-logged):

| Table | Restricted columns | Controlled by |
|---|---|---|
| products | `lifecycle_status`, `editorial_status`, `safety_review_status`, `last_reviewed_at` | `publish_product`, `archive_product`, `set_product_editorial_status`, `set_product_safety_status`, `set_product_lifecycle_status` |
| content_items | `workflow_status`, `published_version_id`, `first_published_at`, `last_substantive_update_at` | `set_content_workflow_status`, `publish_content_item`, `unpublish_content_item` |
| content_versions | `status`, `submitted_*`, `approved_*`, `content_item_id`, `version_number` | `submit_content_version`, `review_content_version` |
| product_offers | `offer_status` | `set_offer_status` |
| affiliate_programs | `status`, `partner_status` | `set_program_status`, `set_partner_status` |
| merchants / affiliate_networks | `status` (partner_status) | `set_partner_status` (requires `affiliates.approve` — super_admin only) |

`content_reviews.reviewer_id` and `affiliate_import_batches.imported_by`
are bound to `auth.uid()` in their INSERT policies.

**Convention for future tables:** any new publication-sensitive table must
repeat this pattern (revoke table DML → grant column lists → transition
functions). `alter default privileges` still grants full DML on *new*
tables to `authenticated`, so column restrictions are per-table opt-in.

## Storage buckets (migration 0019)

| Bucket | public | Policies |
|---|---|---|
| `product-media` / `editorial-media` | yes | publication targets — approved assets only (gate is the `public_product_media` view + approval workflow) |
| `product-media-staging` / `editorial-media-staging` | no | staff `media.manage` select/insert/update/delete only; no anon access |

## Verified by tests (`tests/unit/database.test.ts`, real PostgreSQL)

- anon reads of internal tables → empty or permission denied
- ordinary authenticated user → no internal rows; own `user_roles` only
- self role-grant via table insert and `admin_grant_role()` → rejected
- admin cannot grant self roles via function
- SPEC-06 (0023): `my_permissions()` returns caller keys only (empty for
  role-less users, denied for anon); non-super_admin cannot grant/revoke
  `super_admin`; self grant/revoke rejected; last active `super_admin`
  cannot be revoked even by service role; grants/revokes audited
- draft/unpublished content invisible to anon (`public_content` = published only)
- expired offer absent from `public_product_offers`
- `audit_events` update/delete → permission denied
- `admin_bootstrap` requires service role; grants `super_admin` idempotently
- SPEC-04 projections: draft product absent from `public_product_catalog`,
  `search_discovery`, variants and media views; safety-blocked product
  absent until reviewer clears `safety_review_status`; editorial score NULL
  unless `evidence_sufficient`; `commercial_assessments` denied to anon;
  expired offers hidden from `public_product_offers`; static test guarantees
  no public read path imports the privileged client
- `products.write` cannot UPDATE `editorial_status`/`safety_review_status`/
  `lifecycle_status` directly; gate functions reject `'published'`/`'archived'`
- `editorial.write` cannot set `content_items.workflow_status='published'`
  or `content_versions.status` directly; submit/review are function-mediated
  and `approved_by`/`reviewer_id` bind to `auth.uid()`
- `offers.manage` cannot UPDATE `product_offers.offer_status` directly
- `affiliates.manage` (admin) cannot change partner/program status;
  `affiliates.approve` (super_admin only) required via `set_partner_status`
- offer visibility matrix: offer hidden when merchant suspended, program
  unapproved/paused, expired, unverified, stale (>180d), eligibility
  withdrawn, market inactive, product archived/unpublished, critical
  safety flag open, or offer paused; prohibited price hides the row,
  conditional/unknown price exposes NULL price columns

## SECURITY DEFINER functions

All have `set search_path = public`, explicit permission checks and audit
writes: `has_permission`, `has_any_permission`, `has_role`,
`is_privileged_admin`, `is_service_role`, `product_publication_blockers`,
`publish_product`, `archive_product`, `offer_publication_blockers`,
`publish_content_item`, `unpublish_content_item`, `admin_grant_role`,
`admin_revoke_role`, `admin_bootstrap`, `write_audit_event`,
`set_product_editorial_status`, `set_product_safety_status`,
`set_product_lifecycle_status`, `set_content_workflow_status`,
`submit_content_version`, `review_content_version`, `set_offer_status`,
`set_partner_status`, `set_program_status`,
`ai_budget_allows`, `claim_next_job`, `handle_new_user` (trigger),
`safety_flag_blocks_product` (trigger), `content_versions_immutable`
(trigger), `scoring_rubric_weights_valid`, `comparison_product_count_valid`,
`categories_no_cycle`, `set_updated_at`,
`media_asset_begin_generation`, `media_asset_mark_staged`,
`media_asset_submit_for_review`, `media_asset_mark_failed`,
`review_media_asset`, `publish_media_asset`,
`media_generation_budget_allows`, `media_generation_budget_reserve`,
`media_generation_budget_reconcile` (0020),
`media_generation_reconcile_abandoned`, `media_asset_record_orphan`,
`media_asset_orphans`, `media_asset_clear_orphan` (0021),
`assessment_profile_frozen` (trigger), `my_permissions` (0023 — permission
keys only; revoked from anon).

Trigger functions are revoked from API roles; gate functions are granted to
`authenticated` + `service_role` (they re-check permissions internally);
`admin_bootstrap` and `write_audit_event` are service-role only.
