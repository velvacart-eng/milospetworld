import type { Metadata } from "next";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { pageArtwork } from "@/config/editorial-art";
import { publicStorageUrl } from "@/lib/media";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ProductFinder } from "@/components/tools/product-finder";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { winningOfferForMarket, type OfferLite } from "@/lib/db/catalogue";
import { pageMetadata } from "@/lib/seo";
import type { FinderProduct } from "@/lib/finder";

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  title: "Dog Product Finder",
  description:
    "Answer a few questions about your dog and get honest product recommendations from our reviewed catalogue — no guesswork, no paid APIs.",
  path: "/tools/dog-product-finder",
});

export default async function DogProductFinderPage() {
  let products: FinderProduct[] = [];

  if (isSupabaseConfigured()) {
    const db = await createPublicDbClient();
    if (db) {
      const [{ data: rows }, { data: offers }] = await Promise.all([
        db
          .from("public_product_catalog")
          .select(
            "id,slug,name,product_type,short_description,primary_category_slug,brand_name,image_bucket,image_path,image_alt",
          )
          .order("name"),
        db
          .from("public_product_offers")
          .select("product_id,market_code,price_amount_minor,price_currency,market_currency,merchant_name"),
      ]);

      const offersByProduct = new Map<string, OfferLite[]>();
      for (const o of (offers ?? []) as OfferLite[]) {
        if (!o.product_id) continue;
        const list = offersByProduct.get(o.product_id) ?? [];
        list.push(o);
        offersByProduct.set(o.product_id, list);
      }

      products = (rows ?? [])
        .filter(
          (r): r is typeof r & { id: string; slug: string; name: string } =>
            r.id !== null &&
            r.slug !== null &&
            r.name !== null &&
            r.product_type !== null,
        )
        .map((r) => {
          const win = winningOfferForMarket(offersByProduct.get(r.id) ?? [], undefined);
          return {
            id: r.id,
            slug: r.slug,
            name: r.name,
            productType: r.product_type ?? "physical",
            categorySlug: r.primary_category_slug,
            brandName: r.brand_name,
            shortDescription: r.short_description,
            imageUrl: publicStorageUrl(r.image_bucket, r.image_path),
            imageAlt: r.image_alt,
            priceMinor: win?.price_amount_minor ?? null,
            priceCurrency: win?.market_currency ?? win?.price_currency ?? null,
          };
        });
    }
  }

  return (
    <Section className="pt-10">
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Tools", href: "/tools" },
            { label: "Dog Product Finder" },
          ]}
          className="mb-8"
        />
        <header className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Interactive tool
          </p>
          <Heading level={1} className="mt-3">
            Find the right products for your dog
          </Heading>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Personalized suggestions based on your dog&apos;s size, age, activity and what
            you&apos;re looking for — matched against products we&apos;ve actually reviewed.
          </p>
          <EditorialBanner src={pageArtwork.finder} />
        </header>
        <div className="mt-10">
          <ProductFinder products={products} />
        </div>
      </Container>
    </Section>
  );
}
