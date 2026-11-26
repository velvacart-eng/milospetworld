import "server-only";
import type { DbClient } from "./client";
import { z } from "zod";

/**
 * Privileged publication operations. All go through the SECURITY DEFINER
 * gate functions — callers must already be authenticated staff; the
 * functions re-check permissions server-side and write audit events.
 */
export const publishProductSchema = z.object({ productId: z.uuid() });
export const archiveProductSchema = z.object({
  productId: z.uuid(),
  reason: z.string().max(500).optional(),
});
export const publishContentSchema = z.object({
  itemId: z.uuid(),
  versionId: z.uuid(),
});
export const unpublishContentSchema = z.object({
  itemId: z.uuid(),
  reason: z.string().max(500).optional(),
});

export async function publishProduct(db: DbClient, productId: string) {
  const { productId: id } = publishProductSchema.parse({ productId });
  const { error } = await db.rpc("publish_product", { p_product_id: id });
  if (error) throw new Error(error.message);
}

export async function archiveProduct(db: DbClient, productId: string, reason?: string) {
  const input = archiveProductSchema.parse({ productId, reason });
  const { error } = await db.rpc("archive_product", {
    p_product_id: input.productId,
    p_reason: input.reason ?? null,
  });
  if (error) throw new Error(error.message);
}

export async function productPublicationBlockers(db: DbClient, productId: string) {
  const { data, error } = await db.rpc("product_publication_blockers", {
    p_product_id: z.uuid().parse(productId),
  });
  if (error) throw new Error(error.message);
  return (data ?? []) as string[];
}

export async function publishContentItem(db: DbClient, itemId: string, versionId: string) {
  const input = publishContentSchema.parse({ itemId, versionId });
  const { error } = await db.rpc("publish_content_item", {
    p_item_id: input.itemId,
    p_version_id: input.versionId,
  });
  if (error) throw new Error(error.message);
}

export async function unpublishContentItem(db: DbClient, itemId: string, reason?: string) {
  const input = unpublishContentSchema.parse({ itemId, reason });
  const { error } = await db.rpc("unpublish_content_item", {
    p_item_id: input.itemId,
    p_reason: input.reason ?? null,
  });
  if (error) throw new Error(error.message);
}
