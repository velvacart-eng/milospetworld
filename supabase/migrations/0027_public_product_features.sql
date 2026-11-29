-- 0019: public product features projection + official_url on catalogue
-- Forward-only. Exposes staff-entered product_features for publicly visible
-- products only, and appends products.official_url to the catalogue view so
-- visitors can reach the manufacturer page when no affiliate offer exists.

create or replace view public.public_product_features
with (security_barrier = true) as
select
  f.id, f.product_id, f.feature_key, f.value_type,
  f.value_boolean, f.value_text, f.value_number, f.value_enum
from public.product_features f
join public.products p on p.id = f.product_id
where p.editorial_status = 'published'
  and p.lifecycle_status = 'active'
  and p.safety_review_status = 'cleared';

comment on view public.public_product_features is
  'Public projection of staff-entered product feature highlights for published products. Values are editorial/manufacturer-sourced claims, not verified measurements.';

grant select on public.public_product_features to anon, authenticated;

-- Append official_url to the catalogue projection (new column at end only).
create or replace view public.public_product_catalog
with (security_barrier = true) as
select
  p.id, p.slug, p.name, p.pet_type_id, p.brand_id, p.product_type,
  p.short_description, p.summary, p.description,
  (select pc.category_id from public.product_categories pc
    where pc.product_id = p.id and pc.is_primary limit 1) as primary_category_id,
  (select c.slug from public.product_categories pc
    join public.categories c on c.id = pc.category_id
    where pc.product_id = p.id and pc.is_primary limit 1) as primary_category_slug,
  (select c.name from public.product_categories pc
    join public.categories c on c.id = pc.category_id
    where pc.product_id = p.id and pc.is_primary limit 1) as primary_category_name,
  b.name as brand_name, b.slug as brand_slug, b.description as brand_description,
  p.last_reviewed_at, p.created_at, p.updated_at,
  case when ea.evidence_sufficient then ea.overall_score end as editorial_score,
  ea.assessed_at as editorial_score_at,
  img.storage_bucket as image_bucket,
  img.storage_path as image_path,
  img.alt_text as image_alt,
  p.search_vector,
  p.official_url
from public.products p
left join public.brands b on b.id = p.brand_id
left join lateral (
  select a.overall_score, a.evidence_sufficient, a.assessed_at
  from public.editorial_assessments a
  where a.product_id = p.id
    and a.status = 'complete'
  order by a.assessed_at desc nulls last, a.created_at desc
  limit 1
) ea on true
left join lateral (
  select m.storage_bucket, m.storage_path, m.alt_text
  from public.product_media m
  where m.product_id = p.id
    and m.approval_status = 'approved'
    and m.kind = 'image'
  order by m.sort_order, m.created_at
  limit 1
) img on true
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
