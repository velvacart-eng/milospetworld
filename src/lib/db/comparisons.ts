import type { DbClient } from "./client";

/** Public comparison projections (migration 0026) — published only. */

export interface PublicComparison {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  pet_type_id: string | null;
  primary_category_id: string | null;
  primary_category_slug: string | null;
  primary_category_name: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicComparisonProduct {
  comparison_id: string;
  product_id: string;
  sort_order: number;
  note: string | null;
  slug: string | null;
  name: string | null;
  product_type: string | null;
  short_description: string | null;
  summary: string | null;
  primary_category_name: string | null;
  brand_name: string | null;
  brand_slug: string | null;
  image_bucket: string | null;
  image_path: string | null;
  image_alt: string | null;
  editorial_score: number | null;
  last_reviewed_at: string | null;
}

export interface PublicComparisonCriterion {
  id: string;
  comparison_id: string;
  criterion_key: string;
  name: string;
  description: string | null;
  weight_pct: number;
  sort_order: number;
}

export interface PublicComparisonResult {
  id: string;
  comparison_id: string;
  product_id: string;
  criterion_id: string;
  verdict: string | null;
  score: number | null;
  rationale: string | null;
  assessed_at: string | null;
}

export async function listPublicComparisons(db: DbClient): Promise<PublicComparison[]> {
  const { data, error } = await db
    .from("public_comparisons" as never)
    .select("*")
    .order("published_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as PublicComparison[];
}

export async function getPublicComparison(
  db: DbClient,
  slug: string,
): Promise<{
  comparison: PublicComparison;
  products: PublicComparisonProduct[];
  criteria: PublicComparisonCriterion[];
  results: PublicComparisonResult[];
} | null> {
  const { data: comp, error } = await db
    .from("public_comparisons" as never)
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  if (!comp) return null;
  const comparison = comp as unknown as PublicComparison;
  const [products, criteria, results] = await Promise.all([
    db.from("public_comparison_products" as never).select("*").eq("comparison_id", comparison.id).order("sort_order"),
    db.from("public_comparison_criteria" as never).select("*").eq("comparison_id", comparison.id).order("sort_order"),
    db.from("public_comparison_results" as never).select("*").eq("comparison_id", comparison.id),
  ]);
  if (products.error) throw products.error;
  if (criteria.error) throw criteria.error;
  if (results.error) throw results.error;
  return {
    comparison,
    products: (products.data ?? []) as unknown as PublicComparisonProduct[],
    criteria: (criteria.data ?? []) as unknown as PublicComparisonCriterion[],
    results: (results.data ?? []) as unknown as PublicComparisonResult[],
  };
}
