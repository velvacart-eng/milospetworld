-- PayPal payment columns for store orders
alter table public.store_orders
  add column if not exists paypal_order_id text,
  add column if not exists paid_at timestamptz;

create index if not exists store_orders_paypal_order_id_idx
  on public.store_orders (paypal_order_id)
  where paypal_order_id is not null;
