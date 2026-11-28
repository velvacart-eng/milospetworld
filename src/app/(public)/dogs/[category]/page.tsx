import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ButtonLink } from "@/components/ui/button";
import { dogCategories, shopByNeeds } from "@/config/site";
import { categoryImages } from "@/config/assets";
import { licensedPhotosEnabled } from "@/lib/media";
import { categoryPageContent } from "@/config/category-pages";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import {
  listCategoryProducts,
  listCategoryBrands,
  listContentForCategory,
} from "@/lib/db/catalogue";
import { ProductGrid } from "@/components/products/product-grid";
import { CategoryTile } from "@/components/products/category-card";
import { AlertTriangle, ClipboardCheck, Lightbulb, ShieldCheck } from "lucide-react";

export const revalidate = 300;

export function generateStaticParams() {
  return dogCategories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const cat = dogCategories.find((c) => c.slug === category);
  if (!cat) return {};
  const content = categoryPageContent[cat.slug];
  return {
    title: `${cat.name} for Dogs`,
    description: content
      ? `${cat.description} — buying considerations, safety notes and honest research from ${"Milo's Pet World"}.`
      : cat.description,
    alternates: { canonical: absoluteUrl(cat.href) },
  };
}

export default async function DogCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const cat = dogCategories.find((c) => c.slug === category);
  if (!cat) notFound();
  const content = categoryPageContent[cat.slug];
  const relatedNeeds = shopByNeeds.filter((n) => n.href === cat.href);
  const relatedCats = (content?.relatedCategories ?? [])
    .map((slug) => dogCategories.find((c) => c.slug === slug))
    .filter((c): c is (typeof dogCategories)[number] => Boolean(c));

  // Database-driven discovery sections (SPEC-04 §10). All reads go through
  // public projection views; sections hide when there is no real data.
  let products: Awaited<ReturnType<typeof listCategoryProducts>> | null = null;
  let brands: Awaited<ReturnType<typeof listCategoryBrands>> = [];
  let guides: Awaited<ReturnType<typeof listContentForCategory>> = [];
  if (isSupabaseConfigured()) {
    const db = await createPublicDbClient();
    if (db) {
      try {
        [products, brands, guides] = await Promise.all([
          listCategoryProducts(db, cat.slug, { perPage: 12 }),
          listCategoryBrands(db, cat.slug, 8),
          listContentForCategory(db, cat.slug, 6),
        ]);
      } catch {
        products = null;
      }
    }
  }

  const crumbs = [
    { name: "Home", url: absoluteUrl("/") },
    { name: "Dogs", url: absoluteUrl("/dogs") },
    { name: cat.name, url: absoluteUrl(cat.href) },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(crumbs)) }}
      />

      {/* Category hero */}
      <section className="border-b border-border bg-gradient-to-b from-soft-green to-cream">
        <Container className="py-12 sm:py-16">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Dogs", href: "/dogs" },
              { label: cat.name },
            ]}
          />
          <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="max-w-3xl">
              <Badge variant="soft" className="mb-4">
                Dog category
              </Badge>
              <Heading level={1}>{cat.name}</Heading>
              <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
                {cat.description}
              </p>
              <div className="mt-6">
                <ButtonLink href="/tools/dog-product-finder" variant="outline" size="sm">
                  Find the right products for your dog
                </ButtonLink>
              </div>
            </div>
            {licensedPhotosEnabled() && categoryImages[cat.slug] && (
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-card)]">
                <Image
                  src={categoryImages[cat.slug]!}
                  alt={`${cat.name} — dog products and guides`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover"
                  priority
                />
              </div>
            )}
          </div>
        </Container>
      </section>

      <Section>
        <Container className="max-w-6xl">
          {content ? (
            <div className="space-y-12">
              {/* Original introduction */}
              <div>
                <h2 className="text-2xl font-black tracking-[-0.015em] text-charcoal">About this category</h2>
                <p className="mt-4 leading-relaxed text-muted-foreground">{content.intro}</p>
              </div>

              {/* Relevant customer needs */}
              {relatedNeeds.length > 0 && (
                <div>
                  <h2 className="text-2xl font-black tracking-[-0.015em] text-charcoal">Common needs we see</h2>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {relatedNeeds.map((need) => (
                      <Link
                        key={need.slug}
                        href={need.href}
                        className="rounded-full border border-border bg-white px-4 py-2 text-sm font-medium text-charcoal transition-colors hover:border-primary/40 hover:text-primary"
                      >
                        {need.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Buying considerations */}
              <div>
                <h2 className="flex items-center gap-2 text-2xl font-black tracking-[-0.015em] text-charcoal">
                  <Lightbulb className="size-6 text-honey" aria-hidden />
                  What we evaluate before recommending
                </h2>
                <ul className="mt-4 space-y-3">
                  {content.buyingConsiderations.map((item) => (
                    <li key={item} className="flex gap-3 text-muted-foreground">
                      <ClipboardCheck className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Safety considerations */}
              <div className="rounded-[var(--radius-card)] border border-honey/40 bg-honey-light p-6">
                <h2 className="flex items-center gap-2 text-xl font-black tracking-[-0.01em] text-charcoal">
                  <ShieldCheck className="size-5 text-honey" aria-hidden />
                  Safety considerations
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {content.safetyConsiderations.map((item) => (
                    <li key={item} className="flex gap-3 text-sm text-charcoal/85">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-honey" aria-hidden />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Featured product assessments render here once real,
                  editorially approved products exist (SPEC-04+). */}
            </div>
          ) : (
            <p className="text-muted-foreground">
              We&apos;re still developing the editorial content for this category.
            </p>
          )}
        </Container>
      </Section>

      {/* Researched products in this category (SPEC-04 §10) */}
      {products && products.page.total > 0 && (
        <Section>
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black tracking-[-0.015em] text-charcoal">
                  Researched {cat.name.toLowerCase()} products
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {products.page.total} {products.page.total === 1 ? "product has" : "products have"}{" "}
                  passed our editorial and safety review.
                </p>
              </div>
              <ButtonLink href={`/products?category=${cat.slug}`} variant="outline" size="sm">
                Filter &amp; sort all
              </ButtonLink>
            </div>
            <div className="mt-8">
              <ProductGrid products={products.items} prices={products.prices} />
            </div>
          </Container>
        </Section>
      )}

      {/* Brands with published products here */}
      {brands.length > 0 && (
        <Section className="pt-0">
          <Container className="max-w-6xl">
            <h2 className="text-xl font-black tracking-[-0.01em] text-charcoal">Brands in this category</h2>
            <div className="mt-5 flex flex-wrap gap-2">
              {brands.map((b) => (
                <Link
                  key={b.slug}
                  href={`/brands/${b.slug}`}
                  className="rounded-full border border-border bg-white px-4 py-2 text-sm font-medium text-charcoal transition-colors hover:border-primary/40 hover:text-primary"
                >
                  {b.name}
                  <span className="ml-1.5 text-xs text-muted-foreground">({b.product_count})</span>
                </Link>
              ))}
            </div>
          </Container>
        </Section>
      )}

      {/* Published guides linked to this category (SPEC-04 §10) */}
      {guides.length > 0 && (
        <Section className="pt-0">
          <Container className="max-w-6xl">
            <h2 className="text-xl font-black tracking-[-0.01em] text-charcoal">Related guides</h2>
            <ul className="mt-4 space-y-3">
              {guides.map((g) => (
                <li key={g.id}>
                  <Link
                    href={g.href!}
                    className="group block rounded-[var(--radius-card)] border border-border bg-white p-5 transition-shadow hover:shadow-[var(--shadow-popover)]"
                  >
                    <span className="text-xs font-bold uppercase tracking-wide text-primary">
                      {g.kind?.replace(/_/g, " ")}
                    </span>
                    <span className="mt-1 block font-bold text-charcoal group-hover:text-primary">
                      {g.title}
                    </span>
                    {g.excerpt && (
                      <span className="mt-1 block text-sm text-muted-foreground">{g.excerpt}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      )}

      {/* Static related guides fallback — hidden until real published guides exist */}
      {content?.relatedGuides && content.relatedGuides.length > 0 && (
        <Section className="pt-0">
          <Container className="max-w-6xl">
            <h2 className="text-xl font-black tracking-[-0.01em] text-charcoal">Related guides</h2>
            <ul className="mt-4 space-y-2">
              {content.relatedGuides.map((guide) => (
                <li key={guide.href}>
                  <Link href={guide.href} className="font-semibold text-primary hover:underline">
                    {guide.title}
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      )}

      {/* Related categories */}
      {relatedCats.length > 0 && (
        <Section className="bg-white pt-0">
          <Container className="max-w-6xl">
            <h2 className="text-xl font-black tracking-[-0.01em] text-charcoal">Related categories</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {relatedCats.map((rel) => (
                <CategoryTile
                  key={rel.slug}
                  slug={rel.slug}
                  name={rel.name}
                  href={rel.href}
                />
              ))}
            </div>
            <div className="mt-8">
              <ButtonLink href="/how-we-research" variant="outline" size="sm">
                How our research works
              </ButtonLink>
            </div>
          </Container>
        </Section>
      )}
    </>
  );
}
