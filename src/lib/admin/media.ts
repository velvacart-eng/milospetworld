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

/**
 * Staff asset list — RLS already restricts to media.manage/media.approve.
 * SPEC-06 §18: bounded server-side search/filter/pagination.
 */
export async function listMediaAssets(
  db: DbClient,
  opts: { status?: string; category?: string; q?: string; page?: number; perPage?: number } = {},
): Promise<{ items: MediaAsset[]; total: number }> {
  const page = Math.max(1, opts.page ?? 1);
  const perPage = Math.min(50, Math.max(5, opts.perPage ?? 20));
  const from = (page - 1) * perPage;

  let query = db
    .from("media_generation_assets")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + perPage - 1);

  if (opts.status) query = query.eq("status", opts.status);
  if (opts.category) query = query.eq("category", opts.category);
  if (opts.q) {
    const like = `%${opts.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    query = query.or(`prompt_text.ilike.${like},alt_text.ilike.${like},attribution.ilike.${like}`);
  }

  const { data, count, error } = await query;
  if (error) throw new Error(`media list failed: ${error.message}`);
  return { items: (data ?? []) as MediaAsset[], total: count ?? 0 };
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
