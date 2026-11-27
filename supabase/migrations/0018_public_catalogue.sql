-- 0018: SPEC-04 public catalogue projections + discovery search
-- Forward-only. Extends public-safe projections; base tables and RLS
-- policies are untouched. Everything here exposes ONLY data that is
-- already published/approved/verified — the same predicates as 0014/0017.

-- ============ Search infrastructure ============
-- Stored generated tsvector on products (name + marketing copy only —
-- never internal notes). GIN index for FTS; pg_trgm indexes for typo
-- tolerance on the short text fields users actually search.
alter table public.products
  add column if not exists search_vector tsvector
  generated always as (
    to_tsvector('english',
      coalesce(name, '') || ' ' ||
      coalesce(short_description, '') || ' ' ||
      coalesce(summary, '') || ' ' ||
      coalesce(description, ''))
  ) stored;

create index if not exists products_search_vector_idx
  on public.products using gin (search_vector);
create index if not exists products_name_trgm_idx
  on public.products using gin (name gin_trgm_ops);
create index if not exists brands_name_trgm_idx
  on public.brands using gin (name gin_trgm_ops);
create index if not exists categories_name_trgm_idx
  on public.categories using gin (name gin_trgm_ops);
create index if not exists customer_needs_name_trgm_idx
  on public.customer_needs using gin (name gin_trgm_ops);

-- Trigram helpers: pg_trgm lives in the `extensions` schema on Supabase.
-- Wrappers keep a fixed search_path and degrade gracefully where the
-- contrib module is absent (PGlite test harness stubs similarity()).
create or replace function public.mpw_similarity(a text, b text)
returns real
language sql
stable
set search_path = public, extensions
as $$ select similarity(a, b); $$;

create or replace function public.mpw_trgm_match(a text, b text)
returns boolean
language plpgsql
stable
set search_path = public
as $$
declare thresh real;
begin
  thresh := coalesce(
    nullif(current_setting('pg_trgm.similarity_threshold', true), '')::real,
    0.3
  );
  return public.mpw_similarity(a, b) >= thresh;
end;
$$;

revoke all on function public.mpw_similarity(text, text) from public, anon;
revoke all on function public.mpw_trgm_match(text, text) from public, anon;
grant execute on function public.mpw_similarity(text, text) to anon, authenticated, service_role;
grant execute on function public.mpw_trgm_match(text, text) to anon, authenticated, service_role;

-- ============ Public catalogue projection (rich card/detail row) ============
-- One row per publicly visible product: identity, brand, primary
-- category, verified editorial score (only when evidence_sufficient),
-- primary approved image reference, search vector.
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
  p.search_vector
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

comment on view public.public_product_catalog is
  'SPEC-04 catalogue projection: published+active+cleared products with brand, primary category, verified editorial score and approved primary image. No internal fields.';

-- ============ Variants (active only, merchandising fields) ============
create or replace view public.public_product_variants
with (security_barrier = true) as
select
  v.id, v.product_id, v.name, v.size_label, v.color_label,
  v.material_label, v.model_label, v.pack_quantity, v.sort_order
from public.product_variants v
join public.products p on p.id = v.product_id
where v.status = 'active'
  and p.editorial_status = 'published'
  and p.lifecycle_status = 'active'
  and p.safety_review_status = 'cleared';

-- ============ Approved media only ============
create or replace view public.public_product_media
with (security_barrier = true) as
select
  m.id, m.product_id, m.variant_id, m.storage_bucket, m.storage_path,
  m.kind, m.alt_text, m.attribution, m.sort_order
from public.product_media m
join public.products p on p.id = m.product_id
where m.approval_status = 'approved'
  and p.editorial_status = 'published'
  and p.lifecycle_status = 'active'
  and p.safety_review_status = 'cleared';

-- ============ Verified attribute values only ============
-- unknown / not_applicable are NEVER exposed as values — consumers can
-- still detect "no verified value" by absence.
create or replace view public.public_product_attributes
with (security_barrier = true) as
select
  av.id, av.product_id, av.variant_id,
  ad.key as attribute_key, ad.name as attribute_name,
  ad.data_type, ad.unit,
  av.value_text, av.value_number, av.value_boolean, av.value_enum
from public.product_attribute_values av
join public.attribute_definitions ad
  on ad.id = av.attribute_id and ad.is_active
join public.products p on p.id = av.product_id
where av.value_status = 'verified'
  and p.editorial_status = 'published'
  and p.lifecycle_status = 'active'
  and p.safety_review_status = 'cleared';

-- ============ Product ↔ customer needs ============
create or replace view public.public_product_needs
with (security_barrier = true) as
select
  pcn.product_id,
  cn.id as need_id, cn.slug as need_slug, cn.name as need_name,
  cn.description as need_description
from public.product_customer_needs pcn
join public.customer_needs cn on cn.id = pcn.customer_need_id and cn.is_active
join public.products p on p.id = pcn.product_id
where p.editorial_status = 'published'
  and p.lifecycle_status = 'active'
  and p.safety_review_status = 'cleared';

-- ============ Brands with public catalogue presence ============
-- A brand is publicly listable only when it has at least one published
-- product OR carries a description. No partnership is implied.
create or replace view public.public_brands
with (security_barrier = true) as
select
  b.id, b.slug, b.name, b.description, b.logo_url, b.official_url,
  (select count(*)::int from public.public_product_catalog c
    where c.brand_id = b.id) as product_count
from public.brands b
where exists (select 1 from public.public_product_catalog c where c.brand_id = b.id)
   or b.description is not null;

-- ============ Published content linked to products / categories ============
create or replace view public.public_product_content
with (security_barrier = true) as
select
  cp.product_id,
  cc.id as content_item_id, cc.kind, cc.slug, cc.title, cc.excerpt
from public.content_products cp
join public.content_versions cv on cv.id = cp.content_version_id
join public.content_items ci on ci.id = cv.content_item_id
join public.public_content cc on cc.id = ci.id
where ci.published_version_id = cv.id;

create or replace view public.public_content_categories
with (security_barrier = true) as
select
  cc.id as content_item_id, cc.kind, cc.slug, cc.title, cc.excerpt,
  ccat.category_id, c.slug as category_slug, c.name as category_name
from public.content_categories ccat
join public.categories c on c.id = ccat.category_id
join public.content_versions cv on cv.id = ccat.content_version_id
join public.content_items ci on ci.id = cv.content_item_id
join public.public_content cc on cc.id = ci.id
where ci.published_version_id = cv.id;

-- ============ Unified discovery search (SPEC-04 §15) ============
-- SECURITY INVOKER: callers (anon/authenticated) can only read what the
-- public views and public taxonomy already expose. No internal data.
-- Ranking: best of FTS rank (products/content) and trigram similarity.
create or replace function public.search_discovery(
  p_query text,
  p_limit int default 8
)
returns table (
  kind text,
  title text,
  description text,
  href text,
  rank_score real
)
language sql
stable
security invoker
set search_path = public
as $$
  with params as (
    select
      nullif(btrim(p_query), '') as q,
      greatest(1, least(coalesce(p_limit, 8), 20)) as lim
  ),
  qtext as (
    select q, lim, websearch_to_tsquery('english', q) as tsq
    from params where q is not null
  ),
  product_hits as (
    select
      'product'::text as kind,
      c.name as title,
      c.short_description as description,
      '/products/' || c.slug as href,
      greatest(
        ts_rank(c.search_vector, q.tsq),
        public.mpw_similarity(c.name, q.q),
        public.mpw_similarity(coalesce(c.brand_name, ''), q.q),
        case when c.name ilike '%' || q.q || '%'
               or c.short_description ilike '%' || q.q || '%'
             then 0.09 else 0 end
      )::real as rank_score
    from public.public_product_catalog c
    cross join qtext q
    where c.search_vector @@ q.tsq
       or public.mpw_trgm_match(c.name, q.q)
       or public.mpw_trgm_match(coalesce(c.brand_name, ''), q.q)
       or public.mpw_trgm_match(coalesce(c.short_description, ''), q.q)
       or c.name ilike '%' || q.q || '%'
       or c.short_description ilike '%' || q.q || '%'
  ),
  category_hits as (
    select
      'category'::text,
      cat.name,
      cat.description,
      '/dogs/' || cat.slug,
      greatest(public.mpw_similarity(cat.name, q.q), public.mpw_similarity(coalesce(cat.description,''), q.q), 0.09)::real as rank_score
    from public.categories cat
    cross join qtext q
    where cat.is_active
      and (public.mpw_trgm_match(cat.name, q.q) or public.mpw_trgm_match(coalesce(cat.description,''), q.q)
           or cat.name ilike '%' || q.q || '%'
           or cat.description ilike '%' || q.q || '%')
  ),
  need_hits as (
    select
      'need'::text,
      n.name,
      n.description,
      '/shop-by-need/' || n.slug,
      greatest(public.mpw_similarity(n.name, q.q), public.mpw_similarity(coalesce(n.description,''), q.q), 0.09)::real as rank_score
    from public.customer_needs n
    join public.pet_types pt on pt.id = n.pet_type_id and pt.is_active
    cross join qtext q
    where n.is_active
      and (public.mpw_trgm_match(n.name, q.q) or public.mpw_trgm_match(coalesce(n.description,''), q.q)
           or n.name ilike '%' || q.q || '%'
           or n.description ilike '%' || q.q || '%')
  ),
  brand_hits as (
    select
      'brand'::text,
      pb.name,
      pb.description,
      '/brands/' || pb.slug,
      greatest(public.mpw_similarity(pb.name, q.q), 0.09)::real as rank_score
    from public.public_brands pb
    cross join qtext q
    where public.mpw_trgm_match(pb.name, q.q) or pb.name ilike '%' || q.q || '%'
  ),
  content_hits as (
    select
      'content'::text,
      cc.title,
      cc.excerpt,
      case cc.kind
        when 'journal_article' then '/journal/' || cc.slug
        when 'buying_guide' then '/guides/' || cc.slug
        when 'educational_guide' then '/guides/' || cc.slug
        when 'customer_need_guide' then '/guides/' || cc.slug
        else null
      end as href,
      greatest(
        ts_rank(
          to_tsvector('english', cc.title || ' ' || coalesce(cc.excerpt,'')),
          q.tsq
        ),
        case when cc.title ilike '%' || q.q || '%'
               or cc.excerpt ilike '%' || q.q || '%'
             then 0.09 else 0 end
      )::real as rank_score
    from public.public_content cc
    cross join qtext q
    where to_tsvector('english', cc.title || ' ' || coalesce(cc.excerpt,'')) @@ q.tsq
       or cc.title ilike '%' || q.q || '%'
       or cc.excerpt ilike '%' || q.q || '%'
  )
  select * from (
    select * from product_hits where rank_score > 0.05
    union all
    select * from category_hits where rank_score > 0.05
    union all
    select * from need_hits where rank_score > 0.05
    union all
    select * from brand_hits where rank_score > 0.05
    union all
    select * from content_hits where href is not null and rank_score > 0.05
  ) all_hits
  order by rank_score desc, kind, title
  limit (select lim from params);
$$;

revoke all on function public.search_discovery(text, int) from public;
grant execute on function public.search_discovery(text, int) to anon, authenticated, service_role;

-- Grants on new views.
grant select on public.public_product_catalog to anon, authenticated;
grant select on public.public_product_variants to anon, authenticated;
grant select on public.public_product_media to anon, authenticated;
grant select on public.public_product_attributes to anon, authenticated;
grant select on public.public_product_needs to anon, authenticated;
grant select on public.public_brands to anon, authenticated;
grant select on public.public_product_content to anon, authenticated;
grant select on public.public_content_categories to anon, authenticated;
