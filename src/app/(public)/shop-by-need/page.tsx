import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/empty-state";
import { pageMetadata } from "@/lib/seo";
import { createDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { listNeedsWithCounts, type NeedWithCount } from "@/lib/db/catalogue";
import { Target } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "Shop by Need",
  description:
    "Find dog products by the situation you're solving — new puppy, shedding, leash manners, travel and more. Researched picks, not endless aisles.",
  path: "/shop-by-need",
});

export default async function ShopByNeedPage() {
  let needs: NeedWithCount[] = [];
  if (isSupabaseConfigured()) {
    const db = await createDbClient();
    if (db) {
      try {
        needs = await listNeedsWithCounts(db);
      } catch {
        needs = [];
      }
    }
  }

  return (
    <Section className="pt-10 sm:pt-14">
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Shop by Need" },
          ]}
          className="mb-6"
        />
        <header className="max-w-2xl">
          <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-primary">
            <Target className="size-4" aria-hidden /> Dog needs
          </p>
          <Heading level={1} className="mt-2">
            Shop by need
          </Heading>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Tell us what you&apos;re solving and we&apos;ll show the products our research actually
            supports — with honest context on what matters and what doesn&apos;t.
          </p>
        </header>

        {needs.length === 0 ? (
          <div className="mt-12">
            <EmptyState
              title="Needs are being prepared"
              description="We're finishing editorial reviews for our customer-need guides. Check back soon."
            />
          </div>
        ) : (
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {needs.map((n) => (
              <Link
                key={n.slug}
                href={`/shop-by-need/${n.slug}`}
                className="group rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-popover)]"
              >
                <h2 className="text-lg font-bold text-charcoal group-hover:text-primary">
                  {n.name}
                </h2>
                {n.description && (
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {n.description}
                  </p>
                )}
                {n.product_count > 0 && (
                  <p className="mt-3 text-xs font-semibold text-primary">
                    {n.product_count} researched {n.product_count === 1 ? "product" : "products"}
                  </p>
                )}
              </Link>
            ))}
          </div>
        )}
      </Container>
    </Section>
  );
}
