import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";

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
