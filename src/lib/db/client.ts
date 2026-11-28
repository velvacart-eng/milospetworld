import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";

export type DbClient = SupabaseClient<Database>;

/**
 * Typed server client bound to the request's auth session. Returns null
 * when Supabase isn't configured — callers must handle the empty state
 * (public pages stay functional without a database).
 */
export async function createDbClient(): Promise<DbClient | null> {
  const client = await createClient();
  return client as unknown as DbClient | null;
}

/**
 * Typed service-role client for privileged server operations only.
 * Bypasses RLS — never expose to the browser or use for public reads.
 */
export function createPrivilegedClient(): DbClient {
  return createServiceClient() as unknown as DbClient;
}

let publicClient: DbClient | null = null;

/**
 * Cookie-free anon client for PUBLIC catalogue reads (public_* views are
 * anon-granted). Unlike createDbClient() it never touches request cookies,
 * so routes using it can be statically generated / ISR-cached instead of
 * running a function per request. Never use for authenticated or admin reads.
 */
export function createPublicDbClient(): DbClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!publicClient) {
    publicClient = createSupabaseClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    ) as unknown as DbClient;
  }
  return publicClient;
}
