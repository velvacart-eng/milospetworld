import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getEnv, isSupabaseConfigured, requireServiceRoleKey } from "@/lib/env";

/**
 * Service-role client for privileged server operations (admin, jobs).
 * Bypasses RLS — NEVER import this from client components or expose to the
 * browser. Throws a clear configuration error when env is missing.
 */
export function createServiceClient(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }
  const env = getEnv();
  return createSupabaseClient(env.NEXT_PUBLIC_SUPABASE_URL!, requireServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
