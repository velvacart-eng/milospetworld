import { z } from "zod";

export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only.");

export const uuidSchema = z.string().uuid();

export const httpUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => {
    if (!v) return true;
    try {
      const u = new URL(v);
      return u.protocol === "https:" || u.protocol === "http:";
    } catch {
      return false;
    }
  }, "Enter a valid http(s) URL.")
  .or(z.literal(""));

// ---------- Product create / update ----------
export const productCreateSchema = z.object({
  name: z.string().trim().min(2).max(200),
  slug: slugSchema,
  product_type: z.enum(["physical", "digital"]),
  brand_id: uuidSchema.nullable().optional(),
  pet_type_id: uuidSchema.nullable().optional(),
  short_description: z.string().trim().max(500).optional().or(z.literal("")),
  summary: z.string().trim().max(2000).optional().or(z.literal("")),
  description: z.string().trim().max(20000).optional().or(z.literal("")),
  manufacturer_ref: z.string().trim().max(200).optional().or(z.literal("")),
  official_url: httpUrlSchema,
  is_digital_download: z.boolean().optional(),
  primary_category_id: uuidSchema.optional().or(z.literal("")),
  additional_category_ids: z.array(uuidSchema).max(20).default([]),
  customer_need_ids: z.array(uuidSchema).max(30).default([]),
});
export type ProductCreateInput = z.infer<typeof productCreateSchema>;

export const productUpdateSchema = productCreateSchema.partial().extend({
  id: uuidSchema,
});
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;

// ---------- Taxonomy ----------
export const categoryUpsertSchema = z.object({
  id: uuidSchema.optional(),
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  parent_id: uuidSchema.nullable().optional(),
  pet_type_id: uuidSchema.nullable().optional(),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  is_active: z.boolean().default(true),
  image_url: httpUrlSchema.optional(),
});
export type CategoryUpsertInput = z.infer<typeof categoryUpsertSchema>;

export const brandUpsertSchema = z.object({
  id: uuidSchema.optional(),
  name: z.string().trim().min(1).max(160),
  slug: slugSchema,
  description: z.string().trim().max(4000).optional().or(z.literal("")),
  official_url: httpUrlSchema,
  logo_url: httpUrlSchema.optional(),
  market_ids: z.array(uuidSchema).max(20).default([]),
});
export type BrandUpsertInput = z.infer<typeof brandUpsertSchema>;

export const needUpsertSchema = z.object({
  id: uuidSchema.optional(),
  name: z.string().trim().min(2).max(160),
  slug: slugSchema,
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  pet_type_id: uuidSchema,
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  is_active: z.boolean().default(true),
  category_ids: z.array(uuidSchema).max(30).default([]),
});
export type NeedUpsertInput = z.infer<typeof needUpsertSchema>;

// ---------- Generic id action ----------
export const idActionSchema = z.object({ id: uuidSchema });

// ---------- Product relations ----------
export const productCategoriesSchema = z.object({
  product_id: uuidSchema,
  primary_category_id: uuidSchema,
  additional_category_ids: z.array(uuidSchema).max(20).default([]),
});

export const productNeedsSchema = z.object({
  product_id: uuidSchema,
  customer_need_ids: z.array(uuidSchema).max(30).default([]),
});

export const identifierSchema = z.object({
  product_id: uuidSchema,
  variant_id: uuidSchema.nullable().optional(),
  identifier_type: z.enum(["gtin", "upc", "ean", "asin", "mpn", "merchant_sku", "other"]),
  value: z.string().trim().min(1).max(120),
  issuer: z.string().trim().max(120).optional().or(z.literal("")),
  is_verified: z.boolean().default(false),
});

export const variantSchema = z.object({
  id: uuidSchema.optional(),
  product_id: uuidSchema,
  sku: z.string().trim().max(120).optional().or(z.literal("")),
  name: z.string().trim().max(200).optional().or(z.literal("")),
  size_label: z.string().trim().max(120).optional().or(z.literal("")),
  color_label: z.string().trim().max(120).optional().or(z.literal("")),
  material_label: z.string().trim().max(120).optional().or(z.literal("")),
  model_label: z.string().trim().max(120).optional().or(z.literal("")),
  pack_quantity: z.coerce.number().int().min(1).max(100000).nullable().optional(),
  status: z.enum(["active", "archived"]).default("active"),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
});

export const featureSchema = z.object({
  id: uuidSchema.optional(),
  product_id: uuidSchema,
  feature_key: z.string().trim().min(1).max(120).regex(/^[a-z0-9_.-]+$/, "Lowercase key only."),
  value_type: z.enum(["boolean", "enum", "text", "number"]),
  value_boolean: z.boolean().nullable().optional(),
  value_text: z.string().trim().max(2000).nullable().optional(),
  value_number: z.coerce.number().nullable().optional(),
  value_enum: z.string().trim().max(200).nullable().optional(),
});

export const specSchema = z.object({
  id: uuidSchema.optional(),
  product_id: uuidSchema,
  variant_id: uuidSchema.nullable().optional(),
  attribute_key: z.string().trim().min(1).max(120),
  value_status: z.enum(["unknown", "not_applicable", "verified"]).default("unknown"),
  value_text: z.string().trim().max(2000).nullable().optional(),
  value_number: z.coerce.number().nullable().optional(),
  value_boolean: z.boolean().nullable().optional(),
  value_enum: z.string().trim().max(200).nullable().optional(),
  unit: z.string().trim().max(40).nullable().optional(),
  source_note: z.string().trim().max(1000).nullable().optional(),
});

export const noteSchema = z.object({
  product_id: uuidSchema,
  body: z.string().trim().min(1).max(5000),
});

// ---------- Controlled status transitions ----------
export const lifecycleActionSchema = z.object({
  product_id: uuidSchema,
  status: z.enum(["draft", "active", "discontinued"]), // 'archived' → archiveProductAction
});

export const editorialStatusSchema = z.object({
  product_id: uuidSchema,
  status: z.enum([
    "not_started",
    "in_research",
    "draft",
    "in_review",
    "approved",
    "changes_requested",
    // published/archived go through publish/archive functions
  ]),
});

export const archiveProductSchema = z.object({
  product_id: uuidSchema,
  reason: z.string().trim().max(500).optional().or(z.literal("")),
});

// ---------- Users & roles ----------
export const roleActionSchema = z.object({
  user_id: uuidSchema,
  role_key: z.enum([
    "super_admin",
    "admin",
    "researcher",
    "editor",
    "reviewer",
    "analyst",
  ]),
});

// ---------- Settings ----------
export const settingUpdateSchema = z.object({
  key: z.string().trim().min(1).max(200),
  value: z.string().max(10000),
});

export const flagUpdateSchema = z.object({
  key: z.string().trim().min(1).max(200),
  enabled: z.boolean(),
});

// ---------- Audit filters ----------
export const auditQuerySchema = z.object({
  q: z.string().trim().max(200).default(""),
  actor: z.string().trim().max(200).optional().or(z.literal("")),
  operation: z.string().trim().max(200).optional().or(z.literal("")),
  target_type: z.string().trim().max(100).optional().or(z.literal("")),
  target_id: uuidSchema.optional().or(z.literal("")),
  from: z.string().optional().or(z.literal("")),
  to: z.string().optional().or(z.literal("")),
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(10).max(100).default(25),
});
export type AuditQuery = z.infer<typeof auditQuerySchema>;
