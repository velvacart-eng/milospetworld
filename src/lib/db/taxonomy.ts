import "server-only";
import type { DbClient } from "./client";
import { pageQuerySchema, rangeFor, toPage, type Page, type PageQuery } from "./pagination";
import type { Database } from "@/types/database";

/**
 * Public taxonomy reads. Uses the session client so RLS decides what is
 * visible; public-safe tables (categories, needs, pet_types, brands) are
 * readable by anyone, internal tables return nothing.
 */
export async function listActiveCategories(db: DbClient, petTypeKey = "dog") {
  const { data: petType } = await db
    .from("pet_types")
    .select("id")
    .eq("key", petTypeKey)
    .eq("is_active", true)
    .eq("is_public", true)
    .maybeSingle();
  if (!petType) return [];

  const { data, error } = await db
    .from("categories")
    .select("id, slug, name, description, sort_order, image_url")
    .eq("pet_type_id", petType.id)
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function listCustomerNeeds(db: DbClient, petTypeKey = "dog") {
  const { data: petType } = await db
    .from("pet_types")
    .select("id")
    .eq("key", petTypeKey)
    .eq("is_active", true)
    .maybeSingle();
  if (!petType) return [];

  const { data, error } = await db
    .from("customer_needs")
    .select("id, slug, name, description, sort_order")
    .eq("pet_type_id", petType.id)
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

/** Published products for a category, via the public projection view. */
export async function listCategoryProducts(
  db: DbClient,
  categorySlug: string,
  query: Partial<PageQuery> = {},
): Promise<Page<Database["public"]["Views"]["public_products"]["Row"]>> {
  const q = pageQuerySchema.parse(query);

  const { data: category } = await db
    .from("categories")
    .select("id")
    .eq("slug", categorySlug)
    .eq("is_active", true)
    .maybeSingle();
  if (!category) return toPage([], 0, q);

  const { data: links, count } = await db
    .from("public_product_categories")
    .select("product_id", { count: "exact" })
    .eq("category_id", category.id);
  const productIds = (links ?? [])
    .map((l) => l.product_id)
    .filter((id): id is string => id !== null);
  if (productIds.length === 0) return toPage([], 0, q);

  const [from, to] = rangeFor(q);
  const { data, error } = await db
    .from("public_products")
    .select("*")
    .in("id", productIds)
    .order("name")
    .range(from, to);
  if (error) throw error;
  return toPage(data ?? [], count ?? 0, q);
}
