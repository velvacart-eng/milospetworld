import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { AddToCart } from "@/components/store/add-to-cart";
import { ProductGallery } from "@/components/store/product-gallery";
import { ReviewsSection } from "@/components/store/reviews-section";
import { BundleCard } from "@/components/store/bundle-card";
import { StarRating } from "@/components/store/star-rating";
import { SizeGuide } from "@/components/store/size-guide";
import { MobileBuyBar } from "@/components/store/mobile-buy-bar";
import { TrackRecentView } from "@/components/store/track-recent-view";
import { PawIcon } from "@/components/ui/paw-icon";
import {
  getStoreProductBySlug,
  listStoreProducts,
  listStoreReviews,
  getBundleForProduct,
} from "@/lib/store/catalogue";
import { StoreProductCard } from "@/components/store/product-card";
import {
  Truck,
  ShieldCheck,
  RotateCcw,
  Sparkles,
} from "lucide-react";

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
  const desc = (product.description ?? "")
    .replace(/\s+/g, " ")
    .slice(0, 158);
  const baseName = product.name.split(" — ")[0] ?? product.name;
  const titleName =
    product.name.length > 34
      ? product.name.slice(0, 34).replace(/\s+\S*$/, "")
      : product.name;
  return {
    // `absolute` bypasses the layout's "%s | Milo's Pet World Store"
    // template so long CJ names can't double-suffix past the SERP budget.
    title: { absolute: `${titleName} | Milo's Pet World Store` },
    description:
      desc ||
      `Shop ${baseName} online at Milo's Pet World. Free shipping over $75, 30-day returns, fast US delivery.`,
    keywords: [
      baseName,
      `${baseName} for dogs`,
      `${baseName} for cats`,
      `buy ${baseName} online`,
      product.category_slug
        ? `${product.category_slug} pet supplies`
        : "pet supplies",
      "Milo's Pet World",
    ],
    alternates: {
      canonical: `https://shop.milospetworld.com/product/${product.slug}`,
    },
    openGraph: {
      title: product.name,
      description: desc,
      type: "website",
      images: product.images?.[0] ? [product.images[0]] : undefined,
    },
  };
}

export default async function StoreProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await load(slug);
  if (!product) notFound();

  const [related, reviews, bundle] = await Promise.all([
    listStoreProducts({ category: product.category_slug, limit: 5 }),
    listStoreReviews(product.id),
    getBundleForProduct(product),
  ]);
  const relatedProducts = related
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  const descriptionParagraphs = (product.description ?? "")
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 6);

  const minVariant =
    product.variants.find((v) => (v.stock ?? 1) > 0) ?? product.variants[0];
  const inStock = product.variants.some((v) => (v.stock ?? 1) > 0);
  const canonical = `https://shop.milospetworld.com/product/${product.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description:
      product.description?.replace(/\s+/g, " ").slice(0, 300) ??
      `${product.name} from Milo's Pet World store.`,
    image: product.images?.[0] ? [product.images[0]] : undefined,
    sku: product.cj_sku ?? product.slug,
    brand: { "@type": "Brand", name: "Milo's Pet World" },
    offers: {
      "@type": "Offer",
      url: canonical,
      priceCurrency: "USD",
      price: minVariant ? (minVariant.price_cents / 100).toFixed(2) : undefined,
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: "5.99",
          currency: "USD",
        },
        shippingDestination: {
          "@type": "DefinedRegion",
          addressCountry: "US",
        },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: {
            "@type": "QuantitativeValue",
            minValue: 0,
            maxValue: 2,
            unitCode: "DAY",
          },
          transitTime: {
            "@type": "QuantitativeValue",
            minValue: 7,
            maxValue: 12,
            unitCode: "DAY",
          },
        },
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "US",
        returnPolicyCategory:
          "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 30,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/FreeReturn",
        merchantReturnLink: `${canonical.replace(/\/product\/.*/, "")}/store/shipping-returns`,
      },
    },
    ...(product.rating_count > 0 && product.rating_avg != null
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(product.rating_avg).toFixed(1),
            reviewCount: product.rating_count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(reviews.length
      ? {
          review: reviews.slice(0, 5).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.author_name ?? "Customer" },
            reviewBody: r.body ?? undefined,
            reviewRating: r.rating
              ? { "@type": "Rating", ratingValue: r.rating, bestRating: 5 }
              : undefined,
            datePublished: r.created_at?.slice(0, 10),
          })),
        }
      : {}),
  };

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
      {
        "@type": "ListItem",
        position: 2,
        name: product.category_slug.replace(/-/g, " "),
        item: `https://shop.milospetworld.com/category/${product.category_slug}`,
      },
      { "@type": "ListItem", position: 3, name: product.name },
    ],
  };

  const faqs = [
    {
      q: "How long does shipping take?",
      a: "Orders dispatch within 24–48 hours and typically arrive in 7–12 business days. Tracking is emailed once your order ships.",
    },
    {
      q: "What is your return policy?",
      a: "30-day returns on unused items in original packaging. Contact us first and we'll make it easy — defective or damaged items are replaced free.",
    },
    {
      q: "Do bundle discounts apply automatically?",
      a: "Yes — when two bundled products are in your cart together, the discount is applied automatically at checkout. No code needed.",
    },
    {
      q: "Is this product right for my pet?",
      a: "Check the description and variant options for sizing and compatibility. If unsure, message us before ordering — we're happy to help.",
    },
  ];

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <Section className="pb-24 lg:pb-0">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />
      <TrackRecentView
        product={{
          slug: product.slug,
          name: product.name,
          imageUrl: product.images?.[0] ?? null,
          priceCents: minVariant?.price_cents ?? 0,
        }}
      />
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

        <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-2">
          {/* Gallery + description stacked in the left column */}
          <div>
            <ProductGallery
              images={product.images}
              videos={product.videos}
              name={product.name}
            />
            {descriptionParagraphs.length > 0 && (
              <section className="mt-6 rounded-[var(--radius-card)] border border-border bg-white p-6">
                <h2 className="text-base font-bold text-charcoal">Description</h2>
                <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">
                  {descriptionParagraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Buy box */}
          <div className="lg:sticky lg:top-6 lg:self-start">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="honey">
                <Sparkles className="h-3 w-3" /> Editor&apos;s pick
              </Badge>
              <Badge variant="soft" className="capitalize">
                {product.category_slug.replace(/-/g, " ")}
              </Badge>
              {product.tags?.slice(0, 2).map((t) => (
                <Badge key={t} variant="outline">
                  {t}
                </Badge>
              ))}
            </div>

            <Heading level={1} variant="title" className="mt-4">
              {product.name}
            </Heading>

            <p className="mt-2 text-sm text-muted-foreground">
              Sold and fulfilled by Milo&apos;s Pet World · Ships worldwide
            </p>

            {product.rating_count > 0 && product.rating_avg != null && (
              <a href="#reviews" className="mt-3 inline-flex items-center gap-2">
                <StarRating value={Number(product.rating_avg)} size="md" showValue />
                <span className="text-sm text-muted-foreground underline-offset-2 hover:underline">
                  {product.rating_count} review{product.rating_count === 1 ? "" : "s"}
                </span>
              </a>
            )}

            {/* Buy box — card-wrapped so right-column sections align */}
            <div className="mt-5 rounded-[var(--radius-card)] border border-border bg-white p-5">
              <AddToCart
                productId={product.id}
                productSlug={product.slug}
                productName={product.name}
                fallbackImageUrl={product.images?.[0] ?? null}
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

            <SizeGuide productSlug={product.slug} />

            {/* Milo's verdict */}
            <div className="mt-5 flex gap-3 rounded-[var(--radius-card)] border border-primary/20 bg-primary-soft/50 p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                <PawIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-charcoal">Milo&apos;s verdict</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                  {descriptionParagraphs[0] ??
                    "A vetted pick from our research team — tested for quality, safety, and real-world pet use."}
                </p>
                {product.rating_count > 0 && product.rating_avg != null && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <StarRating value={Number(product.rating_avg)} />
                    {product.rating_count} verified review{product.rating_count === 1 ? "" : "s"}
                  </p>
                )}
              </div>
            </div>

            {/* Bundle offer */}
            {bundle && (
              <div className="mt-5">
                <BundleCard
                  product={product}
                  partner={bundle.partner}
                  bundleName={bundle.name}
                  discountPct={bundle.discount_pct}
                />
              </div>
            )}

            {/* Trust row */}
            <div className="mt-6 grid grid-cols-3 gap-3 rounded-[var(--radius-card)] border border-border bg-white p-4">
              {[
                { icon: Truck, label: "7–12 day shipping" },
                { icon: ShieldCheck, label: "Secure checkout" },
                { icon: RotateCcw, label: "30-day returns" },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex flex-col items-center gap-1.5 text-center">
                  <Icon className="h-5 w-5 text-primary" />
                  <span className="text-xs font-medium text-charcoal">{label}</span>
                </div>
              ))}
            </div>

          </div>
        </div>

        {/* Detail sections — 2-col grid, equal-height cards, no accordions */}
        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <section className="rounded-[var(--radius-card)] border border-border bg-white p-6">
            <h2 className="text-base font-bold text-charcoal">Shipping &amp; delivery</h2>
            <ul className="mt-3 list-inside list-disc space-y-1.5 text-sm leading-relaxed text-muted-foreground">
              <li>Orders are dispatched within 24–48 hours.</li>
              <li>Delivery typically takes 7–12 business days worldwide.</li>
              <li>Free standard shipping on orders over $75.</li>
              <li>You&apos;ll receive tracking by email once your order ships.</li>
            </ul>
          </section>

          <section className="rounded-[var(--radius-card)] border border-border bg-white p-6">
            <h2 className="text-base font-bold text-charcoal">Returns &amp; warranty</h2>
            <ul className="mt-3 list-inside list-disc space-y-1.5 text-sm leading-relaxed text-muted-foreground">
              <li>30-day returns on unused items in original packaging.</li>
              <li>Contact us first — we make returns easy.</li>
              <li>Defective or damaged items are replaced free of charge.</li>
            </ul>
          </section>

          {faqs.map((f) => (
            <section
              key={f.q}
              className="rounded-[var(--radius-card)] border border-border bg-white p-6"
            >
              <h2 className="text-base font-bold text-charcoal">{f.q}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {f.a}
              </p>
            </section>
          ))}
        </div>

        {/* Reviews */}
        <div id="reviews">
          <ReviewsSection
            reviews={reviews}
            ratingAvg={product.rating_avg != null ? Number(product.rating_avg) : null}
            ratingCount={product.rating_count}
          />
        </div>

        {minVariant && (
          <MobileBuyBar
            productId={product.id}
            productSlug={product.slug}
            productName={product.name}
            variantId={minVariant.id}
            variantLabel={minVariant.label}
            priceCents={minVariant.price_cents}
            imageUrl={product.images?.[0] ?? minVariant.image_url ?? null}
          />
        )}

        {relatedProducts.length > 0 && (
          <div className="mt-16">
            <Heading level={2} variant="section" className="mb-6">
              You may also like
            </Heading>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {relatedProducts.map((p) => (
                <StoreProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </Container>
    </Section>
  );
}
