# RLS Policy Matrix — Milo's Pet World (SPEC-03 §21)

Deny-by-default. Every application table has RLS enabled. Internal tables
have **no anonymous policies**; the public sees data only through the five
security-definer projection views (owner bypasses base RLS by design —
views expose explicit column lists and pre-filtered rows).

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
| publication_records | none | none | `content.publish` read; **writes only via `publish_content_item()`** |
| comparisons + children | none | none | `comparisons.manage` |
| ai_providers / ai_models / ai_budget_limits / ai_usage_events / ai_prompt_versions | none | none | `ai.manage` |
| background_jobs / job_attempts | none | none | `jobs.manage` |
| affiliate_click_events / conversion_events / import_batches | none | none | `analytics.read` |
| audit_events | none | none (DML revoked) | `admin.audit.read` read; append-only |
| system_settings / feature_flags | none | none | `admin.settings.manage` |

## Verified by tests (`tests/unit/database.test.ts`, real PostgreSQL)

- anon reads of internal tables → empty or permission denied
- ordinary authenticated user → no internal rows; own `user_roles` only
- self role-grant via table insert and `admin_grant_role()` → rejected
- admin cannot grant self roles via function
- draft/unpublished content invisible to anon (`public_content` = published only)
- expired offer absent from `public_product_offers`
- `audit_events` update/delete → permission denied
- `admin_bootstrap` requires service role; grants `super_admin` idempotently

## SECURITY DEFINER functions

All have `set search_path = public`, explicit permission checks and audit
writes: `has_permission`, `has_any_permission`, `has_role`,
`is_privileged_admin`, `is_service_role`, `product_publication_blockers`,
`publish_product`, `archive_product`, `offer_publication_blockers`,
`publish_content_item`, `unpublish_content_item`, `admin_grant_role`,
`admin_revoke_role`, `admin_bootstrap`, `write_audit_event`,
`ai_budget_allows`, `claim_next_job`, `handle_new_user` (trigger),
`safety_flag_blocks_product` (trigger), `content_versions_immutable`
(trigger), `scoring_rubric_weights_valid`, `comparison_product_count_valid`,
`categories_no_cycle`, `set_updated_at`.

Trigger functions are revoked from API roles; gate functions are granted to
`authenticated` + `service_role` (they re-check permissions internally);
`admin_bootstrap` and `write_audit_event` are service-role only.
