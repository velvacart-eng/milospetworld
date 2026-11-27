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

/**
 * Licensed stock photography gate. Photos staged in the media pipeline must
 * not reach production before human approval:
 *  - preview deployments always show them (review purposes),
 *  - production shows them only when VISUAL_PHOTOS_APPROVED=true is set in
 *    the environment AFTER media approval completes.
 * Until then production falls back to branded SVG/icon placeholders.
 */
export function licensedPhotosEnabled(): boolean {
  if (process.env.VISUAL_PHOTOS_APPROVED === "true") return true;
  return process.env.VERCEL_ENV === "preview";
}
