import "server-only";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, requireServiceRoleKey } from "@/lib/env";

/**
 * Store tables (store_products, store_variants, store_orders,
 * store_order_items) are not part of the generated Database types yet —
 * these helpers return an untyped client scoped to the store schema.
 * Public reads go through the anon client (RLS: active products only);
 * all writes use the service role.
 */

export type StoreDb = SupabaseClient;

let anonClient: StoreDb | null = null;

/** Cookie-free anon client for public store catalogue reads (RLS-gated). */
export function createStoreAnonClient(): StoreDb | null {
  if (!isSupabaseConfigured()) return null;
  if (!anonClient) {
    anonClient = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
  }
  return anonClient;
}

/** Service-role client for order writes and admin store operations. */
export function createStoreServiceClient(): StoreDb {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    requireServiceRoleKey(),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
