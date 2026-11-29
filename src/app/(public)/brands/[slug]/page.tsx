import type { Metadata } from "next";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { pageArtwork } from "@/config/editorial-art";
import { productIllustration } from "@/config/illustration-index";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { ProductGrid } from "@/components/products/product-grid";
import { FilteredPagination } from "@/components/products/filtered-pagination";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { getBrandBySlug, listBrandProducts } from "@/lib/db/catalogue";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { amazonBrandUrl } from "@/config/amazon-stores";
import { ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function loadBrand(slug: string, page: number) {
  if (!isSupabaseConfigured()) return null;
  const db = await createPublicDbClient();
  if (!db) return null;
  const brand = await getBrandBySlug(db, slug);
  if (!brand) return null;
  const products = await listBrandProducts(db, slug, { page, perPage: 12 });
  return { brand, products };
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const pageParam = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);
  const data = await loadBrand(slug, page);
  if (!data) return {};
  const { brand } = data;
  const thin = (brand.product_count ?? 0) === 0 && !brand.description;
  return pageMetadata({
    title: brand.name ?? "Brand",
    description:
      brand.description ??
      `Products researched and reviewed from ${brand.name} on ${"Milo's Pet World"}.`,
    path: `/brands/${slug}`,
    noIndex: thin || page > 1,
  });
}

export default async function BrandDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const pageParam = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);

  const data = await loadBrand(slug, page);
  if (!data) notFound();
  const { brand, products } = data;
  const amazonUrl = amazonBrandUrl(slug, brand.name);

  const crumbs = [
    { name: "Home", url: absoluteUrl("/") },
    { name: "Brands", url: absoluteUrl("/brands") },
    { name: brand.name ?? "Brand", url: absoluteUrl(`/brands/${slug}`) },
  ];
  const totalPages = Math.ceil(products.page.total / products.page.perPage);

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
              { label: "Brands", href: "/brands" },
              { label: brand.name ?? "Brand" },
            ]}
            className="mb-6"
          />
          <header>
            <Badge variant="soft" className="mb-4">
              Brand
            </Badge>
            <Heading level={1}>{brand.name}</Heading>
            {brand.description && (
              <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
                {brand.description}
              </p>
            )}
            <p className="mt-4 text-sm text-muted-foreground">
              {brand.product_count}{" "}
              {brand.product_count === 1 ? "product has" : "products have"} passed our editorial
              review. Listing a brand here reflects our research coverage — it does not imply a
              partnership or endorsement.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
              {brand.official_url && (
                <a
                  href={brand.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                >
                  Visit official website <ExternalLink className="size-3.5" aria-hidden />
                </a>
              )}
              {amazonUrl && (
                <a
                  href={amazonUrl}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                >
                  Shop {brand.name} on Amazon <ExternalLink className="size-3.5" aria-hidden />
                </a>
              )}
            </div>
        </header>
        <EditorialBanner src={productIllustration(products.items[0]?.slug) ?? pageArtwork.brands} />

          {products.items.length === 0 ? (
            <p className="mt-12 max-w-2xl rounded-[var(--radius-card)] border border-dashed border-border bg-white p-8 text-center text-sm text-muted-foreground">
              No published product reviews for this brand yet — check back as our research expands.
            </p>
          ) : (
            <>
              <div className="mt-12">
                <ProductGrid products={products.items} prices={products.prices} />
              </div>
              <div className="mt-10">
                <FilteredPagination
                  currentPage={products.page.page}
                  totalPages={totalPages}
                  hrefFor={(p) =>
                    p === 1 ? `/brands/${slug}` : `/brands/${slug}?page=${p}`
                  }
                />
              </div>
            </>
          )}
        </Container>
      </Section>
    </>
  );
}
