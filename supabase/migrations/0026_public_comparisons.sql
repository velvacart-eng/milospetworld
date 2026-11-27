-- 0026: public comparison projections (SPEC-04/05)
-- Forward-only. Exposes ONLY comparisons with status='published' and only
-- products that already pass the public_product_catalog gates — a published
-- comparison can never leak an unpublished product.

-- 0014 created a narrower public_comparisons; drop and recreate with the
-- richer projection (category slug/name, timestamps) — safe: views have no
-- dependents in this schema.
drop view if exists public.public_comparisons;

create view public.public_comparisons
with (security_barrier = true) as
select
  c.id, c.slug, c.title, c.summary,
  c.pet_type_id,
  c.primary_category_id,
  cat.slug as primary_category_slug,
  cat.name as primary_category_name,
  c.published_at, c.created_at, c.updated_at
from public.comparisons c
left join public.categories cat on cat.id = c.primary_category_id
where c.status = 'published';

comment on view public.public_comparisons is
  'Published comparisons only — draft/in_review/archived never exposed.';

create or replace view public.public_comparison_products
with (security_barrier = true) as
select
  cp.comparison_id,
  cp.product_id,
  cp.sort_order,
  cp.note,
  pc.slug, pc.name, pc.product_type,
  pc.short_description, pc.summary,
  pc.primary_category_name, pc.brand_name, pc.brand_slug,
  pc.image_bucket, pc.image_path, pc.image_alt,
  pc.editorial_score, pc.last_reviewed_at
from public.comparison_products cp
join public.comparisons c on c.id = cp.comparison_id
join public.public_product_catalog pc on pc.id = cp.product_id
where c.status = 'published';

comment on view public.public_comparison_products is
  'Products inside published comparisons — inner-joined to the public catalogue so unpublished products drop out entirely.';

create or replace view public.public_comparison_criteria
with (security_barrier = true) as
select
  cr.id, cr.comparison_id, cr.criterion_key, cr.name, cr.description,
  cr.weight_pct, cr.sort_order
from public.comparison_criteria cr
join public.comparisons c on c.id = cr.comparison_id
where c.status = 'published';

create or replace view public.public_comparison_results
with (security_barrier = true) as
select
  rr.id, rr.comparison_id, rr.product_id, rr.criterion_id,
  rr.verdict, rr.score, rr.rationale, rr.assessed_at
from public.comparison_results rr
join public.comparisons c on c.id = rr.comparison_id
join public.public_product_catalog pc on pc.id = rr.product_id
where c.status = 'published';

comment on view public.public_comparison_results is
  'Per-criterion verdicts for published comparisons; unpublished products excluded via catalogue join.';

grant select on public.public_comparisons to anon, authenticated;
grant select on public.public_comparison_products to anon, authenticated;
grant select on public.public_comparison_criteria to anon, authenticated;
grant select on public.public_comparison_results to anon, authenticated;
