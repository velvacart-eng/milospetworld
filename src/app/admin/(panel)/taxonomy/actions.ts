"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import {
  brandUpsertSchema,
  categoryUpsertSchema,
  needUpsertSchema,
} from "@/lib/admin/schemas";

export interface TaxonomyActionState {
  error?: string;
  message?: string;
}

async function dbOrError() {
  const db = await createDbClient();
  if (!db) return { db: null, error: "Database is not configured." } as const;
  const perms = await getPermissions(db);
  if (!perms.has("taxonomy.manage")) {
    return { db: null, error: "You do not have taxonomy.manage permission." } as const;
  }
  return { db, error: null } as const;
}

function revalidateTaxonomy() {
  revalidatePath("/admin/categories");
  revalidatePath("/admin/brands");
  revalidatePath("/admin/needs");
}

// ------------------------------------------------------------------
// Categories
// ------------------------------------------------------------------
export async function saveCategoryAction(
  _prev: TaxonomyActionState,
  formData: FormData,
): Promise<TaxonomyActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };

  const parsed = categoryUpsertSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description") || "",
    parent_id: formData.get("parent_id") || null,
    pet_type_id: formData.get("pet_type_id") || null,
    sort_order: formData.get("sort_order") || 0,
    is_active: formData.get("is_active") === "on" || formData.get("is_active") === "true",
    image_url: formData.get("image_url") || "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid category." };
  }
  const d = parsed.data;

  // Slug uniqueness.
  let slugQuery = db.from("categories").select("id").eq("slug", d.slug);
  if (d.id) slugQuery = slugQuery.neq("id", d.id);
  const { data: clash } = await slugQuery.maybeSingle();
  if (clash) return { error: `Slug "${d.slug}" is already in use.` };

  const payload = {
    name: d.name,
    slug: d.slug,
    description: d.description || null,
    parent_id: d.parent_id ?? null,
    pet_type_id: d.pet_type_id ?? null,
    sort_order: d.sort_order,
    is_active: d.is_active,
    image_url: d.image_url || null,
  };

  const { error: saveErr } = d.id
    ? await db.from("categories").update(payload).eq("id", d.id)
    : await db.from("categories").insert(payload);
  if (saveErr) {
    return {
      error:
        saveErr.message.includes("cycle") || saveErr.message.includes("hierarchy")
          ? "That parent would create a circular category hierarchy."
          : saveErr.message,
    };
  }
  revalidateTaxonomy();
  revalidatePath("/");
  return { message: "Category saved." };
}

export async function setCategoryActiveAction(
  _prev: TaxonomyActionState,
  formData: FormData,
): Promise<TaxonomyActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const id = String(formData.get("id") ?? "");
  const active = formData.get("is_active") === "true";
  if (!id) return { error: "Missing category id." };
  const { error: updErr } = await db
    .from("categories")
    .update({ is_active: active })
    .eq("id", id);
  if (updErr) return { error: updErr.message };
  revalidateTaxonomy();
  revalidatePath("/");
  return { message: active ? "Category activated." : "Category deactivated." };
}

/**
 * Delete a category — only when nothing references it. Referenced
 * categories must be deactivated instead (SPEC-06 §10).
 */
export async function deleteCategoryAction(
  _prev: TaxonomyActionState,
  formData: FormData,
): Promise<TaxonomyActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing category id." };

  const [{ count: productRefs }, { count: childRefs }, { count: needRefs }] =
    await Promise.all([
      db
        .from("product_categories")
        .select("category_id", { count: "exact", head: true })
        .eq("category_id", id),
      db
        .from("categories")
        .select("id", { count: "exact", head: true })
        .eq("parent_id", id),
      db
        .from("category_customer_needs")
        .select("category_id", { count: "exact", head: true })
        .eq("category_id", id),
    ]);
  const total = (productRefs ?? 0) + (childRefs ?? 0) + (needRefs ?? 0);
  if (total > 0) {
    return {
      error:
        "This category is referenced by products, subcategories or needs. Deactivate it instead of deleting.",
    };
  }

  const { error: delErr } = await db.from("categories").delete().eq("id", id);
  if (delErr) return { error: delErr.message };
  revalidateTaxonomy();
  revalidatePath("/");
  redirect("/admin/categories");
}

// ------------------------------------------------------------------
// Brands
// ------------------------------------------------------------------
export async function saveBrandAction(
  _prev: TaxonomyActionState,
  formData: FormData,
): Promise<TaxonomyActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };

  const parsed = brandUpsertSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description") || "",
    official_url: formData.get("official_url") || "",
    logo_url: formData.get("logo_url") || "",
    market_ids: formData.getAll("market_ids").map(String),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid brand." };
  }
  const d = parsed.data;

  let slugQuery = db.from("brands").select("id").eq("slug", d.slug);
  if (d.id) slugQuery = slugQuery.neq("id", d.id);
  const { data: clash } = await slugQuery.maybeSingle();
  if (clash) return { error: `Slug "${d.slug}" is already in use.` };

  // Atomic: brand row + brand_markets in one transaction (migration 0024).
  const { error: rpcErr } = await db.rpc("admin_save_brand" as never, {
    p_brand_id: d.id ?? null,
    p_fields: {
      name: d.name,
      slug: d.slug,
      description: d.description || "",
      official_url: d.official_url || "",
      logo_url: d.logo_url || "",
    },
    p_market_ids: d.market_ids,
  } as never);
  if (rpcErr) return { error: rpcErr.message };

  revalidateTaxonomy();
  revalidatePath("/");
  return { message: "Brand saved." };
}

// ------------------------------------------------------------------
// Customer needs
// ------------------------------------------------------------------
export async function saveNeedAction(
  _prev: TaxonomyActionState,
  formData: FormData,
): Promise<TaxonomyActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };

  const parsed = needUpsertSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description") || "",
    pet_type_id: formData.get("pet_type_id") || null,
    sort_order: formData.get("sort_order") || 0,
    is_active: formData.get("is_active") === "on" || formData.get("is_active") === "true",
    category_ids: formData.getAll("category_ids").map(String),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid need." };
  }
  const d = parsed.data;

  let slugQuery = db.from("customer_needs").select("id").eq("slug", d.slug);
  if (d.id) slugQuery = slugQuery.neq("id", d.id);
  const { data: clash } = await slugQuery.maybeSingle();
  if (clash) return { error: `Slug "${d.slug}" is already in use.` };

  // Atomic: need row + category links in one transaction (migration 0024).
  const { error: rpcErr } = await db.rpc("admin_save_need" as never, {
    p_need_id: d.id ?? null,
    p_fields: {
      name: d.name,
      slug: d.slug,
      description: d.description || "",
      pet_type_id: d.pet_type_id,
      sort_order: d.sort_order,
      is_active: d.is_active,
    },
    p_category_ids: d.category_ids,
  } as never);
  if (rpcErr) return { error: rpcErr.message };

  revalidateTaxonomy();
  revalidatePath("/");
  return { message: "Customer need saved." };
}

export async function setNeedActiveAction(
  _prev: TaxonomyActionState,
  formData: FormData,
): Promise<TaxonomyActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const id = String(formData.get("id") ?? "");
  const active = formData.get("is_active") === "true";
  if (!id) return { error: "Missing need id." };
  const { error: updErr } = await db
    .from("customer_needs")
    .update({ is_active: active })
    .eq("id", id);
  if (updErr) return { error: updErr.message };
  revalidateTaxonomy();
  return { message: active ? "Need activated." : "Need deactivated." };
}
