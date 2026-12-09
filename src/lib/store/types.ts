/** Row shapes for the store_* tables (mirrors migration 0032). */

export interface StoreProduct {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  images: string[];
  category_slug: string;
  tags: string[];
  status: "draft" | "active" | "archived";
  cj_pid: string;
  cj_sku: string | null;
  cost_cents: number | null;
  weight_g: number | null;
  created_at: string;
  updated_at: string;
}

export interface StoreVariant {
  id: string;
  product_id: string;
  cj_vid: string;
  cj_sku: string | null;
  label: string | null;
  options: Record<string, string>;
  price_cents: number;
  compare_at_cents: number | null;
  cost_cents: number | null;
  stock: number | null;
  weight_g: number | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export type StoreOrderStatus =
  | "pending_payment"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export interface StoreOrder {
  id: string;
  order_number: string;
  status: StoreOrderStatus;
  email: string;
  customer_name: string | null;
  shipping_address: Record<string, unknown>;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  currency: string;
  stripe_session_id: string | null;
  stripe_payment_intent: string | null;
  cj_order_id: string | null;
  tracking: { carrier?: string; number?: string; url?: string; status?: string }[];
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface StoreOrderItem {
  id: string;
  order_id: string;
  variant_id: string | null;
  product_id: string | null;
  name: string;
  variant_label: string | null;
  cj_vid: string;
  quantity: number;
  unit_price_cents: number;
  created_at: string;
}

export interface CartLine {
  variantId: string;
  productSlug: string;
  name: string;
  variantLabel: string | null;
  priceCents: number;
  imageUrl: string | null;
  quantity: number;
}
