import type { Metadata } from "next";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { needArtwork } from "@/config/editorial-art";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { ProductGrid } from "@/components/products/product-grid";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import {
  getNeedBySlug,
  listNeedProducts,
  listCategoriesForNeed,
  listContentForNeed,
} from "@/lib/db/catalogue";
import { needPageContent } from "@/config/need-pages";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { ArrowRight, Lightbulb } from "lucide-react";

export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}

type Params = Promise<{ slug: string }>;

async function loadNeed(slug: string) {
  if (!isSupabaseConfigured()) return null;
  const db = await createPublicDbClient();
  if (!db) return null;
  const need = await getNeedBySlug(db, slug);
  if (!need) return null;
  const [products, categories, content] = await Promise.all([
    listNeedProducts(db, slug, { limit: 12 }),
    listCategoriesForNeed(db, slug, 6),
    listContentForNeed(db, slug, 6),
  ]);
  return { need, products, categories, content };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadNeed(slug);
  if (!data) return {};
  const editorial = needPageContent[slug];
  const thin = data.products.items.length === 0 && data.content.length === 0;
  return pageMetadata({
    title: data.need.name,
    description:
      editorial?.intro ??
      data.need.description ??
      `Dog products and guidance for ${data.need.name}.`,
    path: `/shop-by-need/${slug}`,
    // Thin need pages stay noindex until they carry real matched content.
    noIndex: thin,
  });
}

export default async function NeedDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const data = await loadNeed(slug);
  if (!data) notFound();
  const { need, products, categories, content } = data;
  const editorial = needPageContent[slug];

  const crumbs = [
    { name: "Home", url: absoluteUrl("/") },
    { name: "Shop by Need", url: absoluteUrl("/shop-by-need") },
    { name: need.name, url: absoluteUrl(`/shop-by-need/${slug}`) },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(crumbs)) }}
      />
      <Section className="pt-10">
        <Container>
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Shop by Need", href: "/shop-by-need" },
              { label: need.name },
            ]}
            className="mb-6"
          />
          <header className="max-w-3xl">
            <Badge variant="soft" className="mb-4">
              Customer need
            </Badge>
            <Heading level={1}>{need.name}</Heading>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              {editorial?.intro ?? need.description}
            </p>
          <EditorialBanner src={needArtwork(slug)} />
        </header>

          {/* Relevant considerations */}
          {editorial && editorial.considerations.length > 0 && (
            <div className="mt-12 max-w-3xl">
              <h2 className="flex items-center gap-2 text-xl font-black tracking-[-0.01em] text-charcoal">
                <Lightbulb className="size-5 text-honey" aria-hidden />
                What to consider
              </h2>
              <ul className="mt-4 space-y-3">
                {editorial.considerations.map((item) => (
                  <li key={item} className="flex gap-3 text-muted-foreground">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Matching products */}
          {products.items.length > 0 && (
            <div className="mt-14">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-black tracking-[-0.015em] text-charcoal">
                    Products that fit this need
                  </h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {products.items.length} researched {products.items.length === 1 ? "product" : "products"}
                  </p>
                </div>
                <Link
                  href={`/products?need=${slug}`}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                >
                  See all <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
              <div className="mt-8">
                <ProductGrid products={products.items} prices={products.prices} />
              </div>
            </div>
          )}

          {/* Related categories */}
          {categories.length > 0 && (
            <div className="mt-14">
              <h2 className="text-xl font-black tracking-[-0.01em] text-charcoal">Related categories</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/dogs/${c.slug}`}
                    className="group rounded-[var(--radius-card)] border border-border bg-white p-5 transition-shadow hover:shadow-[var(--shadow-popover)]"
                  >
                    <h3 className="font-bold text-charcoal group-hover:text-primary">{c.name}</h3>
                    {c.description && (
                      <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                        {c.description}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Related educational content */}
          {content.length > 0 && (
            <div className="mt-14">
              <h2 className="text-xl font-black tracking-[-0.01em] text-charcoal">Related reading</h2>
              <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                {content.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={c.href!}
                      className="group block h-full rounded-[var(--radius-card)] border border-border bg-white p-5 transition-shadow hover:shadow-[var(--shadow-popover)]"
                    >
                      <span className="text-xs font-bold uppercase tracking-wide text-primary">
                        {c.kind?.replace(/_/g, " ")}
                      </span>
                      <span className="mt-1 block font-bold text-charcoal group-hover:text-primary">
                        {c.title}
                      </span>
                      {c.excerpt && (
                        <span className="mt-1 block text-sm text-muted-foreground">
                          {c.excerpt}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Container>
      </Section>
    </>
  );
}
