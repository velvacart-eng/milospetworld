import "server-only";
import { getEnv } from "@/lib/env";
import type { DbClient } from "@/lib/db/client";

/**
 * SPEC-05A generation gates. Paid image generation requires EVERY layer:
 *   1. IMAGE_GENERATION_ENABLED=true in the environment (default off)
 *   2. An enabled ai_providers row for the configured provider
 *   3. Provider credentials present in env (never in the database)
 *   4. A positive ai_budget_limits cap — the DB reservation fails closed at $0
 * Manual upload is completely independent of all of the above.
 */

export interface ImageGenConfig {
  providerKey: string;
  model: string;
  apiKey: string;
}

/** True only when the env-level kill switch is on. */
export function isImageGenerationEnvEnabled(): boolean {
  try {
    return getEnv().IMAGE_GENERATION_ENABLED === true;
  } catch {
    return false;
  }
}

/** Provider credentials from env, or null when incomplete. */
export function imageGenCredentials(): ImageGenConfig | null {
  if (!isImageGenerationEnvEnabled()) return null;
  try {
    const env = getEnv();
    if (env.AI_PROVIDER !== "gemini") return null;
    if (!env.GEMINI_API_KEY || !env.GEMINI_MODEL) return null;
    return {
      providerKey: "gemini",
      model: env.GEMINI_MODEL,
      apiKey: env.GEMINI_API_KEY,
    };
  } catch {
    return null;
  }
}

/**
 * Full gate: env flag + credentials + an enabled provider row in the DB.
 * The DB check uses the caller's session client so RLS applies.
 */
export async function isImageGenerationReady(db: DbClient): Promise<boolean> {
  if (!imageGenCredentials()) return false;
  const { data, error } = await db
    .from("ai_providers")
    .select("is_enabled")
    .eq("key", "gemini")
    .maybeSingle();
  if (error) return false;
  return data?.is_enabled === true;
}
