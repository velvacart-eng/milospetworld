import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { StoreProductCard } from "@/components/store/product-card";
import { listStoreProducts, listStoreCategories } from "@/lib/store/catalogue";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const name = slug.replace(/-/g, " ");
  const title = name.replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    title: `${title} | Milo's Pet World Store`,
    description: `Shop ${name} from Milo's Pet World — curated, fast-shipping picks.`,
    alternates: {
      canonical: `https://shop.milospetworld.com/category/${slug}`,
    },
  };
}

export default async function StoreCategoryPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [products, categories] = await Promise.all([
    listStoreProducts({ category: slug, limit: 200 }),
    listStoreCategories(),
  ]);
  const category = categories.find((c) => c.slug === slug);
  if (!category && products.length === 0) notFound();

  const catName = category?.name ?? slug.replace(/-/g, " ");
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Store",
        item: "https://shop.milospetworld.com",
      },
      { "@type": "ListItem", position: 2, name: catName },
    ],
  };
  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: products.slice(0, 30).map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `https://shop.milospetworld.com/product/${p.slug}`,
      name: p.name,
    })),
  };

  return (
    <Section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }}
      />
      <Container>
        <Breadcrumb
          items={[
            { label: "Store", href: "/store" },
            { label: category?.name ?? slug.replace(/-/g, " ") },
          ]}
        />
        <Heading level={1} variant="title" className="mb-6 mt-4 capitalize">
          {catName}
        </Heading>
        {products.length === 0 ? (
          <p className="text-muted-foreground">No products here yet.</p>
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
