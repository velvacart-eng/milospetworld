import type { Metadata } from "next";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { pageArtwork } from "@/config/editorial-art";
import { GraduationCap } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ProductGrid } from "@/components/products/product-grid";
import { createPublicDbClient } from "@/lib/db/client";
import { listCatalogueProducts, parseCatalogueQuery } from "@/lib/db/catalogue";
import { pageMetadata } from "@/lib/seo";
import { isSupabaseConfigured } from "@/lib/env";
import { absoluteUrl } from "@/lib/seo";
import Link from "next/link";

export const metadata: Metadata = pageMetadata({
  title: "Dog Training Programs",
  description:
    "Research-first reviews of online dog training programs — reward-based courses, academies, and apps compared on method, format, and value.",
  path: "/training",
});

export const revalidate = 300;

export default async function TrainingPage() {
  const parsed = parseCatalogueQuery({ category: "training", type: "digital", per_page: "48" });
  let result: Awaited<ReturnType<typeof listCatalogueProducts>> | null = null;
  let failed = false;
  const db = isSupabaseConfigured() ? await createPublicDbClient() : null;
  if (db) {
    try {
      result = await listCatalogueProducts(db, parsed);
    } catch {
      failed = true;
    }
  }
  const items = result?.page.items ?? [];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Dog Training Programs",
    description:
      "Research-first reviews of online dog training programs — reward-based courses, academies, and apps.",
    url: absoluteUrl("/training"),
  };

  return (
    <Section className="pt-10 sm:pt-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Dog Training" },
          ]}
          className="mb-6"
        />
        <header className="max-w-3xl">
          <Heading level={1}>Dog training programs</Heading>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            We review online dog training programs the way we review everything else — checking
            the actual methods, the real pricing, and the fine print. Every program listed here
            uses reward-based, force-free methods; programs built on dominance or aversive
            techniques don&apos;t make our shortlist.
          </p>
          <EditorialBanner src={pageArtwork.training} />
        </header>

        <div className="mt-12">
          {failed ? (
            <ErrorState
              title="Training hub unavailable"
              description="We couldn't load the program list right now. Please try again in a moment."
            />
          ) : items.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="Training reviews launching soon"
              description="We're completing editorial reviews of dog training programs — including online courses, academies, and apps. Each will get a full assessment before it appears here."
              actionHref="/guides"
              actionLabel="Read our dog care guides"
            />
          ) : (
            <ProductGrid products={items} prices={result!.prices} />
          )}
        </div>

        <div className="mt-14 grid gap-4 rounded-[var(--radius-card)] border border-border bg-white p-6 sm:grid-cols-3">
          <div>
            <h2 className="font-bold text-charcoal">Reward-based only</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Programs using dominance, alpha, or aversive methods are excluded from our
              shortlist entirely — not just flagged.
            </p>
          </div>
          <div>
            <h2 className="font-bold text-charcoal">Honest trade-offs</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Price, format, coaching access, and scope are compared side-by-side — including
              where a cheaper option genuinely wins.
            </p>
          </div>
          <div>
            <h2 className="font-bold text-charcoal">Affiliate transparency</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              We may earn a commission on purchases — it never affects which programs we
              recommend.{" "}
              <Link href="/affiliate-disclosure" className="font-semibold text-primary underline">
                How we make money
              </Link>
            </p>
          </div>
        </div>
      </Container>
    </Section>
  );
}
