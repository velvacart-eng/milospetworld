-- Milo's Pet World store — product videos (migration 0034)
alter table public.store_products
  add column if not exists videos jsonb not null default '[]'::jsonb;
