-- 0028: verified price projection for published products
-- Forward-only. Exposes the most recently verified offer price per product
-- for publicly visible products, independent of affiliate-program status.
-- Prices appear only when a staff-verified price exists
-- (price_amount_minor + price_display_eligibility='allowed' +
-- last_verified_at within 180 days). No affiliate URL or partner status
-- is implied by this view — it is a price fact, not a promotion.

create or replace view public.public_product_verified_prices
with (security_barrier = true) as
select distinct on (o.product_id)
  o.product_id,
  o.price_amount_minor,
  o.price_currency,
  m.name as merchant_name,
  o.last_verified_at,
  o.verification_source
from public.product_offers o
join public.products p on p.id = o.product_id
join public.merchants m on m.id = o.merchant_id
where o.price_amount_minor is not null
  and o.price_display_eligibility = 'allowed'
  and o.last_verified_at is not null
  and o.last_verified_at > now() - interval '180 days'
  and p.editorial_status = 'published'
  and p.lifecycle_status = 'active'
  and p.safety_review_status = 'cleared'
  and not exists (
    select 1 from public.product_safety_flags f
    where f.product_id = p.id
      and f.severity = 'critical'
      and f.resolution_status = 'open'
      and f.verification_status in ('unverified', 'under_review', 'confirmed')
  )
order by o.product_id, o.last_verified_at desc;

comment on view public.public_product_verified_prices is
  'Most recent staff-verified price per published product. Price facts only — does not imply affiliate eligibility, availability or a buy link.';

grant select on public.public_product_verified_prices to anon, authenticated;
