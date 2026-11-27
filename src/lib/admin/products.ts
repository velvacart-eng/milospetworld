import "server-only";
import { z } from "zod";
import type { DbClient } from "@/lib/db/client";
import { rangeFor, toPage, type Page, type PageQuery } from "@/lib/db/pagination";
import type { Database } from "@/types/database";

export type ProductRow = Database["public"]["Tables"]["products"]["Row"];
export type BrandRow = Database["public"]["Tables"]["brands"]["Row"];
export type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];
export type CustomerNeedRow = Database["public"]["Tables"]["customer_needs"]["Row"];
export type PetTypeRow = Database["public"]["Tables"]["pet_types"]["Row"];

// ------------------------------------------------------------------
// List query contract (SPEC-06 §7, §24)
// ------------------------------------------------------------------
export const productListQuerySchema = z.object({
  q: z.string().trim().max(200).default(""),
  lifecycle: z
    .enum(["draft", "active", "discontinued", "archived", "all"])
    .default("all"),
  editorial: z
    .enum([
      "not_started",
      "in_research",
      "draft",
      "in_review",
      "approved",
      "published",
      "changes_requested",
      "archived",
      "all",
    ])
    .default("all"),
  safety: z
    .enum(["not_started", "in_review", "cleared", "flagged", "blocked", "all"])
    .default("all"),
  research: z
    .enum(["not_started", "queued", "in_progress", "evidence_gathered", "complete", "all"])
    .default("all"),
  brand: z.string().uuid().optional().or(z.literal("")),
  category: z.string().uuid().optional().or(z.literal("")),
  sort: z
    .enum(["updated_desc", "updated_asc", "name_asc", "name_desc", "created_desc"])
    .default("updated_desc"),
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(10).max(100).default(25),
});
export type ProductListQuery = z.infer<typeof productListQuerySchema>;

const SORT_MAP: Record<ProductListQuery["sort"], { column: string; ascending: boolean }> = {
  updated_desc: { column: "updated_at", ascending: false },
  updated_asc: { column: "updated_at", ascending: true },
  name_asc: { column: "name", ascending: true },
  name_desc: { column: "name", ascending: false },
  created_desc: { column: "created_at", ascending: false },
};

export interface AdminProductListItem {
  id: string;
  slug: string;
  name: string;
  product_type: string;
  lifecycle_status: string;
  editorial_status: string;
  research_status: string;
  safety_review_status: string;
  updated_at: string;
  brand_name: string | null;
  category_names: string[];
}

/**
 * Server-side product list (SPEC-06 §7). Never loads the whole catalogue —
 * filters, sort and pagination are pushed into PostgREST. Category filter
 * resolves through product_categories in a second bounded query.
 */
export async function listAdminProducts(
  db: DbClient,
  raw: Record<string, string | string[] | undefined>,
): Promise<{ page: Page<AdminProductListItem>; query: ProductListQuery; error?: string }> {
  const parsed = productListQuerySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      page: toPage<AdminProductListItem>([], 0, { page: 1, perPage: 25 }),
      query: productListQuerySchema.parse({}),
      error: "Invalid query parameters.",
    };
  }
  const q = parsed.data;
  const pageQuery: PageQuery = { page: q.page, perPage: q.perPage };

  // Category filter: resolve matching product ids first (bounded).
  let categoryProductIds: string[] | null = null;
  if (q.category) {
    const { data: pcs } = await db
      .from("product_categories")
      .select("product_id")
      .eq("category_id", q.category)
      .limit(5000);
    categoryProductIds = (pcs ?? []).map((r) => r.product_id);
    if (categoryProductIds.length === 0) {
      return { page: toPage([], 0, pageQuery), query: q };
    }
  }

  let query = db
    .from("products")
    .select(
      "id, slug, name, product_type, lifecycle_status, editorial_status, research_status, safety_review_status, updated_at, brand_id, brands(name)",
      { count: "exact" },
    )
    .order(SORT_MAP[q.sort].column, { ascending: SORT_MAP[q.sort].ascending })
    .range(...rangeFor(pageQuery));

  if (q.q) {
    // Name/slug search; ilike is parameterized by PostgREST — no injection.
    query = query.or(`name.ilike.%${escapeLike(q.q)}%,slug.ilike.%${escapeLike(q.q)}%`);
  }
  if (q.lifecycle !== "all") query = query.eq("lifecycle_status", q.lifecycle);
  if (q.editorial !== "all") query = query.eq("editorial_status", q.editorial);
  if (q.safety !== "all") query = query.eq("safety_review_status", q.safety);
  if (q.research !== "all") query = query.eq("research_status", q.research);
  if (q.brand) query = query.eq("brand_id", q.brand);
  if (categoryProductIds) query = query.in("id", categoryProductIds);

  const { data, count, error } = await query;
  if (error) {
    return { page: toPage([], 0, pageQuery), query: q, error: error.message };
  }

  const rows = (data ?? []) as unknown as (Omit<AdminProductListItem, "category_names"> & {
    brands: { name: string } | null;
  })[];
  const ids = rows.map((r) => r.id);

  // Category names for the page slice only (bounded, no N+1).
  const catNames = new Map<string, string[]>();
  if (ids.length > 0) {
    const { data: pcs } = await db
      .from("product_categories")
      .select("product_id, is_primary, categories(name)")
      .in("product_id", ids);
    for (const pc of pcs ?? []) {
      const name = (pc.categories as unknown as { name: string } | null)?.name;
      if (!name) continue;
      const list = catNames.get(pc.product_id) ?? [];
      if (pc.is_primary) list.unshift(name);
      else list.push(name);
      catNames.set(pc.product_id, list);
    }
  }

  const items: AdminProductListItem[] = rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    product_type: r.product_type,
    lifecycle_status: r.lifecycle_status,
    editorial_status: r.editorial_status,
    research_status: r.research_status,
    safety_review_status: r.safety_review_status,
    updated_at: r.updated_at,
    brand_name: r.brands?.name ?? null,
    category_names: catNames.get(r.id) ?? [],
  }));

  return { page: toPage(items, count ?? 0, pageQuery), query: q };
}

function escapeLike(s: string): string {
  return s.replace(/[%_\\]/g, (c) => `\\${c}`);
}

// ------------------------------------------------------------------
// Reference data for filters/forms
// ------------------------------------------------------------------
export async function listAdminReferenceData(db: DbClient) {
  const [brands, categories, needs, petTypes] = await Promise.all([
    db.from("brands").select("id, name, slug").order("name"),
    db
      .from("categories")
      .select("id, name, slug, parent_id, pet_type_id, sort_order, is_active")
      .order("sort_order"),
    db.from("customer_needs").select("id, name, slug, pet_type_id, sort_order, is_active").order("sort_order"),
    db.from("pet_types").select("id, key, name, is_active, is_public").order("key"),
  ]);
  return {
    brands: brands.data ?? [],
    categories: categories.data ?? [],
    needs: needs.data ?? [],
    petTypes: petTypes.data ?? [],
  };
}

// ------------------------------------------------------------------
// Product detail — everything the editor tabs need, permission-scoped
// by RLS (queries simply return empty when the caller lacks access).
// ------------------------------------------------------------------
export async function getAdminProduct(db: DbClient, id: string) {
  const { data: product, error } = await db
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!product) return null;

  const pid = product.id;
  const [
    categories,
    needs,
    identifiers,
    variants,
    features,
    specs,
    attrValues,
    relationships,
    notes,
    media,
    offers,
    evidence,
    tasks,
    claims,
    flags,
    reviews,
    assessments,
    contentLinks,
    audit,
  ] = await Promise.all([
    db.from("product_categories").select("category_id, is_primary, categories(name, slug)").eq("product_id", pid),
    db.from("product_customer_needs").select("customer_need_id, customer_needs(name, slug)").eq("product_id", pid),
    db.from("product_identifiers").select("*").eq("product_id", pid).order("created_at"),
    db.from("product_variants").select("*").eq("product_id", pid).order("sort_order"),
    db.from("product_features").select("*").eq("product_id", pid),
    db.from("product_specifications").select("*").eq("product_id", pid),
    db.from("product_attribute_values").select("*, attribute_definitions(key, name)").eq("product_id", pid),
    db.from("product_relationships").select("*").eq("product_id", pid),
    db.from("product_internal_notes").select("*").eq("product_id", pid).order("created_at", { ascending: false }).limit(20),
    db.from("product_media").select("*").eq("product_id", pid).order("sort_order"),
    db.from("product_offers").select("*, merchants(name), affiliate_programs(name), markets(code)").eq("product_id", pid),
    db.from("evidence_items").select("id, evidence_type, reliability_class, collected_at, notes, source_documents(title)").eq("product_id", pid).limit(50),
    db.from("research_tasks").select("id, task_type, status, priority, due_at, outcome").eq("product_id", pid).order("created_at", { ascending: false }).limit(20),
    db.from("product_claims").select("id, claim_text, claim_category, claim_status, confidence, reviewed_at").eq("product_id", pid).limit(50),
    db.from("product_safety_flags").select("*").eq("product_id", pid).order("created_at", { ascending: false }),
    db.from("product_safety_reviews").select("*").eq("product_id", pid).order("reviewed_at", { ascending: false }),
    db.from("editorial_assessments").select("id, status, overall_score, evidence_sufficient, assessed_at, notes, rubric_id").eq("product_id", pid).order("created_at", { ascending: false }).limit(10),
    db.from("content_products").select("content_version_id, role, content_versions(content_items(title, slug, kind))").eq("product_id", pid),
    db.from("audit_events").select("id, operation, actor_label, changes, created_at").eq("target_type", "product").eq("target_id", pid).order("created_at", { ascending: false }).limit(30),
  ]);

  return {
    product,
    categories: categories.data ?? [],
    needs: needs.data ?? [],
    identifiers: identifiers.data ?? [],
    variants: variants.data ?? [],
    features: features.data ?? [],
    specs: specs.data ?? [],
    attrValues: attrValues.data ?? [],
    relationships: relationships.data ?? [],
    notes: notes.data ?? [],
    media: media.data ?? [],
    offers: offers.data ?? [],
    evidence: evidence.data ?? [],
    tasks: tasks.data ?? [],
    claims: claims.data ?? [],
    flags: flags.data ?? [],
    reviews: reviews.data ?? [],
    assessments: assessments.data ?? [],
    contentLinks: contentLinks.data ?? [],
    audit: audit.data ?? [],
  };
}
