import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { AddToCart } from "@/components/store/add-to-cart";
import { ProductGallery } from "@/components/store/product-gallery";
import { getStoreProductBySlug } from "@/lib/store/catalogue";
import { StoreProductCard } from "@/components/store/product-card";
import { listStoreProducts } from "@/lib/store/catalogue";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

async function load(slug: string) {
  return getStoreProductBySlug(slug);
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await load(slug);
  if (!product) return {};
  return {
    title: product.name,
    description:
      product.description?.slice(0, 160) ??
      `Buy ${product.name} from Milo's Pet World store.`,
    openGraph: { images: product.images?.[0] ? [product.images[0]] : undefined },
  };
}

export default async function StoreProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await load(slug);
  if (!product) notFound();

  const related = (await listStoreProducts({ category: product.category_slug, limit: 5 }))
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  return (
    <Section>
      <Container>
        <Breadcrumb
          items={[
            { label: "Store", href: "/store" },
            {
              label: product.category_slug.replace(/-/g, " "),
              href: `/store/category/${product.category_slug}`,
            },
            { label: product.name },
          ]}
        />

        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <ProductGallery images={product.images} name={product.name} />

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="soft">{product.category_slug.replace(/-/g, " ")}</Badge>
              {product.tags?.slice(0, 3).map((t) => (
                <Badge key={t} variant="outline">
                  {t}
                </Badge>
              ))}
            </div>
            <Heading level={1} variant="title" className="mt-3">
              {product.name}
            </Heading>
            {product.description && (
              <p className="mt-3 text-muted-foreground">{product.description}</p>
            )}

            <div className="mt-6">
              <AddToCart
                productSlug={product.slug}
                productName={product.name}
                variants={product.variants.map((v) => ({
                  id: v.id,
                  cjVid: v.cj_vid,
                  label: v.label,
                  options: v.options,
                  priceCents: v.price_cents,
                  compareAtCents: v.compare_at_cents,
                  stock: v.stock,
                  imageUrl: v.image_url,
                }))}
              />
            </div>

            <div className="mt-8 rounded-[var(--radius-card)] border border-border bg-white p-5 text-sm text-muted-foreground">
              <p className="font-semibold text-charcoal">Shipping &amp; returns</p>
              <ul className="mt-2 list-inside list-disc space-y-1">
                <li>Fast international shipping — most orders arrive in 7–12 days.</li>
                <li>Free shipping on orders over $75.</li>
                <li>30-day easy returns on unused items.</li>
              </ul>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-14">
            <Heading level={2} variant="section" className="mb-6">
              You may also like
            </Heading>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {related.map((p) => (
                <StoreProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </Container>
    </Section>
  );
}
