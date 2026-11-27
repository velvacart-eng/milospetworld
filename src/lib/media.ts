import "server-only";
import { getEnv } from "@/lib/env";

/**
 * Public URL for an approved media object in a public storage bucket.
 * Returns null when Supabase isn't configured or inputs are missing —
 * callers fall back to the branded placeholder.
 */
export function publicStorageUrl(bucket: string | null | undefined, path: string | null | undefined) {
  if (!bucket || !path) return null;
  try {
    const base = getEnv().NEXT_PUBLIC_SUPABASE_URL;
    if (!base) return null;
    return `${base}/storage/v1/object/public/${bucket}/${path}`;
  } catch {
    return null;
  }
}
