import "server-only";
import type { DbClient } from "./client";
import type { Database } from "@/types/database";

/**
 * Public product-assessment reads — SPEC-05.
 *
 * ONLY the security-barrier projection views created in migration 0020 are
 * queried here. Those views re-check every publication gate in SQL: the row
 * must be a published content_version carrying an approving review and a
 * live publication record, for a product that is published + active +
 * safety-cleared with no open critical flags. Draft edits can never appear,
 * commercial assessments are unreachable, and insufficient-evidence scores
 * are absent by construction.
 */

export type PublicAssessment =
  Database["public"]["Views"]["public_product_assessments"]["Row"];
export type AssessmentCitation =
  Database["public"]["Views"]["public_product_assessment_citations"]["Row"];
export type ScoreBreakdownRow =
  Database["public"]["Views"]["public_product_score_breakdown"]["Row"];

/** A structured list entry stored in the assessment profile jsonb columns. */
export interface AssessmentEntry {
  text: string;
  /** 'evidence' = citation-backed; 'interpretation' = labelled editorial judgement. */
  basis?: "evidence" | "interpretation" | string | null;
}

export function parseAssessmentEntries(value: unknown): AssessmentEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => {
      if (typeof v === "string") return { text: v };
      if (v && typeof v === "object" && typeof (v as AssessmentEntry).text === "string") {
        return v as AssessmentEntry;
      }
      return null;
    })
    .filter((v): v is AssessmentEntry => v !== null && v.text.trim().length > 0);
}

/**
 * The published assessment for a product, if one exists.
 * When several published assessments exist the most recently substantively
 * updated wins — matching the "latest complete" convention used for scores.
 */
export async function getPublicAssessmentForProduct(
  db: DbClient,
  productId: string,
): Promise<PublicAssessment | null> {
  const { data, error } = await db
    .from("public_product_assessments")
    .select("*")
    .eq("product_id", productId)
    .order("last_substantive_update_at", { ascending: false, nullsFirst: false })
    .order("first_published_at", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as PublicAssessment | null) ?? null;
}

/** Public-safe citation references for a published assessment version. */
export async function listAssessmentCitations(
  db: DbClient,
  productId: string,
  versionId?: string | null,
): Promise<AssessmentCitation[]> {
  let query = db
    .from("public_product_assessment_citations")
    .select("*")
    .eq("product_id", productId)
    .order("citation_label", { ascending: true });
  if (versionId) query = query.eq("version_id", versionId);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as AssessmentCitation[];
}

/**
 * Per-criterion score breakdown. Rows exist ONLY for the latest complete,
 * evidence-sufficient editorial assessment — insufficient evidence yields an
 * empty list and the UI must not render a numerical score.
 */
export async function listScoreBreakdown(
  db: DbClient,
  productId: string,
): Promise<ScoreBreakdownRow[]> {
  const { data, error } = await db
    .from("public_product_score_breakdown")
    .select("*")
    .eq("product_id", productId)
    .order("criterion_name", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ScoreBreakdownRow[];
}
