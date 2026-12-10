-- Data fixes applied to production (recorded for reproducibility):
--
-- 1) product_offers rows referenced market_id
--    'a6076690-f26f-432e-879d-b49e63701129', a market row that does not
--    exist — every offer failed the public_product_offers view's
--    `mk.is_active` join, so zero affiliate offers were publicly visible
--    and all /go/<id> links fell back to /products.
update public.product_offers
set market_id = (select id from public.markets where code = 'US')
where market_id not in (select id from public.markets);

-- 2) A duplicate set of categories (created 2026-12-09, zero product
--    links) duplicated every slug and broke maybeSingle() lookups in
--    listCategoryProducts — all /dogs/<category> pages rendered empty.
--    The originals (created 2026-11-26/30) hold all product links.
delete from public.categories c
where c.created_at::date = '2026-12-09'
  and not exists (
    select 1 from public.product_categories pc where pc.category_id = c.id
  );
