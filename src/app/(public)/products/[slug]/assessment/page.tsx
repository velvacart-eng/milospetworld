import type { Metadata } from "next";
import { ProductArtwork } from "@/components/products/product-artwork";
import { publicStorageUrl } from "@/lib/media";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Badge } from "@/components/ui/badge";
import {
  AssessmentBody,
  AssessmentCitations,
  ScoreBreakdown,
} from "@/components/products/assessment";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { getCatalogueProduct } from "@/lib/db/catalogue";
import {
  getPublicAssessmentForProduct,
  listAssessmentCitations,
  listScoreBreakdown,
} from "@/lib/db/assessments";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}

type Params = Promise<{ slug: string }>;

async function load(slug: string) {
  if (!isSupabaseConfigured()) return null;
  const db = await createPublicDbClient();
  if (!db) return null;
  const product = await getCatalogueProduct(db, slug);
  if (!product?.id) return null;
  const assessment = await getPublicAssessmentForProduct(db, product.id);
  // No published assessment → no page. Drafts and gated content never render.
  if (!assessment) return null;
  const [citations, scores] = await Promise.all([
    listAssessmentCitations(db, product.id, assessment.version_id),
    listScoreBreakdown(db, product.id),
  ]);
  return { product, assessment, citations, scores };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) return {};
  const { product, assessment } = data;
  return pageMetadata({
    title: `${product.name ?? "Product"} assessment`,
    description:
      assessment.assessment_summary ??
      assessment.excerpt ??
      `Editorial assessment of ${product.name} — evidence, scores and trade-offs from ${"Milo's Pet World"}.`,
    path: `/products/${slug}/assessment`,
  });
}

export default async function ProductAssessmentPage({ params }: { params: Params }) {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) notFound();
  const { product, assessment, citations, scores } = data;

  const updated = assessment.last_substantive_update_at ?? assessment.first_published_at;
  const confidence =
    assessment.evidence_confidence === "limited"
      ? "Limited evidence base"
      : assessment.evidence_confidence === "moderate"
        ? "Moderate evidence base"
        : assessment.evidence_confidence === "strong"
          ? "Strong evidence base"
          : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: assessment.title ?? `${product.name} assessment`,
            ...(assessment.excerpt ? { description: assessment.excerpt } : {}),
            ...(updated ? { dateModified: updated } : {}),
            mainEntityOfPage: absoluteUrl(`/products/${slug}/assessment`),
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
              {
                "@type": "ListItem",
                position: 2,
                name: "Products",
                item: absoluteUrl("/products"),
              },
              {
                "@type": "ListItem",
                position: 3,
                name: product.name ?? "Product",
                item: absoluteUrl(`/products/${slug}`),
              },
              {
                "@type": "ListItem",
                position: 4,
                name: "Assessment",
                item: absoluteUrl(`/products/${slug}/assessment`),
              },
            ],
          }),
        }}
      />

      <Section className="pt-10">
        <Container>
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Products", href: "/products" },
              { label: product.name ?? "Product", href: `/products/${slug}` },
              { label: "Assessment" },
            ]}
            className="mb-6"
          />

          <article className="mx-auto max-w-6xl">
            <header>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                Product assessment
              </p>
              <Heading level={1} className="mt-3">
                {assessment.title ?? `${product.name} assessment`}
              </Heading>
              {assessment.excerpt && (
                <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
                  {assessment.excerpt}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {assessment.verdict && (
                  <Badge
                    variant={
                      assessment.verdict === "recommended"
                        ? "primary"
                        : assessment.verdict === "recommended_with_caveats"
                          ? "honey"
                          : "outline"
                    }
                  >
                    {assessment.verdict === "recommended"
                      ? "Recommended"
                      : assessment.verdict === "recommended_with_caveats"
                        ? "Recommended with caveats"
                        : assessment.verdict === "not_recommended"
                          ? "Not recommended"
                          : assessment.verdict.replace(/_/g, " ")}
                  </Badge>
                )}
                {confidence && <Badge variant="soft">{confidence}</Badge>}
                {assessment.version_number !== null && (
                  <Badge variant="outline">Editorial version {assessment.version_number}</Badge>
                )}
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                {updated &&
                  `Updated ${new Date(updated).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`}
                {" · Independent editorial assessment — not a paid placement or customer rating."}
              </p>
            </header>
            <div className="relative mt-6 aspect-[2/1] w-full sm:aspect-[5/2] overflow-hidden rounded-[var(--radius-card)] bg-soft-green">
              <ProductArtwork
                product={{
                  slug,
                  name: product.name,
                  categorySlug: product.primary_category_slug,
                  productType: product.product_type,
                  imageUrl: publicStorageUrl(product.image_bucket, product.image_path),
                  imageAlt: product.image_alt,
                }}
                sizes="(min-width: 1200px) 1152px, 100vw"
              />
            </div>

            <div className="mt-8">
              <AssessmentBody assessment={assessment} />
            </div>
          </article>

          <div className="mx-auto mt-10 max-w-3xl space-y-8">
            <ScoreBreakdown rows={scores} />
            <AssessmentCitations citations={citations} />
            <p className="text-sm text-muted-foreground">
              <Link href={`/products/${slug}`} className="font-bold text-primary hover:underline">
                ← Back to {product.name}
              </Link>
              {" · "}
              <Link href="/editorial-policy" className="font-bold text-primary hover:underline">
                How we assess products
              </Link>
            </p>
          </div>
        </Container>
      </Section>
    </>
  );
}
