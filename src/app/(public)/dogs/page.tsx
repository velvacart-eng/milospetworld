import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { dogCategories, shopByNeeds, siteConfig } from "@/config/site";
import { categoryTileImages, brandAssets } from "@/config/assets";
import { pageMetadata } from "@/lib/seo";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { listNeedsWithCounts, listRecentlyReviewed } from "@/lib/db/catalogue";
import { ProductGrid } from "@/components/products/product-grid";
import { CategoryTile } from "@/components/products/category-card";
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

export const revalidate = 300;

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

/** need slug → category slug, derived from the static shopByNeeds hrefs. */
const needCategoryMap: Record<string, string> = {};
for (const n of shopByNeeds) {
  const m = /^\/dogs\/([a-z-]+)$/.exec(n.href);
  if (m) needCategoryMap[n.slug as string] = m[1]!;
}

export default async function DogsPage() {
  let needs: Awaited<ReturnType<typeof listNeedsWithCounts>> = [];
  let recent: Awaited<ReturnType<typeof listRecentlyReviewed>> | null = null;
  if (isSupabaseConfigured()) {
    const db = await createPublicDbClient();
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
      {/* Photo-led category banner */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- local brand asset */}
          <img
            src={brandAssets.heroDog}
            alt=""
            aria-hidden
            className="size-full object-cover object-[70%_center]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-cream via-cream/85 to-cream/20" />
        </div>
        <Container className="relative py-14 sm:py-20">
          <header className="max-w-xl">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">Dogs</p>
            <Heading level={1} className="mt-2">
              Dog product categories
            </Heading>
            <p className="mt-4 text-lg text-charcoal/80">
              From training to travel gear — every dog category on Milo&apos;s Pet World is researched
              with the same standard: safety, suitability, durability and honest value.
            </p>
          </header>
        </Container>
      </section>

      <Container className="py-12">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {dogCategories.map((cat) => {
            const Icon = categoryIcons[cat.slug] ?? Dog;
            return (
              <CategoryTile
                key={cat.slug}
                slug={cat.slug}
                name={cat.name}
                href={cat.href}
                icon={<Icon className="size-10 text-white/80" aria-hidden />}
              />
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
                <h2 className="flex items-center gap-2 text-2xl font-black tracking-[-0.015em] text-charcoal">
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
              {visibleNeeds.slice(0, 6).map((n) => {
                const tile = categoryTileImages[needCategoryMap[n.slug] ?? ""];
                return (
                <Link
                  key={n.slug}
                  href={`/shop-by-need/${n.slug}`}
                  className="group rounded-[var(--radius-card)] border border-border bg-white p-5 transition-shadow hover:shadow-[var(--shadow-popover)]"
                >
                  <div className="flex items-start gap-4">
                    {tile && (
                      <Image
                        src={tile}
                        alt=""
                        width={72}
                        height={35}
                        className="mt-0.5 w-16 shrink-0 rounded-md object-cover sm:w-[4.5rem]"
                      />
                    )}
                    <div className="min-w-0">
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
                    </div>
                  </div>
                </Link>
                );
              })}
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
                <h2 className="text-2xl font-black tracking-[-0.015em] text-charcoal">Recently reviewed</h2>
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
