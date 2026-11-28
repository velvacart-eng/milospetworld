import type { Metadata } from "next";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { editorialArt, pageArtwork } from "@/config/editorial-art";
import Link from "next/link";
import Image from "next/image";
import { comparisonIllustration } from "@/config/illustration-index";
import { Scale } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight } from "lucide-react";
import { createPublicDbClient } from "@/lib/db/client";
import { listPublicComparisons, type PublicComparison } from "@/lib/db/comparisons";
import { pageMetadata } from "@/lib/seo";
import { isSupabaseConfigured } from "@/lib/env";
import { absoluteUrl } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Product Comparisons",
  description:
    "Head-to-head comparisons of dog products and training programs — weighted criteria, transparent verdicts, and honest trade-offs.",
  path: "/compare",
});

export const revalidate = 300;

function ComparisonCard({ c }: { c: PublicComparison }) {
  return (
    <Link href={`/compare/${c.slug}`} className="group block h-full">
      <Card className="flex h-full flex-col overflow-hidden transition-shadow group-hover:shadow-md">
        <div className="relative aspect-[2/1] overflow-hidden bg-soft-green">
          <Image
            src={comparisonIllustration(c.slug) ?? editorialArt.research}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 33vw"
            className="object-cover"
          />
        </div>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <CardTitle className="text-lg leading-snug">{c.title}</CardTitle>
            <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" aria-hidden />
          </div>
          {c.primary_category_name && <Badge variant="outline">{c.primary_category_name}</Badge>}
        </CardHeader>
        {c.summary && (
          <CardContent className="mt-auto">
            <p className="text-sm leading-relaxed text-muted-foreground">{c.summary}</p>
          </CardContent>
        )}
      </Card>
    </Link>
  );
}

export default async function ComparePage() {
  let comparisons: PublicComparison[] | null = null;
  let failed = false;
  const db = isSupabaseConfigured() ? await createPublicDbClient() : null;
  if (db) {
    try {
      comparisons = await listPublicComparisons(db);
    } catch {
      failed = true;
    }
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Product Comparisons",
    description:
      "Head-to-head comparisons of dog products and training programs with weighted criteria and transparent verdicts.",
    url: absoluteUrl("/compare"),
  };

  return (
    <Section className="pt-10 sm:pt-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Comparisons" },
          ]}
          className="mb-6"
        />
        <header className="max-w-3xl">
          <Heading level={1}>Product comparisons</Heading>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Head-to-head comparisons that show their work — weighted criteria,
            per-product verdicts, and the reasoning behind each call. We compare
            only products we&apos;ve assessed ourselves.
          </p>
          <EditorialBanner src={pageArtwork.compare} />
        </header>

        <div className="mt-12">
          {failed ? (
            <ErrorState
              title="Comparisons unavailable"
              description="We couldn't load comparisons right now. Please try again in a moment."
            />
          ) : !comparisons || comparisons.length === 0 ? (
            <EmptyState
              icon={Scale}
              title="Comparisons coming soon"
              description="We're preparing our first head-to-head comparisons of dog training programs and enrichment products. Each will show weighted criteria and honest trade-offs."
              actionHref="/products"
              actionLabel="Browse the product catalogue"
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {comparisons.map((c) => (
                <ComparisonCard key={c.id} c={c} />
              ))}
            </div>
          )}
        </div>
      </Container>
    </Section>
  );
}
