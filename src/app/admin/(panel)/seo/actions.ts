"use server";

import { revalidatePath } from "next/cache";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";

export interface SeoActionState {
  error?: string;
  message?: string;
}

async function ctx() {
  const db = await createDbClient();
  if (!db) return { db: null, error: "Database is not configured.", perms: new Set<string>() } as const;
  const perms = await getPermissions(db);
  return { db, error: null, perms } as const;
}

/**
 * Edit a content item's public metadata — title and excerpt feed the meta
 * title/description on /guides/* and /journal/* pages (public_content view).
 * Requires editorial.write. Body copy still requires a new content version.
 */
export async function updateContentSeoAction(
  _prev: SeoActionState,
  formData: FormData,
): Promise<SeoActionState> {
  const { db, error, perms } = await ctx();
  if (!db) return { error };
  if (!perms.has("editorial.write") && !perms.has("editorial.review")) {
    return { error: "Missing permission: editorial.write" };
  }
  const id = String(formData.get("item_id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const excerpt = String(formData.get("excerpt") ?? "").trim();
  if (!id) return { error: "Missing item id." };
  if (!title) return { error: "Title is required." };
  if (title.length > 120) return { error: "Title too long (max 120 chars)." };
  if (excerpt.length > 320) return { error: "Excerpt too long (max 320 chars)." };

  const { data: item } = await db.from("content_items")
    .select("id,slug,kind,workflow_status").eq("id", id).maybeSingle();
  if (!item) return { error: "Content item not found." };

  const { error: upErr } = await db.from("content_items")
    .update({ title, excerpt: excerpt || null })
    .eq("id", id);
  if (upErr) return { error: upErr.message };

  revalidatePath("/admin/seo");
  if (item.workflow_status === "published") {
    const base = item.kind === "journal_article" ? "/journal" : "/guides";
    revalidatePath(`${base}/${item.slug}`);
    revalidatePath(base);
  }
  return { message: "Metadata updated." };
}

/**
 * Edit a product's meta description source — short_description feeds the
 * product page meta description (falls back to summary, then generated
 * text). Requires products.write.
 */
export async function updateProductSeoAction(
  _prev: SeoActionState,
  formData: FormData,
): Promise<SeoActionState> {
  const { db, error, perms } = await ctx();
  if (!db) return { error };
  if (!perms.has("products.write")) {
    return { error: "Missing permission: products.write" };
  }
  const id = String(formData.get("product_id") ?? "");
  const shortDescription = String(formData.get("short_description") ?? "").trim();
  if (!id) return { error: "Missing product id." };
  if (shortDescription.length > 320) return { error: "Too long (max 320 chars)." };

  const { error: upErr } = await db.from("products")
    .update({ short_description: shortDescription || null })
    .eq("id", id);
  if (upErr) return { error: upErr.message };

  revalidatePath("/admin/seo");
  revalidatePath("/products");
  const { data: p } = await db.from("products").select("slug").eq("id", id).maybeSingle();
  if (p?.slug) revalidatePath(`/products/${p.slug}`);
  return { message: "Meta description updated." };
}
