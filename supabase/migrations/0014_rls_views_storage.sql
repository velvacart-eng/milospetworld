-- 0014: RLS policies, public projections, grants, storage (SPEC-03 §18,
-- §21, §24). Deny-by-default: internal tables have NO anonymous policies;
-- the public sees data only through explicit views (security-definer,
-- owner = migration role) that filter to published/eligible rows.

-- ============================================================
-- Public-safe reference data (active rows only)
-- ============================================================
alter table public.markets enable row level security;
create policy "markets: public read" on public.markets
  for select using (true);
create policy "markets: taxonomy manage" on public.markets
  for all to authenticated
  using (public.has_permission('taxonomy.manage'))
  with check (public.has_permission('taxonomy.manage'));

alter table public.pet_types enable row level security;
create policy "pet_types: public read published" on public.pet_types
  for select using (is_public and is_active);
create policy "pet_types: staff read" on public.pet_types
  for select to authenticated using (public.has_permission('products.read_internal'));
create policy "pet_types: taxonomy manage" on public.pet_types
  for all to authenticated
  using (public.has_permission('taxonomy.manage'))
  with check (public.has_permission('taxonomy.manage'));

alter table public.categories enable row level security;
-- Public sees active categories only (draft/inactive taxonomy stays hidden).
drop policy if exists "categories: public read" on public.categories;
create policy "categories: public read active" on public.categories
  for select using (is_active);
create policy "categories: staff write" on public.categories
  for all to authenticated
  using (public.has_permission('taxonomy.manage'))
  with check (public.has_permission('taxonomy.manage'));

alter table public.customer_needs enable row level security;
create policy "customer_needs: public read active" on public.customer_needs
  for select using (is_active);
create policy "customer_needs: staff write" on public.customer_needs
  for all to authenticated
  using (public.has_permission('taxonomy.manage'))
  with check (public.has_permission('taxonomy.manage'));

alter table public.category_customer_needs enable row level security;
create policy "category_customer_needs: public read" on public.category_customer_needs
  for select using (true);
create policy "category_customer_needs: staff write" on public.category_customer_needs
  for all to authenticated
  using (public.has_permission('taxonomy.manage'))
  with check (public.has_permission('taxonomy.manage'));

alter table public.brands enable row level security;
create policy "brands: public read" on public.brands for select using (true);
create policy "brands: taxonomy manage" on public.brands
  for all to authenticated
  using (public.has_permission('taxonomy.manage'))
  with check (public.has_permission('taxonomy.manage'));

alter table public.brand_markets enable row level security;
create policy "brand_markets: public read" on public.brand_markets for select using (true);
create policy "brand_markets: taxonomy manage" on public.brand_markets
  for all to authenticated
  using (public.has_permission('taxonomy.manage'))
  with check (public.has_permission('taxonomy.manage'));

-- ============================================================
-- Product catalogue — staff-only base tables; public via views
-- ============================================================
alter table public.products enable row level security;
create policy "products: staff read" on public.products
  for select to authenticated using (public.has_permission('products.read_internal'));
create policy "products: staff insert" on public.products
  for insert to authenticated with check (public.has_permission('products.write'));
create policy "products: staff update" on public.products
  for update to authenticated
  using (public.has_permission('products.write'))
  with check (public.has_permission('products.write'));
-- Publishing/archiving goes through controlled functions, not direct update.
create policy "products: publisher delete" on public.products
  for delete to authenticated using (public.has_permission('products.archive'));

alter table public.product_categories enable row level security;
create policy "product_categories: staff read" on public.product_categories
  for select to authenticated using (public.has_permission('products.read_internal'));
create policy "product_categories: staff write" on public.product_categories
  for all to authenticated
  using (public.has_permission('products.write'))
  with check (public.has_permission('products.write'));

alter table public.product_customer_needs enable row level security;
create policy "product_customer_needs: staff read" on public.product_customer_needs
  for select to authenticated using (public.has_permission('products.read_internal'));
create policy "product_customer_needs: staff write" on public.product_customer_needs
  for all to authenticated
  using (public.has_permission('products.write'))
  with check (public.has_permission('products.write'));

alter table public.product_variants enable row level security;
create policy "product_variants: staff read" on public.product_variants
  for select to authenticated using (public.has_permission('products.read_internal'));
create policy "product_variants: staff write" on public.product_variants
  for all to authenticated
  using (public.has_permission('products.write'))
  with check (public.has_permission('products.write'));

alter table public.product_identifiers enable row level security;
create policy "product_identifiers: staff read" on public.product_identifiers
  for select to authenticated using (public.has_permission('products.read_internal'));
create policy "product_identifiers: staff write" on public.product_identifiers
  for all to authenticated
  using (public.has_permission('products.write'))
  with check (public.has_permission('products.write'));

alter table public.product_features enable row level security;
create policy "product_features: staff read" on public.product_features
  for select to authenticated using (public.has_permission('products.read_internal'));
create policy "product_features: staff write" on public.product_features
  for all to authenticated
  using (public.has_permission('products.write'))
  with check (public.has_permission('products.write'));

alter table public.product_specifications enable row level security;
create policy "product_specifications: staff read" on public.product_specifications
  for select to authenticated using (public.has_permission('products.read_internal'));
create policy "product_specifications: staff write" on public.product_specifications
  for all to authenticated
  using (public.has_permission('products.write'))
  with check (public.has_permission('products.write'));

alter table public.product_relationships enable row level security;
create policy "product_relationships: staff read" on public.product_relationships
  for select to authenticated using (public.has_permission('products.read_internal'));
create policy "product_relationships: staff write" on public.product_relationships
  for all to authenticated
  using (public.has_permission('products.write'))
  with check (public.has_permission('products.write'));

alter table public.product_internal_notes enable row level security;
create policy "product_internal_notes: staff read" on public.product_internal_notes
  for select to authenticated using (public.has_permission('products.read_internal'));
create policy "product_internal_notes: staff write" on public.product_internal_notes
  for all to authenticated
  using (public.has_permission('products.write'))
  with check (public.has_permission('products.write'));

-- Attributes
alter table public.attribute_definitions enable row level security;
create policy "attribute_definitions: staff read" on public.attribute_definitions
  for select to authenticated using (public.has_permission('products.read_internal'));
create policy "attribute_definitions: staff write" on public.attribute_definitions
  for all to authenticated
  using (public.has_permission('attributes.manage'))
  with check (public.has_permission('attributes.manage'));

alter table public.category_attributes enable row level security;
create policy "category_attributes: staff read" on public.category_attributes
  for select to authenticated using (public.has_permission('products.read_internal'));
create policy "category_attributes: staff write" on public.category_attributes
  for all to authenticated
  using (public.has_permission('attributes.manage'))
  with check (public.has_permission('attributes.manage'));

alter table public.product_attribute_values enable row level security;
create policy "product_attribute_values: staff read" on public.product_attribute_values
  for select to authenticated using (public.has_permission('products.read_internal'));
create policy "product_attribute_values: staff write" on public.product_attribute_values
  for all to authenticated
  using (public.has_permission('attributes.manage'))
  with check (public.has_permission('attributes.manage'));

-- Media metadata (files gated by storage policies below)
alter table public.product_media enable row level security;
create policy "product_media: staff read" on public.product_media
  for select to authenticated using (public.has_permission('products.read_internal'));
create policy "product_media: staff write" on public.product_media
  for all to authenticated
  using (public.has_permission('media.manage'))
  with check (public.has_permission('media.manage'));
create policy "product_media: approver update" on public.product_media
  for update to authenticated
  using (public.has_permission('media.approve'))
  with check (public.has_permission('media.approve'));

-- ============================================================
-- Merchants & affiliate — internal only
-- ============================================================
alter table public.affiliate_networks enable row level security;
create policy "affiliate_networks: staff read" on public.affiliate_networks
  for select to authenticated using (public.has_permission('affiliates.manage'));
create policy "affiliate_networks: staff write" on public.affiliate_networks
  for all to authenticated
  using (public.has_permission('affiliates.manage'))
  with check (public.has_permission('affiliates.manage'));

alter table public.merchants enable row level security;
create policy "merchants: staff read" on public.merchants
  for select to authenticated using (public.has_permission('affiliates.manage'));
create policy "merchants: staff write" on public.merchants
  for all to authenticated
  using (public.has_permission('affiliates.manage'))
  with check (public.has_permission('affiliates.manage'));

alter table public.merchant_markets enable row level security;
create policy "merchant_markets: staff read" on public.merchant_markets
  for select to authenticated using (public.has_permission('affiliates.manage'));
create policy "merchant_markets: staff write" on public.merchant_markets
  for all to authenticated
  using (public.has_permission('affiliates.manage'))
  with check (public.has_permission('affiliates.manage'));

alter table public.affiliate_programs enable row level security;
create policy "affiliate_programs: staff read" on public.affiliate_programs
  for select to authenticated using (public.has_permission('affiliates.manage'));
create policy "affiliate_programs: staff write" on public.affiliate_programs
  for all to authenticated
  using (public.has_permission('affiliates.manage'))
  with check (public.has_permission('affiliates.manage'));

alter table public.affiliate_program_markets enable row level security;
create policy "affiliate_program_markets: staff read" on public.affiliate_program_markets
  for select to authenticated using (public.has_permission('affiliates.manage'));
create policy "affiliate_program_markets: staff write" on public.affiliate_program_markets
  for all to authenticated
  using (public.has_permission('affiliates.manage'))
  with check (public.has_permission('affiliates.manage'));

alter table public.affiliate_program_terms enable row level security;
create policy "affiliate_program_terms: staff read" on public.affiliate_program_terms
  for select to authenticated using (public.has_permission('affiliates.manage'));
create policy "affiliate_program_terms: staff write" on public.affiliate_program_terms
  for all to authenticated
  using (public.has_permission('affiliates.manage'))
  with check (public.has_permission('affiliates.manage'));

alter table public.product_offers enable row level security;
create policy "product_offers: staff read" on public.product_offers
  for select to authenticated using (public.has_permission('affiliates.manage'));
create policy "product_offers: staff write" on public.product_offers
  for all to authenticated
  using (public.has_permission('offers.manage'))
  with check (public.has_permission('offers.manage'));

alter table public.offer_price_history enable row level security;
create policy "offer_price_history: staff read" on public.offer_price_history
  for select to authenticated using (public.has_permission('affiliates.manage'));
create policy "offer_price_history: staff write" on public.offer_price_history
  for all to authenticated
  using (public.has_permission('offers.manage'))
  with check (public.has_permission('offers.manage'));

alter table public.affiliate_links enable row level security;
create policy "affiliate_links: staff read" on public.affiliate_links
  for select to authenticated using (public.has_permission('affiliates.manage'));
create policy "affiliate_links: staff write" on public.affiliate_links
  for all to authenticated
  using (public.has_permission('offers.manage'))
  with check (public.has_permission('offers.manage'));

-- ============================================================
-- Research & evidence — internal; researchers scoped later
-- ============================================================
alter table public.research_sources enable row level security;
create policy "research_sources: staff read" on public.research_sources
  for select to authenticated using (public.has_permission('research.manage'));
create policy "research_sources: staff write" on public.research_sources
  for all to authenticated
  using (public.has_permission('research.manage'))
  with check (public.has_permission('research.manage'));

alter table public.source_documents enable row level security;
create policy "source_documents: staff read" on public.source_documents
  for select to authenticated using (public.has_permission('research.manage'));
create policy "source_documents: staff write" on public.source_documents
  for all to authenticated
  using (public.has_permission('research.manage'))
  with check (public.has_permission('research.manage'));

alter table public.source_snapshots enable row level security;
create policy "source_snapshots: staff read" on public.source_snapshots
  for select to authenticated using (public.has_permission('research.manage'));
create policy "source_snapshots: staff insert" on public.source_snapshots
  for insert to authenticated with check (public.has_permission('research.manage'));

alter table public.research_runs enable row level security;
create policy "research_runs: staff read" on public.research_runs
  for select to authenticated using (public.has_permission('research.manage'));
create policy "research_runs: staff write" on public.research_runs
  for all to authenticated
  using (public.has_permission('research.manage'))
  with check (public.has_permission('research.manage'));

alter table public.research_tasks enable row level security;
create policy "research_tasks: assignee read" on public.research_tasks
  for select to authenticated
  using (assigned_to = auth.uid() or public.has_permission('research.manage'));
create policy "research_tasks: staff write" on public.research_tasks
  for all to authenticated
  using (public.has_permission('research.manage'))
  with check (public.has_permission('research.manage'));

alter table public.evidence_items enable row level security;
create policy "evidence_items: staff read" on public.evidence_items
  for select to authenticated using (public.has_permission('research.manage'));
create policy "evidence_items: staff write" on public.evidence_items
  for all to authenticated
  using (public.has_permission('research.manage'))
  with check (public.has_permission('research.manage'));

alter table public.product_claims enable row level security;
create policy "product_claims: staff read" on public.product_claims
  for select to authenticated using (public.has_permission('research.manage'));
create policy "product_claims: staff write" on public.product_claims
  for all to authenticated
  using (public.has_permission('research.manage'))
  with check (public.has_permission('research.manage'));

alter table public.claim_evidence enable row level security;
create policy "claim_evidence: staff read" on public.claim_evidence
  for select to authenticated using (public.has_permission('research.manage'));
create policy "claim_evidence: staff write" on public.claim_evidence
  for all to authenticated
  using (public.has_permission('research.manage'))
  with check (public.has_permission('research.manage'));

-- ============================================================
-- Safety & scoring — internal
-- ============================================================
alter table public.product_safety_reviews enable row level security;
create policy "product_safety_reviews: staff read" on public.product_safety_reviews
  for select to authenticated using (public.has_permission('safety.review'));
create policy "product_safety_reviews: staff write" on public.product_safety_reviews
  for all to authenticated
  using (public.has_permission('safety.review'))
  with check (public.has_permission('safety.review'));

alter table public.product_safety_flags enable row level security;
create policy "product_safety_flags: staff read" on public.product_safety_flags
  for select to authenticated using (public.has_permission('safety.review'));
create policy "product_safety_flags: staff write" on public.product_safety_flags
  for all to authenticated
  using (public.has_permission('safety.review'))
  with check (public.has_permission('safety.review'));

alter table public.product_recall_records enable row level security;
create policy "product_recall_records: staff read" on public.product_recall_records
  for select to authenticated using (public.has_permission('safety.review'));
create policy "product_recall_records: staff write" on public.product_recall_records
  for all to authenticated
  using (public.has_permission('safety.review'))
  with check (public.has_permission('safety.review'));

alter table public.scoring_rubrics enable row level security;
create policy "scoring_rubrics: staff read" on public.scoring_rubrics
  for select to authenticated using (public.has_permission('scoring.manage'));
create policy "scoring_rubrics: staff write" on public.scoring_rubrics
  for all to authenticated
  using (public.has_permission('scoring.manage'))
  with check (public.has_permission('scoring.manage'));

alter table public.scoring_criteria enable row level security;
create policy "scoring_criteria: staff read" on public.scoring_criteria
  for select to authenticated using (public.has_permission('scoring.manage'));
create policy "scoring_criteria: staff write" on public.scoring_criteria
  for all to authenticated
  using (public.has_permission('scoring.manage'))
  with check (public.has_permission('scoring.manage'));

alter table public.editorial_assessments enable row level security;
create policy "editorial_assessments: staff read" on public.editorial_assessments
  for select to authenticated using (public.has_permission('editorial.assess'));
create policy "editorial_assessments: staff write" on public.editorial_assessments
  for all to authenticated
  using (public.has_permission('editorial.assess'))
  with check (public.has_permission('editorial.assess'));

alter table public.editorial_assessment_scores enable row level security;
create policy "editorial_assessment_scores: staff read" on public.editorial_assessment_scores
  for select to authenticated using (public.has_permission('editorial.assess'));
create policy "editorial_assessment_scores: staff write" on public.editorial_assessment_scores
  for all to authenticated
  using (public.has_permission('editorial.assess'))
  with check (public.has_permission('editorial.assess'));

alter table public.commercial_assessments enable row level security;
create policy "commercial_assessments: staff read" on public.commercial_assessments
  for select to authenticated using (public.has_permission('assessments.commercial.read'));
create policy "commercial_assessments: staff write" on public.commercial_assessments
  for all to authenticated
  using (public.has_permission('assessments.commercial.write'))
  with check (public.has_permission('assessments.commercial.write'));

alter table public.commercial_assessment_scores enable row level security;
create policy "commercial_assessment_scores: staff read" on public.commercial_assessment_scores
  for select to authenticated using (public.has_permission('assessments.commercial.read'));
create policy "commercial_assessment_scores: staff write" on public.commercial_assessment_scores
  for all to authenticated
  using (public.has_permission('assessments.commercial.write'))
  with check (public.has_permission('assessments.commercial.write'));

-- ============================================================
-- Editorial content — internal drafts; published via views/gates
-- ============================================================
alter table public.content_items enable row level security;
create policy "content_items: staff read" on public.content_items
  for select to authenticated using (public.has_permission('editorial.write'));
create policy "content_items: staff write" on public.content_items
  for all to authenticated
  using (public.has_permission('editorial.write'))
  with check (public.has_permission('editorial.write'));

alter table public.content_versions enable row level security;
create policy "content_versions: staff read" on public.content_versions
  for select to authenticated using (public.has_permission('editorial.write'));
create policy "content_versions: staff write" on public.content_versions
  for all to authenticated
  using (public.has_permission('editorial.write'))
  with check (public.has_permission('editorial.write'));

alter table public.content_products enable row level security;
create policy "content_products: staff read" on public.content_products
  for select to authenticated using (public.has_permission('editorial.write'));
create policy "content_products: staff write" on public.content_products
  for all to authenticated
  using (public.has_permission('editorial.write'))
  with check (public.has_permission('editorial.write'));

alter table public.content_categories enable row level security;
create policy "content_categories: staff read" on public.content_categories
  for select to authenticated using (public.has_permission('editorial.write'));
create policy "content_categories: staff write" on public.content_categories
  for all to authenticated
  using (public.has_permission('editorial.write'))
  with check (public.has_permission('editorial.write'));

alter table public.content_citations enable row level security;
create policy "content_citations: staff read" on public.content_citations
  for select to authenticated using (public.has_permission('editorial.write'));
create policy "content_citations: staff write" on public.content_citations
  for all to authenticated
  using (public.has_permission('editorial.write'))
  with check (public.has_permission('editorial.write'));

alter table public.content_reviews enable row level security;
create policy "content_reviews: reviewer read" on public.content_reviews
  for select to authenticated using (public.has_permission('editorial.review'));
create policy "content_reviews: reviewer insert" on public.content_reviews
  for insert to authenticated with check (public.has_permission('editorial.review'));

alter table public.publication_records enable row level security;
create policy "publication_records: staff read" on public.publication_records
  for select to authenticated using (public.has_permission('content.publish'));
-- No direct insert/update/delete: publication_records are written only by
-- the controlled publish_content_item() function (SECURITY DEFINER).

alter table public.content_redirects enable row level security;
create policy "content_redirects: staff read" on public.content_redirects
  for select to authenticated using (public.has_permission('editorial.write'));
create policy "content_redirects: staff write" on public.content_redirects
  for all to authenticated
  using (public.has_permission('editorial.write'))
  with check (public.has_permission('editorial.write'));

-- ============================================================
-- Comparisons — internal until published (public via view)
-- ============================================================
alter table public.comparisons enable row level security;
create policy "comparisons: staff read" on public.comparisons
  for select to authenticated using (public.has_permission('comparisons.manage'));
create policy "comparisons: staff write" on public.comparisons
  for all to authenticated
  using (public.has_permission('comparisons.manage'))
  with check (public.has_permission('comparisons.manage'));

alter table public.comparison_products enable row level security;
create policy "comparison_products: staff read" on public.comparison_products
  for select to authenticated using (public.has_permission('comparisons.manage'));
create policy "comparison_products: staff write" on public.comparison_products
  for all to authenticated
  using (public.has_permission('comparisons.manage'))
  with check (public.has_permission('comparisons.manage'));

alter table public.comparison_criteria enable row level security;
create policy "comparison_criteria: staff read" on public.comparison_criteria
  for select to authenticated using (public.has_permission('comparisons.manage'));
create policy "comparison_criteria: staff write" on public.comparison_criteria
  for all to authenticated
  using (public.has_permission('comparisons.manage'))
  with check (public.has_permission('comparisons.manage'));

alter table public.comparison_results enable row level security;
create policy "comparison_results: staff read" on public.comparison_results
  for select to authenticated using (public.has_permission('comparisons.manage'));
create policy "comparison_results: staff write" on public.comparison_results
  for all to authenticated
  using (public.has_permission('comparisons.manage'))
  with check (public.has_permission('comparisons.manage'));

-- ============================================================
-- AI & jobs — privileged only
-- ============================================================
alter table public.ai_providers enable row level security;
create policy "ai_providers: staff read" on public.ai_providers
  for select to authenticated using (public.has_permission('ai.manage'));
create policy "ai_providers: staff write" on public.ai_providers
  for all to authenticated
  using (public.has_permission('ai.manage'))
  with check (public.has_permission('ai.manage'));

alter table public.ai_models enable row level security;
create policy "ai_models: staff read" on public.ai_models
  for select to authenticated using (public.has_permission('ai.manage'));
create policy "ai_models: staff write" on public.ai_models
  for all to authenticated
  using (public.has_permission('ai.manage'))
  with check (public.has_permission('ai.manage'));

alter table public.ai_budget_limits enable row level security;
create policy "ai_budget_limits: staff read" on public.ai_budget_limits
  for select to authenticated using (public.has_permission('ai.manage'));
create policy "ai_budget_limits: staff write" on public.ai_budget_limits
  for all to authenticated
  using (public.has_permission('ai.manage'))
  with check (public.has_permission('ai.manage'));

alter table public.ai_usage_events enable row level security;
create policy "ai_usage_events: staff read" on public.ai_usage_events
  for select to authenticated using (public.has_permission('ai.manage'));
create policy "ai_usage_events: staff insert" on public.ai_usage_events
  for insert to authenticated with check (public.has_permission('ai.manage'));

alter table public.ai_prompt_versions enable row level security;
create policy "ai_prompt_versions: staff read" on public.ai_prompt_versions
  for select to authenticated using (public.has_permission('ai.manage'));
create policy "ai_prompt_versions: staff write" on public.ai_prompt_versions
  for all to authenticated
  using (public.has_permission('ai.manage'))
  with check (public.has_permission('ai.manage'));

alter table public.background_jobs enable row level security;
create policy "background_jobs: staff read" on public.background_jobs
  for select to authenticated using (public.has_permission('jobs.manage'));
create policy "background_jobs: staff write" on public.background_jobs
  for all to authenticated
  using (public.has_permission('jobs.manage'))
  with check (public.has_permission('jobs.manage'));

alter table public.job_attempts enable row level security;
create policy "job_attempts: staff read" on public.job_attempts
  for select to authenticated using (public.has_permission('jobs.manage'));
create policy "job_attempts: staff insert" on public.job_attempts
  for insert to authenticated with check (public.has_permission('jobs.manage'));

-- ============================================================
-- Analytics & audit — restricted
-- ============================================================
alter table public.affiliate_click_events enable row level security;
create policy "affiliate_click_events: analytics read" on public.affiliate_click_events
  for select to authenticated using (public.has_permission('analytics.read'));
-- Inserts happen via server route with service role; no client insert.

alter table public.affiliate_conversion_events enable row level security;
create policy "affiliate_conversion_events: analytics read" on public.affiliate_conversion_events
  for select to authenticated using (public.has_permission('analytics.read'));

alter table public.affiliate_import_batches enable row level security;
create policy "affiliate_import_batches: analytics read" on public.affiliate_import_batches
  for select to authenticated using (public.has_permission('analytics.read'));
create policy "affiliate_import_batches: staff insert" on public.affiliate_import_batches
  for insert to authenticated with check (public.has_permission('analytics.read'));

alter table public.audit_events enable row level security;
create policy "audit_events: admin read" on public.audit_events
  for select to authenticated using (public.has_permission('admin.audit.read'));
-- Append-only: no insert/update/delete policies for API roles. Writes go
-- through write_audit_event() (service role) or SECURITY DEFINER functions.

alter table public.system_settings enable row level security;
create policy "system_settings: admin read" on public.system_settings
  for select to authenticated using (public.has_permission('admin.settings.manage'));
create policy "system_settings: admin write" on public.system_settings
  for all to authenticated
  using (public.has_permission('admin.settings.manage'))
  with check (public.has_permission('admin.settings.manage'));

alter table public.feature_flags enable row level security;
create policy "feature_flags: admin read" on public.feature_flags
  for select to authenticated using (public.has_permission('admin.settings.manage'));
create policy "feature_flags: admin write" on public.feature_flags
  for all to authenticated
  using (public.has_permission('admin.settings.manage'))
  with check (public.has_permission('admin.settings.manage'));

-- ============================================================
-- Public projection views (security-definer; owner bypasses base RLS)
-- Explicit column lists — internal fields are never exposed.
-- ============================================================

-- Published products only, with safety blockers applied.
create or replace view public.public_products
with (security_barrier = true) as
select
  p.id, p.slug, p.name, p.pet_type_id, p.brand_id, p.product_type,
  p.short_description, p.summary, p.description,
  (select pc.category_id from public.product_categories pc
    where pc.product_id = p.id and pc.is_primary limit 1) as primary_category_id,
  p.last_reviewed_at,
  b.name as brand_name, b.slug as brand_slug,
  p.created_at, p.updated_at
from public.products p
left join public.brands b on b.id = p.brand_id
where p.editorial_status = 'published'
  and p.lifecycle_status = 'active'
  and p.safety_review_status = 'cleared'
  and not exists (
    select 1 from public.product_safety_flags f
    where f.product_id = p.id
      and f.severity = 'critical'
      and f.resolution_status = 'open'
      and f.verification_status in ('unverified', 'under_review', 'confirmed')
  );

comment on view public.public_products is
  'Public-safe product projection: published + active + safety-cleared only. Never expose internal_notes, identifiers internals, or draft data.';

-- Product categories for published products (public-safe columns).
create or replace view public.public_product_categories as
select pc.product_id, pc.category_id, pc.is_primary, c.slug as category_slug, c.name as category_name
from public.product_categories pc
join public.products p on p.id = pc.product_id
join public.categories c on c.id = pc.category_id
where p.editorial_status = 'published'
  and p.lifecycle_status = 'active'
  and p.safety_review_status = 'cleared';

-- Eligible public offers: active, unexpired, verified, approved partner
-- chain, active market, price display allowed. Price is nulled when the
-- program prohibits display.
create or replace view public.public_product_offers as
select
  o.id, o.product_id, o.variant_id, o.merchant_id, o.market_id,
  o.availability, o.affiliate_url, o.last_verified_at, o.expires_at,
  case when o.price_display_eligibility = 'allowed'
       then o.price_amount_minor end as price_amount_minor,
  case when o.price_display_eligibility = 'allowed'
       then o.price_currency end as price_currency,
  m.name as merchant_name,
  mk.code as market_code, mk.currency as market_currency
from public.product_offers o
join public.products p on p.id = o.product_id
join public.merchants m on m.id = o.merchant_id
join public.markets mk on mk.id = o.market_id
left join public.affiliate_programs pr on pr.id = o.program_id
where o.offer_status = 'active'
  and (o.expires_at is null or o.expires_at > now())
  and o.last_verified_at is not null
  and o.is_affiliate_eligible
  and o.availability <> 'discontinued'
  and o.price_display_eligibility <> 'prohibited'
  and m.status = 'approved'
  and mk.is_active
  and (o.program_id is null or (pr.status = 'active' and pr.partner_status = 'approved'))
  and p.editorial_status = 'published'
  and p.lifecycle_status = 'active'
  and p.safety_review_status = 'cleared'
  and not exists (
    select 1 from public.product_safety_flags f
    where f.product_id = p.id
      and f.severity = 'critical'
      and f.resolution_status = 'open'
      and f.verification_status in ('unverified', 'under_review', 'confirmed')
  );

comment on view public.public_product_offers is
  'Public-safe offer projection: only verified, active, approved, unexpired offers on published safe products. Price columns are NULL unless display is allowed.';

-- Published editorial content (latest approved version only).
create or replace view public.public_content as
select
  ci.id, ci.kind, ci.slug, ci.title, ci.excerpt,
  cv.id as version_id, cv.body_markdown, cv.version_number,
  ci.first_published_at, ci.last_substantive_update_at,
  ci.published_version_id
from public.content_items ci
join public.content_versions cv on cv.id = ci.published_version_id
where ci.workflow_status = 'published'
  and cv.status = 'published';

-- Published comparisons.
create or replace view public.public_comparisons as
select c.id, c.slug, c.title, c.summary, c.published_at, c.primary_category_id
from public.comparisons c
where c.status = 'published';

-- Grants: public read on projections only.
grant select on public.public_products to anon, authenticated;
grant select on public.public_product_categories to anon, authenticated;
grant select on public.public_product_offers to anon, authenticated;
grant select on public.public_content to anon, authenticated;
grant select on public.public_comparisons to anon, authenticated;

-- Table privileges: mirror Supabase's managed defaults so RLS (not
-- missing GRANTs) is the access gate. RLS still denies every row the
-- policies don't allow; the revokes below re-tighten the most sensitive
-- tables for anon afterwards.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to anon;

-- Future tables created by the migration role inherit the same grants.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant select on tables to anon;
alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to authenticated, anon, service_role;

-- Belt & braces: anonymous/authenticated roles get NO direct table DML on
-- internal tables beyond what RLS policies allow (RLS already denies;
-- these revokes protect against future accidental permissive policies on
-- the most sensitive tables).
revoke insert, update, delete on public.audit_events from anon, authenticated;
revoke insert, update, delete on public.publication_records from anon, authenticated;
revoke insert, update, delete on public.system_settings from anon;
revoke insert, update, delete on public.feature_flags from anon;
revoke all on public.product_internal_notes from anon;
revoke all on public.commercial_assessments from anon;
revoke all on public.commercial_assessment_scores from anon;
revoke all on public.evidence_items from anon;
revoke all on public.source_documents from anon;
revoke all on public.source_snapshots from anon;
revoke all on public.product_safety_flags from anon;
revoke all on public.product_offers from anon;
revoke all on public.affiliate_programs from anon;
revoke all on public.merchants from anon;
revoke all on public.affiliate_networks from anon;
revoke all on public.content_versions from anon;
revoke all on public.content_reviews from anon;

-- ============================================================
-- Storage buckets + policies (Supabase Storage only)
-- Guarded: skipped automatically where the storage schema is absent
-- (e.g. local PGlite test harness).
-- ============================================================
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values
      ('brand-assets', 'brand-assets', true, 5242880,
       array['image/webp','image/png','image/jpeg','image/svg+xml','image/x-icon']),
      ('product-media', 'product-media', true, 10485760,
       array['image/webp','image/png','image/jpeg','image/avif']),
      ('editorial-media', 'editorial-media', true, 10485760,
       array['image/webp','image/png','image/jpeg','image/avif']),
      ('research-private', 'research-private', false, 26214400,
       array['application/pdf','image/png','image/jpeg','text/plain'])
    on conflict (id) do nothing;

    -- Public buckets: anyone may read; only staff may write.
    execute $pol$
      create policy "brand-assets: public read" on storage.objects
        for select using (bucket_id = 'brand-assets');
      create policy "brand-assets: staff write" on storage.objects
        for insert to authenticated
        with check (bucket_id = 'brand-assets' and public.has_permission('media.manage'));
      create policy "brand-assets: staff update" on storage.objects
        for update to authenticated
        using (bucket_id = 'brand-assets' and public.has_permission('media.manage'));
      create policy "brand-assets: staff delete" on storage.objects
        for delete to authenticated
        using (bucket_id = 'brand-assets' and public.has_permission('media.manage'));

      create policy "product-media: public read" on storage.objects
        for select using (bucket_id = 'product-media');
      create policy "product-media: staff write" on storage.objects
        for insert to authenticated
        with check (bucket_id = 'product-media' and public.has_permission('media.manage'));
      create policy "product-media: staff update" on storage.objects
        for update to authenticated
        using (bucket_id = 'product-media' and public.has_permission('media.manage'));
      create policy "product-media: staff delete" on storage.objects
        for delete to authenticated
        using (bucket_id = 'product-media' and public.has_permission('media.manage'));

      create policy "editorial-media: public read" on storage.objects
        for select using (bucket_id = 'editorial-media');
      create policy "editorial-media: staff write" on storage.objects
        for insert to authenticated
        with check (bucket_id = 'editorial-media' and public.has_permission('media.manage'));
      create policy "editorial-media: staff update" on storage.objects
        for update to authenticated
        using (bucket_id = 'editorial-media' and public.has_permission('media.manage'));
      create policy "editorial-media: staff delete" on storage.objects
        for delete to authenticated
        using (bucket_id = 'editorial-media' and public.has_permission('media.manage'));

      -- Private research bucket: NO public access. Researchers+ only.
      create policy "research-private: staff read" on storage.objects
        for select to authenticated
        using (bucket_id = 'research-private' and public.has_permission('research.manage'));
      create policy "research-private: staff write" on storage.objects
        for insert to authenticated
        with check (bucket_id = 'research-private' and public.has_permission('research.manage'));
      create policy "research-private: staff update" on storage.objects
        for update to authenticated
        using (bucket_id = 'research-private' and public.has_permission('research.manage'));
      create policy "research-private: staff delete" on storage.objects
        for delete to authenticated
        using (bucket_id = 'research-private' and public.has_permission('research.manage'));
    $pol$;
  end if;
end $$;
