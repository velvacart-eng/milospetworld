import type { Metadata } from "next";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { pageArtwork } from "@/config/editorial-art";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ProductGrid } from "@/components/products/product-grid";
import { FilteredPagination } from "@/components/products/filtered-pagination";
import { CatalogueFilters, SortSelect } from "@/components/products/catalogue-filters";
import { ProductCardSkeleton } from "@/components/ui/skeleton";
import { createPublicDbClient } from "@/lib/db/client";
import {
  parseCatalogueQuery,
  listCatalogueProducts,
  catalogueQueryString,
} from "@/lib/db/catalogue";
import { pageMetadata, absoluteUrl } from "@/lib/seo";
import { isSupabaseConfigured } from "@/lib/env";
import { PackageSearch } from "lucide-react";

export const revalidate = 300;

const BASE_METADATA: Metadata = pageMetadata({
  title: "Product Catalogue",
  description:
    "Browse researched dog products — every listing links to a full editorial assessment with verified prices and safety review.",
  path: "/products",
});

/**
 * Filtered/sorted/paginated catalogue URLs are never indexed — the canonical
 * stays /products and arbitrary combinations get noindex (SPEC-04 §20).
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const params = await searchParams;
  const hasParams = Object.values(params).some((v) => v !== undefined);
  if (!hasParams) return BASE_METADATA;
  return { ...BASE_METADATA, robots: { index: false, follow: true } };
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function hasActiveFilters(parsed: ReturnType<typeof parseCatalogueQuery>) {
  const { filters, attrs } = parsed;
  return Boolean(
    filters.q || filters.category || filters.brand || filters.type ||
    filters.need || filters.market || filters.price_min !== undefined ||
    filters.price_max !== undefined || Object.keys(attrs).length,
  );
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const parsed = parseCatalogueQuery(params);
  const { filters, attrs } = parsed;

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

  const totalPages = result ? Math.ceil(result.page.total / result.page.perPage) : 0;
  const hrefFor = (page: number) =>
    `/products${catalogueQueryString(filters, attrs, { page })}`;

  // ItemList markup — tells crawlers this is a catalogue page, not a thin
  // links dump; positions reflect the real pagination offset
  const itemListLd = result && result.page.items.length
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Product Catalogue",
        numberOfItems: result.page.total,
        itemListElement: result.page.items.slice(0, 24).map((p, i) => ({
          "@type": "ListItem",
          position: (result.page.page - 1) * result.page.perPage + i + 1,
          name: p.name,
          url: absoluteUrl(`/products/${p.slug}`),
        })),
      }
    : null;

  return (
    <Section className="pt-10 sm:pt-14">
      <Container>
        {itemListLd && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />
        )}
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Product Catalogue" },
          ]}
          className="mb-6"
        />
        <header>
          <Heading level={1}>Product catalogue</Heading>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Every product here has passed our editorial and safety review before it can appear.
            Prices are shown only when a merchant offer is verified — and we never invent ratings
            or discounts.
          </p>
        </header>
        <EditorialBanner src={pageArtwork.products} />

        <div className="mt-10 flex gap-8">
          <Suspense
            fallback={
              <aside className="hidden w-64 shrink-0 lg:block" aria-hidden>
                <div className="rounded-[var(--radius-card)] border border-border bg-white p-5">
                  <ProductCardSkeleton />
                </div>
              </aside>
            }
          >
            {result ? (
              <CatalogueFilters
                facets={result.facets}
                filters={filters}
                attrs={attrs}
                resultCount={result.page.total}
              />
            ) : null}
          </Suspense>

          <div className="min-w-0 flex-1">
            {failed ? (
              <ErrorState
                title="Catalogue unavailable"
                description="We couldn't load products right now. Please try again in a moment."
              />
            ) : !result ? (
              <EmptyState
                icon={PackageSearch}
                title="Catalogue launching soon"
                description="Our product catalogue is almost ready. Check back shortly for researched dog product recommendations."
              />
            ) : result.page.total === 0 ? (
              <EmptyState
                title={hasActiveFilters(parsed) ? "No products match your filters" : "No products published yet"}
                description={
                  hasActiveFilters(parsed)
                    ? "Try removing a filter or broadening your search."
                    : "We're still completing editorial reviews. New researched products will appear here first — meanwhile, browse categories and guides."
                }
                actionHref={hasActiveFilters(parsed) ? "/products" : "/dogs"}
                actionLabel={hasActiveFilters(parsed) ? "Clear all filters" : "Browse dog categories"}
              />
            ) : (
              <>
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm text-muted-foreground" aria-live="polite">
                    <strong className="text-charcoal">{result.page.total}</strong>{" "}
                    {result.page.total === 1 ? "product" : "products"}
                  </p>
                  <SortSelect filters={filters} attrs={attrs} />
                </div>
                <ProductGrid products={result.page.items} prices={result.prices} />
                <div className="mt-10">
                  <FilteredPagination
                    currentPage={result.page.page}
                    totalPages={totalPages}
                    hrefFor={hrefFor}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </Container>
    </Section>
  );
}
