import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { dogCategories, siteConfig } from "@/config/site";
import { pageMetadata } from "@/lib/seo";
import { createDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { listNeedsWithCounts, listRecentlyReviewed } from "@/lib/db/catalogue";
import { ProductGrid } from "@/components/products/product-grid";
import {
  BedDouble,
  Cpu,
  Dog,
  Footprints,
  GraduationCap,
  Puzzle,
  Scissors,
  Target,
  Utensils,
  type LucideIcon,
} from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "Dog Product Categories",
  description: `Browse all dog product categories on ${siteConfig.name} — training, toys, grooming, feeding, travel, smart tech and comfort, each researched to the same evidence standard.`,
  path: "/dogs",
});

const categoryIcons: Record<string, LucideIcon> = {
  training: GraduationCap,
  "toys-enrichment": Puzzle,
  grooming: Scissors,
  feeding: Utensils,
  "walking-travel": Footprints,
  "smart-tech": Cpu,
  "beds-comfort": BedDouble,
};

export default async function DogsPage() {
  let needs: Awaited<ReturnType<typeof listNeedsWithCounts>> = [];
  let recent: Awaited<ReturnType<typeof listRecentlyReviewed>> | null = null;
  if (isSupabaseConfigured()) {
    const db = await createDbClient();
    if (db) {
      try {
        [needs, recent] = await Promise.all([
          listNeedsWithCounts(db),
          listRecentlyReviewed(db, 6),
        ]);
      } catch {
        needs = [];
        recent = null;
      }
    }
  }
  const visibleNeeds = needs.filter((n) => n.product_count > 0 || n.description);

  return (
    <>
      <Container className="py-14">
        <header className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">Dogs</p>
          <Heading level={1} className="mt-2">
            Dog product categories
          </Heading>
          <p className="mt-4 text-lg text-muted-foreground">
            From training to travel gear — every dog category on Milo&apos;s Pet World is researched
            with the same standard: safety, suitability, durability and honest value.
          </p>
        </header>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {dogCategories.map((cat) => {
            const Icon = categoryIcons[cat.slug] ?? Dog;
            return (
              <Link
                key={cat.slug}
                href={cat.href}
                className="group rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-popover)]"
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-soft-green text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h2 className="mt-4 text-lg font-bold text-charcoal group-hover:text-primary">
                  {cat.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {cat.description}
                </p>
              </Link>
            );
          })}
        </div>
      </Container>

      {/* Shop by need (SPEC-04 §11) */}
      {visibleNeeds.length > 0 && (
        <Section className="pt-0">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 text-2xl font-bold text-charcoal">
                  <Target className="size-6 text-primary" aria-hidden />
                  Shop by need
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Start from your situation, not the product aisle.
                </p>
              </div>
              <Link
                href="/shop-by-need"
                className="text-sm font-semibold text-primary hover:underline"
              >
                View all needs →
              </Link>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleNeeds.slice(0, 6).map((n) => (
                <Link
                  key={n.slug}
                  href={`/shop-by-need/${n.slug}`}
                  className="group rounded-[var(--radius-card)] border border-border bg-white p-5 transition-shadow hover:shadow-[var(--shadow-popover)]"
                >
                  <h3 className="font-bold text-charcoal group-hover:text-primary">{n.name}</h3>
                  {n.description && (
                    <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                      {n.description}
                    </p>
                  )}
                  {n.product_count > 0 && (
                    <p className="mt-2 text-xs font-semibold text-primary">
                      {n.product_count} researched {n.product_count === 1 ? "product" : "products"}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </Container>
        </Section>
      )}

      {/* Recently reviewed products */}
      {recent && recent.items.length > 0 && (
        <Section className="bg-soft-green/50 pt-0">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-charcoal">Recently reviewed</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Our most recently assessed products.
                </p>
              </div>
              <Link
                href="/products?sort=reviewed"
                className="text-sm font-semibold text-primary hover:underline"
              >
                Browse the catalogue →
              </Link>
            </div>
            <div className="mt-8">
              <ProductGrid products={recent.items} prices={recent.prices} />
            </div>
          </Container>
        </Section>
      )}
    </>
  );
}
