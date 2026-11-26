import "server-only";
import type { DbClient } from "./client";
import type { Database } from "@/types/database";

export type PublicProduct = Database["public"]["Views"]["public_products"]["Row"];
export type PublicOffer = Database["public"]["Views"]["public_product_offers"]["Row"];

/**
 * Public product reads — ONLY through the security-definer projection
 * views. These views already enforce: published + active lifecycle +
 * safety-cleared + no open critical flags (+ offer eligibility chain).
 * Never query base tables for public rendering.
 */
export async function getPublicProduct(db: DbClient, slug: string) {
  const { data, error } = await db
    .from("public_products")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return (data as PublicProduct | null) ?? null;
}

export async function listPublicOffersForProduct(db: DbClient, productId: string) {
  const { data, error } = await db
    .from("public_product_offers")
    .select("*")
    .eq("product_id", productId)
    .order("last_verified_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as PublicOffer[];
}
