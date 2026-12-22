import type { Metadata } from "next";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { editorialArt } from "@/config/editorial-art";
import Link from "next/link";
import { comparisonIllustration } from "@/config/illustration-index";
import { notFound } from "next/navigation";
import { Scale } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { ProductCard } from "@/components/products/product-card";
import { publicStorageUrl } from "@/lib/media";
import { createPublicDbClient } from "@/lib/db/client";
import { getPublicComparison } from "@/lib/db/comparisons";
import { pageMetadata } from "@/lib/seo";
import { isSupabaseConfigured } from "@/lib/env";
import { absoluteUrl } from "@/lib/seo";
import { GUIDE_CONTEXT } from "@/config/guide-context";
import { KeepExploring } from "@/components/content/keep-exploring";

export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}

type Params = Promise<{ slug: string }>;

async function load(slug: string) {
  if (!isSupabaseConfigured()) return null;
  const db = await createPublicDbClient();
  if (!db) return null;
  try {
    return await getPublicComparison(db, slug);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) return {};
  return pageMetadata({
    title: data.comparison.title,
    description: data.comparison.summary ?? `Comparison: ${data.comparison.title}`,
    path: `/compare/${slug}`,
  });
}

const VERDICT_STYLES: Record<string, string> = {
  winner: "bg-primary text-white",
  recommended: "bg-primary/10 text-primary",
  runner_up: "bg-honey/15 text-charcoal",
  neutral: "bg-soft-green text-muted-foreground",
  not_recommended: "bg-red-50 text-red-700",
};

function verdictLabel(v: string | null): string {
  if (!v) return "—";
  return v.replace(/_/g, " ");
}

export default async function ComparisonDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) notFound();
  const { comparison, products, criteria, results } = data;

  const resultFor = (productId: string, criterionId: string) =>
    results.find((r) => r.product_id === productId && r.criterion_id === criterionId);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: comparison.title,
    description: comparison.summary ?? undefined,
    datePublished: comparison.published_at ?? undefined,
    author: { "@type": "Organization", name: "Milo's Pet World" },
    mainEntityOfPage: absoluteUrl(`/compare/${slug}`),
  };

  return (
    <Section className="pt-10 sm:pt-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Comparisons", href: "/compare" },
            { label: comparison.title },
          ]}
          className="mb-6"
        />
        <header>
          <div className="flex items-center gap-2">
            <Scale className="size-5 text-primary" aria-hidden />
            {comparison.primary_category_name && (
              <Badge variant="outline">{comparison.primary_category_name}</Badge>
            )}
          </div>
          <Heading level={1} className="mt-3">{comparison.title}</Heading>
          {comparison.summary && (
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              {comparison.summary}
            </p>
          )}
        </header>
        <EditorialBanner src={comparisonIllustration(slug) ?? editorialArt.research} />

        {/* Product cards */}
        <div className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p) => (
            <div key={p.product_id}>
              {p.note && (
                <p className="mb-2 text-sm font-semibold text-primary">{p.note}</p>
              )}
              <ProductCard
                product={{
                  slug: p.slug ?? "",
                  name: p.name ?? "",
                  brand: p.brand_name ?? undefined,
                  category: p.primary_category_name ?? undefined,
                  categorySlug: comparison.primary_category_slug,
                  productType: (p.product_type as "physical" | "digital" | null) ?? undefined,
                  summary: p.short_description ?? p.summary ?? undefined,
                  imageUrl: publicStorageUrl(p.image_bucket, p.image_path),
                  imageAlt: p.image_alt ?? p.name ?? null,
                  editorialScore: p.editorial_score ?? undefined,
                  lastReviewedAt: p.last_reviewed_at ?? null,
                }}
              />
            </div>
          ))}
        </div>

        {/* Criteria matrix */}
        {criteria.length > 0 && products.length > 0 && (
          <div className="mt-16">
            <Heading level={2}>How they compare</Heading>
            <p className="mt-2 text-sm text-muted-foreground">
              Weighted criteria scored 0–10 per product. Verdicts reflect our
              editorial assessment — not paid placement.
            </p>
            <div className="mt-6 overflow-x-auto rounded-[var(--radius-card)] border border-border">
              <table className="w-full min-w-[640px] border-collapse bg-white text-sm">
                <thead>
                  <tr className="border-b border-border bg-soft-green text-left">
                    <th className="px-4 py-3 font-bold text-charcoal">Criterion</th>
                    {products.map((p) => (
                      <th key={p.product_id} className="px-4 py-3 font-bold text-charcoal">
                        {p.name}
                        {p.note && (
                          <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                            {p.note}
                          </span>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {criteria.map((c) => (
                    <tr key={c.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-3 align-top">
                        <p className="font-semibold text-charcoal">{c.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {c.weight_pct}% weight{c.description ? ` — ${c.description}` : ""}
                        </p>
                      </td>
                      {products.map((p) => {
                        const r = resultFor(p.product_id, c.id);
                        return (
                          <td key={p.product_id} className="px-4 py-3 align-top">
                            {r ? (
                              <>
                                <span
                                  className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${VERDICT_STYLES[r.verdict ?? ""] ?? "bg-soft-green text-muted-foreground"}`}
                                >
                                  {verdictLabel(r.verdict)}
                                </span>
                                {r.score !== null && (
                                  <span className="ml-2 font-bold text-charcoal">
                                    {Number(r.score).toFixed(1)}/10
                                  </span>
                                )}
                                {r.rationale && (
                                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                                    {r.rationale}
                                  </p>
                                )}
                              </>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {GUIDE_CONTEXT[slug] && <KeepExploring ctx={GUIDE_CONTEXT[slug]} />}

        <p className="mt-12 max-w-3xl text-sm text-muted-foreground">
          Comparisons are editorial content — we may earn affiliate commissions on
          linked products, which never influences verdicts.{" "}
          <Link href="/affiliate-disclosure" className="font-semibold text-primary underline">
            Learn how we make money
          </Link>
          . Last updated{" "}
          {new Date(comparison.updated_at).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
          .
        </p>
      </Container>
    </Section>
  );
}
