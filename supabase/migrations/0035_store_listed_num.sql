-- Milo's Pet World store — CJ sales velocity (migration 0035)
alter table public.store_products
  add column if not exists cj_listed_num int;

create index if not exists store_products_listed_idx
  on public.store_products (cj_listed_num desc nulls last);
