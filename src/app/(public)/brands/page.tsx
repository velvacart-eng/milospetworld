import type { Metadata } from "next";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { pageArtwork } from "@/config/editorial-art";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/empty-state";
import { pageMetadata } from "@/lib/seo";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { listBrands } from "@/lib/db/catalogue";
import { ArrowRight } from "lucide-react";

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  title: "Brands",
  description:
    "Brands with products researched and reviewed on Milo's Pet World. We evaluate products, not sponsorships — no brand pays for placement.",
  path: "/brands",
});

export default async function BrandsPage() {
  let brands: Awaited<ReturnType<typeof listBrands>> | null = null;
  if (isSupabaseConfigured()) {
    const db = await createPublicDbClient();
    if (db) {
      try {
        brands = await listBrands(db, { perPage: 60 });
      } catch {
        brands = null;
      }
    }
  }

  return (
    <Section className="pt-10 sm:pt-14">
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Brands" },
          ]}
          className="mb-6"
        />
        <header className="max-w-2xl">
          <Heading level={1}>Brands we research</Heading>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            We evaluate individual products on evidence — safety records, build quality, verified
            owner feedback and honest value. Being listed here means our research covers the
            brand&apos;s products; it does not imply partnership or endorsement.
          </p>
          <EditorialBanner src={pageArtwork.brands} />
        </header>

        {!brands || brands.items.length === 0 ? (
          <div className="mt-12">
            <EmptyState
              title="Brands are being prepared"
              description="We're completing our first round of brand-level research. Product reviews are already live in the catalogue."
              actionHref="/products"
              actionLabel="Browse products"
            />
          </div>
        ) : (
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {brands.items.map((b) => (
              <Link
                key={b.id}
                href={`/brands/${b.slug}`}
                className="group flex h-full flex-col rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-popover)]"
              >
                <h2 className="text-lg font-bold text-charcoal group-hover:text-primary">
                  {b.name}
                </h2>
                {b.description && (
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {b.description}
                  </p>
                )}
                <p className="mt-auto pt-4 text-sm font-semibold text-primary">
                  {b.product_count}{" "}
                  {b.product_count === 1 ? "researched product" : "researched products"}
                  <ArrowRight className="ml-1 inline size-4" aria-hidden />
                </p>
              </Link>
            ))}
          </div>
        )}
      </Container>
    </Section>
  );
}
