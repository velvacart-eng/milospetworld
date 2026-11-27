import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Heading } from "@/components/ui/heading";
import { renderMarkdownBlocks } from "@/components/content/content-article";
import {
  parseAssessmentEntries,
  type AssessmentCitation,
  type AssessmentEntry,
  type PublicAssessment,
  type ScoreBreakdownRow,
} from "@/lib/db/assessments";

/**
 * SPEC-05 assessment presentation. Every section renders ONLY from published
 * projection data — no fabricated content. Sections with no data are omitted.
 */

const VERDICT_STYLES: Record<string, "primary" | "honey" | "outline" | "soft"> = {
  recommended: "primary",
  recommended_with_caveats: "honey",
  not_recommended: "outline",
};

function verdictLabel(verdict: string | null): string {
  switch (verdict) {
    case "recommended":
      return "Recommended";
    case "recommended_with_caveats":
      return "Recommended with caveats";
    case "not_recommended":
      return "Not recommended";
    default:
      return "Assessment published";
  }
}

function confidenceLabel(confidence: string | null): string | null {
  switch (confidence) {
    case "limited":
      return "Limited evidence base";
    case "moderate":
      return "Moderate evidence base";
    case "strong":
      return "Strong evidence base";
    default:
      return null;
  }
}

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function EntryList({
  title,
  entries,
  basisLabels = true,
}: {
  title: string;
  entries: AssessmentEntry[];
  basisLabels?: boolean;
}) {
  if (entries.length === 0) return null;
  return (
    <div>
      <h3 className="text-base font-bold text-charcoal">{title}</h3>
      <ul className="mt-3 space-y-3">
        {entries.map((e, i) => (
          <li key={i} className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
            <span
              className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
              aria-hidden
            />
            <span>
              {e.text}
              {basisLabels && e.basis === "interpretation" && (
                <span className="ml-2 align-middle">
                  <Badge variant="outline">Editorial judgement</Badge>
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Compact assessment summary for the product detail page. */
export function AssessmentSummaryCard({
  assessment,
  productSlug,
  productName,
}: {
  assessment: PublicAssessment;
  productSlug: string;
  productName: string | null;
}) {
  const benefits = parseAssessmentEntries(assessment.key_benefits).slice(0, 3);
  const confidence = confidenceLabel(assessment.evidence_confidence);
  return (
    <div className="mt-6 rounded-[var(--radius-card)] border border-border bg-white p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wide text-primary">
          Assessment highlights
        </h2>
        <Badge variant={VERDICT_STYLES[assessment.verdict ?? ""] ?? "soft"}>
          {verdictLabel(assessment.verdict)}
        </Badge>
      </div>
      {assessment.assessment_summary && (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {assessment.assessment_summary}
        </p>
      )}
      {benefits.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {benefits.map((b, i) => (
            <li key={i} className="flex gap-2 text-sm text-charcoal">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
              {b.text}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {confidence ?? "Published assessment"}
          {assessment.last_substantive_update_at &&
            ` · Updated ${formatDate(assessment.last_substantive_update_at)}`}
        </p>
        <Link
          href={`/products/${productSlug}/assessment`}
          className="text-sm font-bold text-primary hover:underline"
        >
          Read the full assessment{productName ? ` of ${productName}` : ""} →
        </Link>
      </div>
    </div>
  );
}

/** Per-criterion score bars. Render only when rows exist (evidence gate). */
export function ScoreBreakdown({ rows }: { rows: ScoreBreakdownRow[] }) {
  if (rows.length === 0) return null;
  const assessedAt = rows.find((r) => r.assessed_at)?.assessed_at ?? null;
  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-white p-6">
      <h2 className="text-lg font-bold text-charcoal">Score breakdown</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Our editorial scoring across weighted criteria — not a customer rating.
        {assessedAt && ` Assessed ${formatDate(assessedAt)}.`}
      </p>
      <ul className="mt-5 space-y-4">
        {rows.map((r, i) => {
          const score = r.score !== null ? Number(r.score) : null;
          const pct = score !== null ? Math.max(0, Math.min(100, (score / 10) * 100)) : 0;
          return (
            <li key={r.assessment_id ?? i}>
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span className="font-medium text-charcoal">
                  {r.criterion_name ?? r.criterion_key}
                  {r.weight_pct !== null && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {Number(r.weight_pct)}% weight
                    </span>
                  )}
                </span>
                <span className="font-bold text-charcoal">
                  {score !== null ? `${score.toFixed(1)}/10` : "—"}
                </span>
              </div>
              <div
                className="mt-1.5 h-2 overflow-hidden rounded-full bg-soft-green"
                role="img"
                aria-label={`${r.criterion_name ?? "Criterion"}: ${score !== null ? `${score.toFixed(1)} out of 10` : "not scored"}`}
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Full structured assessment body for the dedicated assessment page. */
export function AssessmentBody({ assessment }: { assessment: PublicAssessment }) {
  const sections: { title: string; entries: AssessmentEntry[] }[] = [
    { title: "Key benefits", entries: parseAssessmentEntries(assessment.key_benefits) },
    { title: "Trade-offs", entries: parseAssessmentEntries(assessment.trade_offs) },
    { title: "Best suited for", entries: parseAssessmentEntries(assessment.best_suited_for) },
    {
      title: "Important considerations",
      entries: parseAssessmentEntries(assessment.important_considerations),
    },
  ].filter((s) => s.entries.length > 0);

  const confidence = confidenceLabel(assessment.evidence_confidence);

  return (
    <div className="space-y-10">
      {assessment.body_markdown && (
        <div>{renderMarkdownBlocks(assessment.body_markdown)}</div>
      )}

      {sections.length > 0 && (
        <div className="grid gap-8 rounded-[var(--radius-card)] border border-border bg-white p-6 sm:grid-cols-2">
          {sections.map((s) => (
            <EntryList key={s.title} title={s.title} entries={s.entries} />
          ))}
        </div>
      )}

      {(assessment.safety_notes || confidence) && (
        <div className="rounded-[var(--radius-card)] border border-honey/40 bg-honey-light/40 p-6">
          <h2 className="text-lg font-bold text-charcoal">Safety & evidence</h2>
          {assessment.safety_notes && (
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-charcoal/90">
              {assessment.safety_notes}
            </p>
          )}
          {confidence && (
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {confidence}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** Public citation references — labels and safe descriptors only. */
export function AssessmentCitations({ citations }: { citations: AssessmentCitation[] }) {
  if (citations.length === 0) return null;
  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-white p-6">
      <Heading level={2}>Sources &amp; evidence</Heading>
      <p className="mt-2 text-xs text-muted-foreground">
        Claims in this assessment are traceable to the references below.
      </p>
      <ol className="mt-5 space-y-4">
        {citations.map((c, i) => (
          <li key={c.citation_id ?? i} className="text-sm">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-bold text-primary">[{c.citation_label ?? i + 1}]</span>
              {c.source_name && <span className="font-semibold text-charcoal">{c.source_name}</span>}
              {c.source_type && (
                <Badge variant="outline">{c.source_type.replace(/_/g, " ")}</Badge>
              )}
            </div>
            {c.claim_text && (
              <p className="mt-1 text-muted-foreground">{c.claim_text}</p>
            )}
            {c.claim_category && (
              <p className="mt-0.5 text-xs uppercase tracking-wide text-muted-foreground">
                {c.claim_category.replace(/_/g, " ")}
                {c.claim_status ? ` · ${c.claim_status.replace(/_/g, " ")}` : ""}
              </p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
