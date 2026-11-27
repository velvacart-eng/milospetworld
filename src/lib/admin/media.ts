import "server-only";
import type { DbClient } from "@/lib/db/client";
import type { Database } from "@/types/database";

export type MediaAsset = Database["public"]["Tables"]["media_generation_assets"]["Row"];

/** True when the session holds the given permission (RPC = RLS source of truth). */
export async function hasPerm(db: DbClient, key: string): Promise<boolean> {
  const { data, error } = await db.rpc("has_permission" as never, { p_key: key } as never);
  if (error) return false;
  return data === true;
}

/** Staff asset list — RLS already restricts to media.manage/media.approve. */
export async function listMediaAssets(db: DbClient, limit = 50): Promise<MediaAsset[]> {
  const { data, error } = await db
    .from("media_generation_assets")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`media list failed: ${error.message}`);
  return (data ?? []) as MediaAsset[];
}

/** Short-lived signed URL for private staging previews (staff only). */
export async function stagingPreviewUrl(
  db: DbClient,
  bucket: string | null,
  path: string | null,
): Promise<string | null> {
  if (!bucket || !path) return null;
  const { data, error } = await db.storage
    .from(bucket)
    .createSignedUrl(path, 300);
  if (error) return null;
  return data.signedUrl;
}
