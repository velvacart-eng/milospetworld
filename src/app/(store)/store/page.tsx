import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { StoreProductCard } from "@/components/store/product-card";
import { listStoreProducts, listStoreCategories } from "@/lib/store/catalogue";

export const metadata: Metadata = {
  title: "Shop Dog Products",
  description:
    "Curated dog products shipped fast from Milo's Pet World — tested picks for happy, healthy pups.",
};

export const revalidate = 300;

type SearchParams = Promise<{ category?: string }>;

export default async function ShopPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { category } = await searchParams;
  const [products, categories] = await Promise.all([
    listStoreProducts({ category, limit: 200 }),
    listStoreCategories(),
  ]);

  return (
    <Section>
      <Container>
        <Heading level={1} variant="title" className="mb-2">
          Milo&apos;s Store
        </Heading>
        <p className="mb-6 max-w-2xl text-muted-foreground">
          Products we actually recommend — fulfilled quickly and backed by our
          research. Every order ships directly to your door.
        </p>

        {categories.length > 1 && (
          <div className="mb-8 flex flex-wrap gap-2">
            <Link
              href="/store"
              className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
                !category
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-white hover:border-primary/40"
              }`}
            >
              All
            </Link>
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/store?category=${c.slug}`}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium capitalize ${
                  category === c.slug
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-white hover:border-primary/40"
                }`}
              >
                {c.name} ({c.count})
              </Link>
            ))}
          </div>
        )}

        {products.length === 0 ? (
          <div className="rounded-[var(--radius-card)] border border-border bg-white p-10 text-center text-muted-foreground">
            No products in this category yet — check back soon.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <StoreProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </Container>
    </Section>
  );
}
