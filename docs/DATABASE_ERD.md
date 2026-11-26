# Database ERD — implemented relationships (SPEC-03)

Core entity-relationship diagram. Attribute-level detail lives in
`docs/DATABASE_SCHEMA.md`; this shows the real FK topology.

```mermaid
erDiagram
    profiles ||--o{ user_roles : has
    roles ||--o{ user_roles : grants
    roles ||--o{ role_permissions : has
    permissions ||--o{ role_permissions : defines

    markets ||--o{ product_offers : prices_in
    markets ||--o{ merchant_markets : covers
    markets ||--o{ affiliate_program_markets : covers
    pet_types ||--o{ categories : contains
    pet_types ||--o{ customer_needs : has
    categories ||--o{ categories : "parent of (acyclic)"
    categories ||--o{ category_customer_needs : links
    customer_needs ||--o{ category_customer_needs : linked_by
    brands ||--o{ brand_markets : sells_in

    products ||--o{ product_categories : categorized
    categories ||--o{ product_categories : contains
    products ||--o{ product_customer_needs : serves
    customer_needs ||--o{ product_customer_needs : addressed_by
    products ||--o{ product_variants : has
    products ||--o{ product_identifiers : identified_by
    products ||--o{ product_media : illustrated_by
    products ||--o{ product_features : features
    products ||--o{ product_specifications : specifies
    products ||--o{ product_relationships : relates
    products ||--o{ product_internal_notes : "internal notes"
    brands ||--o{ products : makes
    pet_types ||--o{ products : types

    attribute_definitions ||--o{ category_attributes : scoped_to
    categories ||--o{ category_attributes : has
    attribute_definitions ||--o{ product_attribute_values : valued_by
    products ||--o{ product_attribute_values : has_values

    affiliate_networks ||--o{ affiliate_programs : hosts
    merchants ||--o{ affiliate_programs : runs
    affiliate_programs ||--o{ affiliate_program_markets : covers
    affiliate_programs ||--o{ affiliate_program_terms : versions
    affiliate_programs ||--o{ product_offers : enables
    merchants ||--o{ product_offers : sells
    products ||--o{ product_offers : offered_as
    product_variants ||--o{ product_offers : variant_of
    product_offers ||--o{ offer_price_history : tracks
    product_offers ||--o{ affiliate_links : generates

    research_sources ||--o{ source_documents : contains
    source_documents ||--o{ source_snapshots : snapshots
    research_runs ||--o{ research_tasks : executes
    products ||--o{ research_tasks : targets
    research_sources ||--o{ evidence_items : evidences
    source_documents ||--o{ evidence_items : documents
    products ||--o{ evidence_items : supports
    evidence_items ||--o{ claim_evidence : cited_by
    products ||--o{ product_claims : claims
    product_claims ||--o{ claim_evidence : backed_by

    products ||--o{ product_safety_reviews : reviewed
    products ||--o{ product_safety_flags : flagged
    products ||--o{ product_recall_records : recalled
    evidence_items ||--o{ product_safety_flags : evidences

    scoring_rubrics ||--o{ scoring_criteria : defines
    scoring_rubrics ||--o{ editorial_assessments : scores_editorial
    scoring_rubrics ||--o{ commercial_assessments : scores_commercial
    products ||--o{ editorial_assessments : assessed
    products ||--o{ commercial_assessments : commercially_assessed
    editorial_assessments ||--o{ editorial_assessment_scores : per_criterion
    scoring_criteria ||--o{ editorial_assessment_scores : measures
    commercial_assessments ||--o{ commercial_assessment_scores : per_criterion

    content_items ||--o{ content_versions : versions
    content_versions ||--o{ content_products : covers
    products ||--o{ content_products : featured_in
    content_versions ||--o{ content_categories : tagged
    categories ||--o{ content_categories : tags
    content_versions ||--o{ content_citations : cites
    evidence_items ||--o{ content_citations : cited
    research_sources ||--o{ content_citations : sourced
    product_claims ||--o{ content_citations : claimed
    content_versions ||--o{ content_reviews : reviewed
    content_items ||--o{ publication_records : published_as
    content_versions ||--o{ publication_records : exact_version

    comparisons ||--o{ comparison_products : includes
    products ||--o{ comparison_products : compared
    comparisons ||--o{ comparison_criteria : judged_by
    comparisons ||--o{ comparison_results : scored
    products ||--o{ comparison_results : result_for

    ai_providers ||--o{ ai_models : offers
    ai_budget_limits ||--o{ ai_usage_events : caps
    background_jobs ||--o{ job_attempts : attempts

    product_offers ||--o{ affiliate_click_events : clicked
    affiliate_click_events ||--o{ affiliate_conversion_events : converts
    affiliate_import_batches ||--o{ affiliate_conversion_events : imports
    profiles ||--o{ audit_events : actor
```

## Notes

- `content_items.published_version_id → content_versions` is the live
  pointer; `publication_records` is the append-only audit trail.
- `product_offers.program_id → affiliate_programs` is nullable: an offer may
  exist without a program (e.g. direct merchant link), but public exposure
  then requires the stricter checks in `offer_publication_blockers()`.
- `commercial_assessments` shares rubric infrastructure with editorial
  assessments but is a fully separate table set — commission data can never
  influence editorial scores.
- `audit_events` has no outbound FKs except `actor_id`; it is append-only.
