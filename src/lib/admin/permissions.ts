import "server-only";
import type { DbClient } from "@/lib/db/client";
import { hasPerm } from "@/lib/admin/media";

/**
 * The caller's full active permission set, fetched in one RPC
 * (public.my_permissions, migration 0023). Used for permission-aware
 * navigation and page-level gating. Never includes role secrets —
 * permission keys only.
 */
export async function getPermissions(db: DbClient): Promise<Set<string>> {
  const { data, error } = await db.rpc("my_permissions" as never);
  if (error || !Array.isArray(data)) return new Set();
  return new Set(data as string[]);
}

/** True when the permission set contains the key (or fallback RPC check). */
export async function can(
  db: DbClient,
  perms: Set<string> | null,
  key: string,
): Promise<boolean> {
  if (perms) return perms.has(key);
  return hasPerm(db, key);
}
