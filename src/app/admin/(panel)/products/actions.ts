"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import {
  archiveProductSchema,
  editorialStatusSchema,
  featureSchema,
  identifierSchema,
  lifecycleActionSchema,
  noteSchema,
  productCategoriesSchema,
  productCreateSchema,
  productNeedsSchema,
  productUpdateSchema,
  specSchema,
  variantSchema,
} from "@/lib/admin/schemas";

export interface ProductActionState {
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
}

async function dbOrError() {
  const db = await createDbClient();
  if (!db) return { db: null, error: "Database is not configured." } as const;
  return { db, error: null } as const;
}

function fail(error: { message: string } | null, fallback: string): ProductActionState {
  return { error: error?.message ?? fallback };
}

function revalidateProduct(id?: string) {
  revalidatePath("/admin/products");
  if (id) revalidatePath(`/admin/products/${id}`);
  revalidatePath("/admin");
}

// ------------------------------------------------------------------
// Create draft product (SPEC-06 §9)
// ------------------------------------------------------------------
export async function createProductAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const perms = await getPermissions(db);
  if (!perms.has("products.write")) {
    return { error: "You do not have permission to create products." };
  }

  const raw = {
    name: formData.get("name"),
    slug: formData.get("slug"),
    product_type: formData.get("product_type"),
    brand_id: formData.get("brand_id") || null,
    pet_type_id: formData.get("pet_type_id") || null,
    short_description: formData.get("short_description") || "",
    summary: formData.get("summary") || "",
    description: formData.get("description") || "",
    manufacturer_ref: formData.get("manufacturer_ref") || "",
    official_url: formData.get("official_url") || "",
    is_digital_download: formData.get("is_digital_download") === "on",
    primary_category_id: formData.get("primary_category_id") || "",
    additional_category_ids: formData.getAll("additional_category_ids").map(String),
    customer_need_ids: formData.getAll("customer_need_ids").map(String),
  };
  const parsed = productCreateSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[issue.path.join(".")] = issue.message;
    }
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }
  const input = parsed.data;

  // Slug collision → actionable error.
  const { data: existing } = await db
    .from("products")
    .select("id")
    .eq("slug", input.slug)
    .maybeSingle();
  if (existing) {
    return { error: `Slug "${input.slug}" is already in use. Choose a different slug.` };
  }

  const { data: authUser } = await db.auth.getUser();
  const { data: product, error: insErr } = await db
    .from("products")
    .insert({
      slug: input.slug,
      name: input.name,
      product_type: input.product_type,
      brand_id: input.brand_id ?? null,
      pet_type_id: input.pet_type_id ?? null,
      short_description: input.short_description || null,
      summary: input.summary || null,
      description: input.description || null,
      manufacturer_ref: input.manufacturer_ref || null,
      official_url: input.official_url || null,
      is_digital_download: input.is_digital_download ?? input.product_type === "digital",
      created_by: authUser.user?.id ?? null,
    })
    .select("id")
    .single();
  if (insErr || !product) return fail(insErr, "Could not create the product.");

  // Categories — exactly one primary.
  const catIds = [
    ...(input.primary_category_id ? [input.primary_category_id] : []),
    ...input.additional_category_ids.filter((c) => c !== input.primary_category_id),
  ];
  if (catIds.length > 0) {
    const { error: catErr } = await db.from("product_categories").insert(
      catIds.map((category_id) => ({
        product_id: product.id,
        category_id,
        is_primary: category_id === input.primary_category_id,
      })),
    );
    if (catErr) {
      await db.from("products").delete().eq("id", product.id);
      return fail(catErr, "Could not assign categories — product creation rolled back.");
    }
  }

  if (input.customer_need_ids.length > 0) {
    const { error: needErr } = await db.from("product_customer_needs").insert(
      input.customer_need_ids.map((customer_need_id) => ({
        product_id: product.id,
        customer_need_id,
      })),
    );
    if (needErr) {
      await db.from("products").delete().eq("id", product.id);
      return fail(needErr, "Could not assign customer needs — product creation rolled back.");
    }
  }

  revalidateProduct(product.id);
  redirect(`/admin/products/${product.id}?created=1`);
}

// ------------------------------------------------------------------
// Update product core fields
// ------------------------------------------------------------------
export async function updateProductAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const perms = await getPermissions(db);
  if (!perms.has("products.write")) {
    return { error: "You do not have permission to edit products." };
  }

  const raw = {
    id: formData.get("id"),
    name: formData.get("name") ?? undefined,
    slug: formData.get("slug") ?? undefined,
    product_type: formData.get("product_type") ?? undefined,
    brand_id: (formData.get("brand_id") || null) as string | null,
    pet_type_id: (formData.get("pet_type_id") || null) as string | null,
    short_description: formData.get("short_description") || "",
    summary: formData.get("summary") || "",
    description: formData.get("description") || "",
    manufacturer_ref: formData.get("manufacturer_ref") || "",
    official_url: formData.get("official_url") || "",
    is_digital_download: formData.get("is_digital_download") === "on",
    primary_category_id: formData.get("primary_category_id") || "",
    additional_category_ids: formData.getAll("additional_category_ids").map(String),
    customer_need_ids: formData.getAll("customer_need_ids").map(String),
  };
  const parsed = productUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[issue.path.join(".")] = issue.message;
    }
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }
  const input = parsed.data;

  // Slug uniqueness (excluding self).
  const { data: clash } = await db
    .from("products")
    .select("id")
    .eq("slug", input.slug!)
    .neq("id", input.id)
    .maybeSingle();
  if (clash) {
    return { error: `Slug "${input.slug}" is already used by another product.` };
  }

  const { error: updErr } = await db
    .from("products")
    .update({
      slug: input.slug,
      name: input.name,
      product_type: input.product_type,
      brand_id: input.brand_id ?? null,
      pet_type_id: input.pet_type_id ?? null,
      short_description: input.short_description || null,
      summary: input.summary || null,
      description: input.description || null,
      manufacturer_ref: input.manufacturer_ref || null,
      official_url: input.official_url || null,
      is_digital_download: input.is_digital_download,
    })
    .eq("id", input.id);
  if (updErr) return fail(updErr, "Could not save the product.");

  // Sync categories.
  const catIds = [
    ...(input.primary_category_id ? [input.primary_category_id] : []),
    ...(input.additional_category_ids ?? []).filter((c) => c !== input.primary_category_id),
  ];
  const { error: delCatErr } = await db
    .from("product_categories")
    .delete()
    .eq("product_id", input.id);
  if (delCatErr) return fail(delCatErr, "Could not update categories.");
  if (catIds.length > 0) {
    const { error: insCatErr } = await db.from("product_categories").insert(
      catIds.map((category_id) => ({
        product_id: input.id,
        category_id,
        is_primary: category_id === input.primary_category_id,
      })),
    );
    if (insCatErr) return fail(insCatErr, "Could not save categories.");
  }

  // Sync needs.
  const needIds = input.customer_need_ids ?? [];
  await db.from("product_customer_needs").delete().eq("product_id", input.id);
  if (needIds.length > 0) {
    await db
      .from("product_customer_needs")
      .insert(needIds.map((customer_need_id) => ({ product_id: input.id, customer_need_id })));
  }

  revalidateProduct(input.id);
  return { message: "Product saved." };
}

// ------------------------------------------------------------------
// Controlled status transitions — never write status columns directly
// ------------------------------------------------------------------
export async function setLifecycleAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const parsed = lifecycleActionSchema.safeParse({
    product_id: formData.get("product_id"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { error: "Invalid lifecycle transition." };
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const { error: rpcErr } = await db.rpc("set_product_lifecycle_status" as never, {
    p_product_id: parsed.data.product_id,
    p_status: parsed.data.status,
  } as never);
  if (rpcErr) return fail(rpcErr, "Lifecycle change rejected.");
  revalidateProduct(parsed.data.product_id);
  return { message: "Lifecycle status updated." };
}

export async function setEditorialStatusAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const parsed = editorialStatusSchema.safeParse({
    product_id: formData.get("product_id"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { error: "Invalid editorial status." };
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const { error: rpcErr } = await db.rpc("set_product_editorial_status" as never, {
    p_product_id: parsed.data.product_id,
    p_status: parsed.data.status,
  } as never);
  if (rpcErr) return fail(rpcErr, "Editorial status change rejected.");
  revalidateProduct(parsed.data.product_id);
  return { message: "Editorial status updated." };
}

export async function setSafetyStatusAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const status = String(formData.get("status") ?? "");
  const allowed = ["not_started", "in_review", "cleared", "flagged", "blocked"];
  if (!allowed.includes(status)) return { error: "Invalid safety status." };
  const productId = String(formData.get("product_id") ?? "");
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const { error: rpcErr } = await db.rpc("set_product_safety_status" as never, {
    p_product_id: productId,
    p_status: status,
  } as never);
  if (rpcErr) return fail(rpcErr, "Safety status change rejected — safety.review required.");
  revalidateProduct(productId);
  return { message: "Safety status updated." };
}

export async function publishProductAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const productId = String(formData.get("product_id") ?? "");
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const { error: rpcErr } = await db.rpc("publish_product" as never, {
    p_product_id: productId,
  } as never);
  if (rpcErr) return fail(rpcErr, "Publication blocked — resolve the listed blockers first.");
  revalidateProduct(productId);
  return { message: "Product published." };
}

export async function archiveProductAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const parsed = archiveProductSchema.safeParse({
    product_id: formData.get("product_id"),
    reason: formData.get("reason") || "",
  });
  if (!parsed.success) return { error: "Invalid archive request." };
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const { error: rpcErr } = await db.rpc("archive_product" as never, {
    p_product_id: parsed.data.product_id,
    p_reason: parsed.data.reason || null,
  } as never);
  if (rpcErr) return fail(rpcErr, "Archive failed — products.archive permission required.");
  revalidateProduct(parsed.data.product_id);
  return { message: "Product archived." };
}

// ------------------------------------------------------------------
// Categories & needs sync (editor tab 2)
// ------------------------------------------------------------------
export async function updateProductTaxonomyAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const perms = await getPermissions(db);
  if (!perms.has("products.write")) {
    return { error: "You do not have permission to edit products." };
  }
  const parsed = productCategoriesSchema.safeParse({
    product_id: formData.get("product_id"),
    primary_category_id: formData.get("primary_category_id"),
    additional_category_ids: formData.getAll("additional_category_ids").map(String),
  });
  if (!parsed.success) return { error: "A primary category is required." };

  const catIds = [
    parsed.data.primary_category_id,
    ...parsed.data.additional_category_ids.filter(
      (c) => c !== parsed.data.primary_category_id,
    ),
  ];
  await db.from("product_categories").delete().eq("product_id", parsed.data.product_id);
  const { error: insErr } = await db.from("product_categories").insert(
    catIds.map((category_id) => ({
      product_id: parsed.data.product_id,
      category_id,
      is_primary: category_id === parsed.data.primary_category_id,
    })),
  );
  if (insErr) return fail(insErr, "Could not save categories.");

  const needsParsed = productNeedsSchema.safeParse({
    product_id: formData.get("product_id"),
    customer_need_ids: formData.getAll("customer_need_ids").map(String),
  });
  if (needsParsed.success) {
    await db
      .from("product_customer_needs")
      .delete()
      .eq("product_id", needsParsed.data.product_id);
    if (needsParsed.data.customer_need_ids.length > 0) {
      await db.from("product_customer_needs").insert(
        needsParsed.data.customer_need_ids.map((customer_need_id) => ({
          product_id: needsParsed.data.product_id,
          customer_need_id,
        })),
      );
    }
  }

  revalidateProduct(parsed.data.product_id);
  return { message: "Categories and needs updated." };
}

// ------------------------------------------------------------------
// Offers (SPEC-06 §8 tab 7) — offer_status stays function-controlled
// ------------------------------------------------------------------
export async function saveOfferAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const perms = await getPermissions(db);
  if (!perms.has("offers.manage")) {
    return { error: "You do not have offers.manage permission." };
  }
  const id = String(formData.get("id") ?? "");
  const productId = String(formData.get("product_id") ?? "");
  if (!productId) return { error: "Missing product." };

  const priceRaw = String(formData.get("price_amount_minor") ?? "").trim();
  const merchantId = String(formData.get("merchant_id") ?? "");
  const marketId = String(formData.get("market_id") ?? "");
  if (!merchantId || !marketId) {
    return { error: "Merchant and market are required for an offer." };
  }
  const payload = {
    product_id: productId,
    variant_id: String(formData.get("variant_id") ?? "") || null,
    merchant_id: merchantId,
    program_id: String(formData.get("program_id") ?? "") || null,
    market_id: marketId,
    price_amount_minor: priceRaw === "" ? null : Number(priceRaw),
    price_currency: String(formData.get("price_currency") ?? "USD").toUpperCase().slice(0, 3) || "USD",
    price_display_eligibility:
      (["allowed", "prohibited", "conditional", "unknown"] as const).find(
        (v) => v === formData.get("price_display_eligibility"),
      ) ?? "unknown",
    availability:
      (["in_stock", "out_of_stock", "unknown", "discontinued"] as const).find(
        (v) => v === formData.get("availability"),
      ) ?? "unknown",
    affiliate_url: String(formData.get("affiliate_url") ?? "").trim() || null,
    deep_link_url: String(formData.get("deep_link_url") ?? "").trim() || null,
    last_verified_at: String(formData.get("last_verified_at") ?? "") || null,
    expires_at: String(formData.get("expires_at") ?? "") || null,
    is_affiliate_eligible: formData.get("is_affiliate_eligible") === "on",
    verification_source: String(formData.get("verification_source") ?? "").trim() || null,
  };
  if (payload.price_amount_minor !== null && (!Number.isInteger(payload.price_amount_minor) || payload.price_amount_minor < 0)) {
    return { error: "Price must be a non-negative integer (minor units)." };
  }

  const { error: saveErr } = id
    ? await db.from("product_offers").update(payload).eq("id", id)
    : await db.from("product_offers").insert(payload);
  if (saveErr) return fail(saveErr, "Could not save offer.");
  revalidateProduct(productId);
  return { message: "Offer saved." };
}

export async function setOfferStatusAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const offerId = String(formData.get("offer_id") ?? "");
  const productId = String(formData.get("product_id") ?? "");
  const status = String(formData.get("status") ?? "");
  const allowed = ["draft", "active", "paused", "expired", "rejected"];
  if (!offerId || !allowed.includes(status)) return { error: "Invalid offer status." };
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const { error: rpcErr } = await db.rpc("set_offer_status" as never, {
    p_offer_id: offerId,
    p_status: status,
  } as never);
  if (rpcErr) return fail(rpcErr, "Offer status change rejected.");
  revalidateProduct(productId);
  return { message: "Offer status updated." };
}

export async function deleteOfferAction(formData: FormData): Promise<void> {
  const { db } = await dbOrError();
  if (!db) return;
  const id = String(formData.get("id") ?? "");
  const productId = String(formData.get("product_id") ?? "");
  if (!id || !productId) return;
  await db.from("product_offers").delete().eq("id", id);
  revalidateProduct(productId);
  redirect(`/admin/products/${productId}?tab=offers`);
}

// ------------------------------------------------------------------
// Attribute values (SPEC-06 §8 tab 4) — attributes.manage permission
// ------------------------------------------------------------------
export async function saveAttributeValueAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const perms = await getPermissions(db);
  if (!perms.has("attributes.manage")) {
    return { error: "You do not have attributes.manage permission." };
  }
  const id = String(formData.get("id") ?? "");
  const productId = String(formData.get("product_id") ?? "");
  const attributeId = String(formData.get("attribute_id") ?? "");
  if (!productId || !attributeId) return { error: "Missing product or attribute." };

  const payload = {
    product_id: productId,
    variant_id: String(formData.get("variant_id") ?? "") || null,
    attribute_id: attributeId,
    value_status: (["unknown", "not_applicable", "verified"] as const).find(
      (v) => v === formData.get("value_status"),
    ) ?? "unknown",
    value_text: String(formData.get("value_text") ?? "").trim() || null,
    value_number: (() => {
      const n = String(formData.get("value_number") ?? "").trim();
      return n === "" ? null : Number(n);
    })(),
    value_boolean: formData.get("value_boolean") === "" ? null : formData.get("value_boolean") === "true",
    value_enum: String(formData.get("value_enum") ?? "").trim() || null,
    source_note: String(formData.get("source_note") ?? "").trim() || null,
  };
  if (payload.value_number !== null && !Number.isFinite(payload.value_number)) {
    return { error: "Value must be a number." };
  }

  const { error: saveErr } = id
    ? await db.from("product_attribute_values").update(payload).eq("id", id)
    : await db.from("product_attribute_values").insert(payload);
  if (saveErr) {
    return { error: saveErr.code === "23505" ? "A value for that attribute already exists." : saveErr.message };
  }
  revalidateProduct(productId);
  return { message: "Attribute value saved." };
}

export async function deleteAttributeValueAction(formData: FormData): Promise<void> {
  const { db } = await dbOrError();
  if (!db) return;
  const id = String(formData.get("id") ?? "");
  const productId = String(formData.get("product_id") ?? "");
  if (!id || !productId) return;
  await db.from("product_attribute_values").delete().eq("id", id);
  revalidateProduct(productId);
  redirect(`/admin/products/${productId}?tab=attributes`);
}

// ------------------------------------------------------------------
// Relation CRUD (identifiers, variants, features, specs, notes)
// ------------------------------------------------------------------
async function requireWrite(db: NonNullable<Awaited<ReturnType<typeof dbOrError>>["db"]>) {
  const perms = await getPermissions(db);
  return perms.has("products.write") || perms.has("attributes.manage");
}

export async function addIdentifierAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  if (!(await requireWrite(db))) return { error: "Missing products.write permission." };
  const parsed = identifierSchema.safeParse({
    product_id: formData.get("product_id"),
    variant_id: formData.get("variant_id") || null,
    identifier_type: formData.get("identifier_type"),
    value: formData.get("value"),
    issuer: formData.get("issuer") || "",
    is_verified: formData.get("is_verified") === "on",
  });
  if (!parsed.success) return { error: "Invalid identifier.", fieldErrors: { value: "Check the identifier fields." } };
  const { error: insErr } = await db.from("product_identifiers").insert({
    product_id: parsed.data.product_id,
    variant_id: parsed.data.variant_id ?? null,
    identifier_type: parsed.data.identifier_type,
    value: parsed.data.value,
    issuer: parsed.data.issuer || null,
    is_verified: parsed.data.is_verified,
  });
  if (insErr) {
    return { error: insErr.code === "23505" ? "That identifier already exists for this issuer." : insErr.message };
  }
  revalidateProduct(parsed.data.product_id);
  return { message: "Identifier added." };
}

export async function deleteIdentifierAction(formData: FormData): Promise<void> {
  const { db } = await dbOrError();
  if (!db) return;
  const id = String(formData.get("id") ?? "");
  const productId = String(formData.get("product_id") ?? "");
  if (!id || !productId) return;
  await db.from("product_identifiers").delete().eq("id", id);
  revalidateProduct(productId);
  redirect(`/admin/products/${productId}?tab=variants`);
}

export async function saveVariantAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  if (!(await requireWrite(db))) return { error: "Missing products.write permission." };
  const parsed = variantSchema.safeParse({
    id: formData.get("id") || undefined,
    product_id: formData.get("product_id"),
    sku: formData.get("sku") || "",
    name: formData.get("name") || "",
    size_label: formData.get("size_label") || "",
    color_label: formData.get("color_label") || "",
    material_label: formData.get("material_label") || "",
    model_label: formData.get("model_label") || "",
    pack_quantity: formData.get("pack_quantity") || null,
    status: formData.get("status") || "active",
    sort_order: formData.get("sort_order") || 0,
  });
  if (!parsed.success) return { error: "Invalid variant." };
  const d = parsed.data;
  const payload = {
    product_id: d.product_id,
    sku: d.sku || null,
    name: d.name || null,
    size_label: d.size_label || null,
    color_label: d.color_label || null,
    material_label: d.material_label || null,
    model_label: d.model_label || null,
    pack_quantity: d.pack_quantity ?? null,
    status: d.status,
    sort_order: d.sort_order,
  };
  const { error: saveErr } = d.id
    ? await db.from("product_variants").update(payload).eq("id", d.id)
    : await db.from("product_variants").insert(payload);
  if (saveErr) {
    return { error: saveErr.code === "23505" ? "A variant with that SKU already exists." : saveErr.message };
  }
  revalidateProduct(d.product_id);
  return { message: "Variant saved." };
}

export async function deleteVariantAction(formData: FormData): Promise<void> {
  const { db } = await dbOrError();
  if (!db) return;
  const id = String(formData.get("id") ?? "");
  const productId = String(formData.get("product_id") ?? "");
  if (!id || !productId) return;
  await db.from("product_variants").delete().eq("id", id);
  revalidateProduct(productId);
  redirect(`/admin/products/${productId}?tab=variants`);
}

export async function saveFeatureAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  if (!(await requireWrite(db))) return { error: "Missing products.write permission." };
  const valueType = String(formData.get("value_type") ?? "text");
  const parsed = featureSchema.safeParse({
    id: formData.get("id") || undefined,
    product_id: formData.get("product_id"),
    feature_key: formData.get("feature_key"),
    value_type: valueType,
    value_boolean: valueType === "boolean" ? formData.get("value_boolean") === "on" : null,
    value_text: valueType === "text" || valueType === "enum" ? formData.get("value_text") || null : null,
    value_number: valueType === "number" ? formData.get("value_number") || null : null,
    value_enum: valueType === "enum" ? formData.get("value_enum") || null : null,
  });
  if (!parsed.success) return { error: "Invalid feature." };
  const d = parsed.data;
  const payload = {
    product_id: d.product_id,
    feature_key: d.feature_key,
    value_type: d.value_type,
    value_boolean: d.value_boolean ?? null,
    value_text: d.value_text ?? null,
    value_number: d.value_number ?? null,
    value_enum: d.value_enum ?? null,
  };
  const { error: saveErr } = d.id
    ? await db.from("product_features").update(payload).eq("id", d.id)
    : await db.from("product_features").insert(payload);
  if (saveErr) {
    return { error: saveErr.code === "23505" ? "That feature key already exists for this product." : saveErr.message };
  }
  revalidateProduct(d.product_id);
  return { message: "Feature saved." };
}

export async function deleteFeatureAction(formData: FormData): Promise<void> {
  const { db } = await dbOrError();
  if (!db) return;
  const id = String(formData.get("id") ?? "");
  const productId = String(formData.get("product_id") ?? "");
  if (!id || !productId) return;
  await db.from("product_features").delete().eq("id", id);
  revalidateProduct(productId);
  redirect(`/admin/products/${productId}?tab=features`);
}

export async function saveSpecAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const perms = await getPermissions(db);
  if (!perms.has("attributes.manage")) return { error: "Missing attributes.manage permission." };
  const parsed = specSchema.safeParse({
    id: formData.get("id") || undefined,
    product_id: formData.get("product_id"),
    variant_id: formData.get("variant_id") || null,
    attribute_key: formData.get("attribute_key"),
    value_status: formData.get("value_status") || "unknown",
    value_text: formData.get("value_text") || null,
    value_number: formData.get("value_number") || null,
    value_boolean: formData.get("value_boolean") === "on" ? true : formData.get("value_boolean") === "" ? null : formData.get("value_boolean") === "true",
    value_enum: formData.get("value_enum") || null,
    unit: formData.get("unit") || null,
    source_note: formData.get("source_note") || null,
  });
  if (!parsed.success) return { error: "Invalid specification." };
  const d = parsed.data;
  const payload = {
    product_id: d.product_id,
    variant_id: d.variant_id ?? null,
    attribute_key: d.attribute_key,
    value_status: d.value_status,
    value_text: d.value_text ?? null,
    value_number: d.value_number ?? null,
    value_boolean: d.value_boolean ?? null,
    value_enum: d.value_enum ?? null,
    unit: d.unit ?? null,
    source_note: d.source_note ?? null,
  };
  const { error: saveErr } = d.id
    ? await db.from("product_specifications").update(payload).eq("id", d.id)
    : await db.from("product_specifications").insert(payload);
  if (saveErr) {
    return { error: saveErr.code === "23505" ? "That specification already exists for this product/variant." : saveErr.message };
  }
  revalidateProduct(d.product_id);
  return { message: "Specification saved." };
}

export async function deleteSpecAction(formData: FormData): Promise<void> {
  const { db } = await dbOrError();
  if (!db) return;
  const id = String(formData.get("id") ?? "");
  const productId = String(formData.get("product_id") ?? "");
  if (!id || !productId) return;
  await db.from("product_specifications").delete().eq("id", id);
  revalidateProduct(productId);
  redirect(`/admin/products/${productId}?tab=features`);
}

export async function addNoteAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const parsed = noteSchema.safeParse({
    product_id: formData.get("product_id"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { error: "Note cannot be empty." };
  const { data: authUser } = await db.auth.getUser();
  const { error: insErr } = await db.from("product_internal_notes").insert({
    product_id: parsed.data.product_id,
    author_id: authUser.user?.id ?? null,
    body: parsed.data.body,
  });
  if (insErr) return fail(insErr, "Could not save note.");
  revalidateProduct(parsed.data.product_id);
  return { message: "Note added." };
}
