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
  return {
    title: name.replace(/\b\w/g, (c) => c.toUpperCase()),
    description: `Shop ${name} from Milo's Pet World — curated, fast-shipping picks.`,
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

  return (
    <Section>
      <Container>
        <Breadcrumb
          items={[
            { label: "Store", href: "/store" },
            { label: category?.name ?? slug.replace(/-/g, " ") },
          ]}
        />
        <Heading level={1} variant="title" className="mb-6 mt-4 capitalize">
          {category?.name ?? slug.replace(/-/g, " ")}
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
