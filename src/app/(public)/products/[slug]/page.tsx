import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { ProductGrid } from "@/components/products/product-grid";
import { AffiliateDisclosure } from "@/components/layout/affiliate-disclosure";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { listPublicOffersForProduct } from "@/lib/db/products";
import { getPublicAssessmentForProduct, listScoreBreakdown } from "@/lib/db/assessments";
import { AssessmentSummaryCard, ScoreBreakdown } from "@/components/products/assessment";
import { renderMarkdownBlocks } from "@/components/content/content-article";
import {
  getCatalogueProduct,
  listProductVariants,
  listProductMedia,
  listProductAttributes,
  listProductFeatures,
  listProductNeeds,
  getVerifiedPrice,
  listRelatedProducts,
  listActiveMarkets,
  listContentForProduct,
  winningOfferForMarket,
  type PriceInfo,
  type ProductFeature,
} from "@/lib/db/catalogue";
import { publicStorageUrl } from "@/lib/media";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import { Check, ExternalLink, Ruler } from "lucide-react";
import { ProductArtwork } from "@/components/products/product-artwork";
import { ProductGallery } from "@/components/products/product-gallery";

type Params = Promise<{ slug: string }>;
export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}

async function loadProduct(slug: string) {
  if (!isSupabaseConfigured()) return null;
  const db = await createPublicDbClient();
  if (!db) return null;
  return getCatalogueProduct(db, slug);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) return {};
  return pageMetadata({
    title: product.name ?? "Product",
    description:
      product.short_description ??
      product.summary ??
      `Research and editorial assessment of ${product.name} on ${"Milo's Pet World"}.`,
    path: `/products/${slug}`,
  });
}

function attrDisplay(a: {
  attribute_name: string | null;
  value_text: string | null;
  value_number: number | null;
  value_boolean: boolean | null;
  value_enum: string | null;
  unit: string | null;
}): string | null {
  const raw =
    a.value_text ??
    a.value_enum ??
    (a.value_number !== null ? String(a.value_number) : null) ??
    (a.value_boolean !== null ? String(a.value_boolean) : null);
  if (raw === null) return null;
  return a.unit ? `${raw} ${a.unit}` : raw;
}

function variantLabel(v: {
  name: string | null;
  size_label: string | null;
  color_label: string | null;
  material_label: string | null;
  model_label: string | null;
  pack_quantity: number | null;
}): string {
  return (
    [v.name, v.size_label, v.color_label, v.material_label, v.model_label]
      .filter(Boolean)
      .join(" · ") || "Standard"
  );
}

function featureLabel(key: string): string {
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function featureValue(f: ProductFeature): string | null {
  if (f.value_boolean !== null) return f.value_boolean ? "Yes" : "No";
  return (
    f.value_text ??
    f.value_enum ??
    (f.value_number !== null ? String(f.value_number) : null)
  );
}

function formatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount / 100);
}

function availabilityLabel(a: string | null | undefined): string | null {
  switch (a) {
    case "in_stock": return "In stock";
    case "out_of_stock": return "Out of stock";
    case "discontinued": return "Discontinued";
    default: return null;
  }
}

export default async function ProductDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  if (!isSupabaseConfigured()) notFound();
  const db = await createPublicDbClient();
  if (!db) notFound();

  const product = await getCatalogueProduct(db, slug);
  if (!product) notFound();

  const [variants, media, attributes, features, needs, offers, related, markets, content, assessment, verifiedPrice, scoreRows] =
    await Promise.all([
      listProductVariants(db, product.id ?? ""),
      listProductMedia(db, product.id ?? ""),
      listProductAttributes(db, product.id ?? ""),
      listProductFeatures(db, product.id ?? ""),
      listProductNeeds(db, product.id ?? ""),
      listPublicOffersForProduct(db, product.id ?? ""),
      listRelatedProducts(db, product),
      listActiveMarkets(db),
      listContentForProduct(db, product.id ?? ""),
      product.id ? getPublicAssessmentForProduct(db, product.id) : Promise.resolve(null),
      product.id ? getVerifiedPrice(db, product.id) : Promise.resolve(null),
      product.id ? listScoreBreakdown(db, product.id) : Promise.resolve([]),
    ]);

  const marketNames = new Map(markets.map((m) => [m.code, m.name]));
  const displayOffers = offers.filter(
    (o) => o.price_amount_minor !== null || o.affiliate_url || o.merchant_name,
  );
  const hasAffiliate = displayOffers.some((o) => o.affiliate_url);
  // Price, merchant and last-verified date all come from the SAME winning
  // eligible offer in the launch market (SPEC-05 §1.1) — they can never
  // diverge across offers or markets.
  const priceOffer = winningOfferForMarket(displayOffers, undefined);
  const primaryPrice: PriceInfo | null = priceOffer
    ? {
        amount: priceOffer.price_amount_minor!,
        currency: priceOffer.market_currency!,
        merchant: priceOffer.merchant_name ?? null,
      }
    : null;
  // Primary buy CTA: the winning priced offer when it has a tracked link,
  // otherwise the first displayable offer with an affiliate URL.
  const buyOffer =
    priceOffer?.affiliate_url
      ? priceOffer
      : displayOffers.find((o) => o.affiliate_url) ?? null;
  const gallery = media.flatMap((item) => {
    if (item.kind !== "image") return [];
    const url = publicStorageUrl(item.storage_bucket, item.storage_path);
    return url
      ? [{
          id: item.id ?? url,
          url,
          alt: item.alt_text ?? product.name ?? "Product image",
        }]
      : [];
  });
  const heroImageUrl =
    gallery[0]?.url ?? publicStorageUrl(product.image_bucket, product.image_path);
  const galleryImages = gallery.slice(0, 8);
  const featureRows = features
    .map((f) => ({ f, value: featureValue(f) }))
    .filter((x): x is { f: ProductFeature; value: string } => x.value !== null);
  const topFeatures = featureRows.slice(0, 6);
  const stockLabel = availabilityLabel(priceOffer?.availability ?? buyOffer?.availability);
  const editorialScore =
    product.editorial_score !== null && product.editorial_score !== undefined
      ? Number(product.editorial_score)
      : null;

  const crumbs = [
    { name: "Home", url: absoluteUrl("/") },
    { name: "Products", url: absoluteUrl("/products") },
    { name: product.name ?? "Product", url: absoluteUrl(`/products/${slug}`) },
  ];

  const artworkFallback = (
    <div className="relative aspect-[5/4] w-full overflow-hidden rounded-[var(--radius-card)] border border-border bg-soft-green">
      <ProductArtwork
        product={{
          slug,
          name: product.name,
          categorySlug: product.primary_category_slug,
          productType: product.product_type,
          imageUrl: heroImageUrl,
          imageAlt: product.image_alt,
        }}
        preload
        sizes="(min-width: 1024px) 50vw, 100vw"
      />
    </div>
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          ...(product.short_description ? { description: product.short_description } : {}),
          ...(product.brand_name ? { brand: { "@type": "Brand", name: product.brand_name } } : {}),
          ...(heroImageUrl ? { image: [heroImageUrl] } : {}),
          url: absoluteUrl(`/products/${slug}`),
          ...(editorialScore !== null
            ? {
                review: {
                  "@type": "Review",
                  author: {
                    "@type": "Organization",
                    name: "Milo's Pet World",
                    url: absoluteUrl("/"),
                  },
                  ...(product.last_reviewed_at
                    ? { datePublished: product.last_reviewed_at.slice(0, 10) }
                    : {}),
                  reviewRating: {
                    "@type": "Rating",
                    ratingValue: editorialScore,
                    bestRating: 10,
                    worstRating: 0,
                  },
                },
              }
            : {}),
        }) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: crumbs.map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: c.name,
              item: c.url,
            })),
          }),
        }}
      />

      <Section className="pt-10">
        <Container>
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Products", href: "/products" },
              { label: product.name ?? "Product" },
            ]}
            className="mb-6"
          />

          {/* ===== Product top: gallery left, info right ===== */}
          <div className="grid gap-10 lg:grid-cols-2">
            <ProductGallery
              images={galleryImages}
              name={product.name ?? "Product"}
              fallback={artworkFallback}
            />

            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-2">
                {product.primary_category_slug && product.primary_category_name && (
                  <Link href={`/dogs/${product.primary_category_slug}`}>
                    <Badge variant="outline">{product.primary_category_name}</Badge>
                  </Link>
                )}
                {product.product_type === "digital" && <Badge variant="soft">Digital</Badge>}
                {product.brand_slug && product.brand_name && (
                  <Link href={`/brands/${product.brand_slug}`}>
                    <Badge variant="honey">{product.brand_name}</Badge>
                  </Link>
                )}
              </div>

              <Heading level={1}>{product.name}</Heading>

              {/* Price */}
              {primaryPrice ? (
                <div>
                  <p className="text-3xl font-extrabold text-charcoal">
                    {formatPrice(primaryPrice.amount, primaryPrice.currency)}
                    {primaryPrice.merchant && (
                      <span className="ml-2 text-base font-semibold text-muted-foreground">
                        at {primaryPrice.merchant}
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Verified merchant price
                    {priceOffer?.last_verified_at &&
                      ` — checked ${new Date(priceOffer.last_verified_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}`}
                    {" · prices vary by size and seller."}
                  </p>
                </div>
              ) : verifiedPrice?.price_amount_minor != null ? (
                <div>
                  <p className="text-3xl font-extrabold text-charcoal">
                    {formatPrice(
                      verifiedPrice.price_amount_minor,
                      verifiedPrice.price_currency ?? "USD",
                    )}
                    {verifiedPrice.merchant_name && (
                      <span className="ml-2 text-base font-semibold text-muted-foreground">
                        at {verifiedPrice.merchant_name}
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Verified price — prices vary by size and seller.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  We only show prices our team has verified with the merchant.
                </p>
              )}

              {/* Stock + editorial score */}
              <div className="flex flex-wrap items-center gap-3">
                {stockLabel && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary">
                    <Check className="size-3.5" aria-hidden />
                    {stockLabel}
                  </span>
                )}
                {editorialScore !== null && (
                  <Link
                    href={`/products/${slug}/assessment`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1 text-sm font-semibold text-charcoal transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    {editorialScore.toFixed(1)}/10 editorial score
                  </Link>
                )}
              </div>

              {/* CTA */}
              {buyOffer?.affiliate_url ? (
                <a
                  href={`/go/${buyOffer.id}?src=${encodeURIComponent(`/products/${slug}`)}&cta=buy-now`}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-8 py-3.5 text-base font-bold text-white transition-colors hover:bg-primary-dark"
                >
                  {primaryPrice ? "Check price & buy" : "View offer"}
                  {buyOffer.merchant_name ? ` at ${buyOffer.merchant_name}` : ""}
                  <ExternalLink className="size-4" aria-hidden />
                </a>
              ) : product.official_url ? (
                <a
                  href={product.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-8 py-3.5 text-base font-bold text-white transition-colors hover:bg-primary-dark"
                >
                  Visit official site <ExternalLink className="size-4" aria-hidden />
                </a>
              ) : null}
              {assessment && (
                <Link
                  href={`/products/${slug}/assessment`}
                  className="text-sm font-bold text-primary hover:underline"
                >
                  Read Milo&apos;s full assessment →
                </Link>
              )}

              {/* Short description */}
              {product.short_description && (
                <p className="text-lg leading-relaxed text-charcoal/90">
                  {product.short_description}
                </p>
              )}

              {/* Key features checklist */}
              {topFeatures.length > 0 && (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {topFeatures.map(({ f, value }) => (
                    <li key={f.id} className="flex items-start gap-2.5 text-sm text-charcoal">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                        <Check className="size-3" aria-hidden />
                      </span>
                      <span>
                        <span className="font-semibold">{featureLabel(f.feature_key ?? "")}:</span>{" "}
                        {value}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Meta */}
              <dl className="mt-2 space-y-1.5 border-t border-border pt-4 text-sm">
                {product.brand_name && (
                  <div className="flex gap-2">
                    <dt className="w-28 shrink-0 text-muted-foreground">Brand</dt>
                    <dd className="font-medium text-charcoal">
                      {product.brand_slug ? (
                        <Link href={`/brands/${product.brand_slug}`} className="hover:text-primary">
                          {product.brand_name}
                        </Link>
                      ) : product.brand_name}
                    </dd>
                  </div>
                )}
                {product.primary_category_name && (
                  <div className="flex gap-2">
                    <dt className="w-28 shrink-0 text-muted-foreground">Category</dt>
                    <dd className="font-medium text-charcoal">
                      {product.primary_category_slug ? (
                        <Link href={`/dogs/${product.primary_category_slug}`} className="hover:text-primary">
                          {product.primary_category_name}
                        </Link>
                      ) : product.primary_category_name}
                    </dd>
                  </div>
                )}
                {product.last_reviewed_at && (
                  <div className="flex gap-2">
                    <dt className="w-28 shrink-0 text-muted-foreground">Last reviewed</dt>
                    <dd className="font-medium text-charcoal">
                      {new Date(product.last_reviewed_at).toLocaleDateString("en-US", {
                        year: "numeric", month: "long", day: "numeric",
                      })}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          {/* ===== Detail sections ===== */}
          <div className="mt-14 space-y-12">
            {/* Short description */}
            {product.summary && (
              <div>
                <Heading level={2}>Overview</Heading>
                <p className="mt-4 text-lg leading-relaxed text-charcoal/90">
                  {product.summary}
                </p>
              </div>
            )}

            {/* Long-form review — the published assessment body */}
            {assessment?.body_markdown && (
              <div>
                <Heading level={2}>Full review</Heading>
                <div className="mt-6">{renderMarkdownBlocks(assessment.body_markdown)}</div>
              </div>
            )}

            {/* Key features */}
            {featureRows.length > 0 && (
              <div>
                <Heading level={2}>Key features</Heading>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {featureRows.map(({ f, value }) => (
                    <div
                      key={f.id}
                      className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border bg-white p-4"
                    >
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                        <Check className="size-3.5" aria-hidden />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-charcoal">
                          {featureLabel(f.feature_key ?? "")}
                        </p>
                        <p className="mt-0.5 text-sm text-muted-foreground">{value}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  Features as described by the manufacturer or our research — see the
                  assessment for our evaluation.
                </p>
              </div>
            )}

            {/* Specifications */}
            {attributes.length > 0 && (
              <div>
                <Heading level={2}>Specifications</Heading>
                <dl className="mt-5 divide-y divide-border rounded-[var(--radius-card)] border border-border bg-white">
                  {attributes.map((a) => {
                    const value = attrDisplay(a);
                    if (!value) return null;
                    return (
                      <div key={a.id} className="flex justify-between gap-6 px-5 py-3 text-sm">
                        <dt className="text-muted-foreground">{a.attribute_name}</dt>
                        <dd className="text-right font-medium text-charcoal">{value}</dd>
                      </div>
                    );
                  })}
                </dl>
                <p className="mt-2 text-xs text-muted-foreground">
                  Only verified specifications are shown.
                </p>
              </div>
            )}

            {/* Variants */}
            {variants.length > 0 && (
              <div>
                <Heading level={2}>Variants</Heading>
                <ul className="mt-5 space-y-2">
                  {variants.map((v) => (
                    <li
                      key={v.id}
                      className="flex items-center gap-3 rounded-[var(--radius-card)] border border-border bg-white px-5 py-3 text-sm text-charcoal"
                    >
                      <Ruler className="size-4 shrink-0 text-primary" aria-hidden />
                      <span className="font-medium">{variantLabel(v)}</span>
                      {v.pack_quantity !== null && v.pack_quantity > 1 && (
                        <span className="text-muted-foreground">· pack of {v.pack_quantity}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Assessment */}
            <div className="space-y-6">
              <Heading level={2}>Our assessment</Heading>
              {assessment && (
                <AssessmentSummaryCard
                  assessment={assessment}
                  productSlug={slug}
                  productName={product.name}
                />
              )}
              <ScoreBreakdown rows={scoreRows} />
            </div>

            {/* Availability */}
            {displayOffers.length > 0 && (
              <div>
                <Heading level={2}>Availability &amp; offers</Heading>
                <ul className="mt-5 space-y-2">
                  {displayOffers.slice(0, 6).map((o) => (
                    <li
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-card)] border border-border bg-white px-5 py-3 text-sm"
                    >
                      <span className="font-medium text-charcoal">
                        {o.merchant_name ?? "Partner merchant"}
                        {o.market_code && (
                          <span className="ml-2 text-xs text-muted-foreground">
                            {marketNames.get(o.market_code) ?? o.market_code}
                          </span>
                        )}
                      </span>
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <span className="text-xs">
                          {o.price_amount_minor !== null &&
                            formatPrice(o.price_amount_minor, o.price_currency ?? o.market_currency ?? "USD")}
                          {o.availability ? ` · ${availabilityLabel(o.availability) ?? o.availability}` : ""}
                        </span>
                        {o.affiliate_url ? (
                          <a
                            href={`/go/${o.id}?src=${encodeURIComponent(`/products/${slug}`)}&cta=offer-${displayOffers.indexOf(o)}`}
                            target="_blank"
                            rel="sponsored noopener noreferrer"
                            className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-primary-dark"
                          >
                            View deal
                          </a>
                        ) : (
                          <span className="rounded-full border border-border px-3 py-1 text-xs font-semibold">
                            Link pending
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Related editorial content */}
            {content.length > 0 && (
              <div>
                <Heading level={2}>Related reading</Heading>
                <ul className="mt-5 space-y-3">
                  {content.map((c) => (
                    <li key={c.href}>
                      <Link
                        href={c.href!}
                        className="group block rounded-[var(--radius-card)] border border-border bg-white p-5 transition-shadow hover:shadow-[var(--shadow-popover)]"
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

            {/* Needs this product suits */}
            {needs.length > 0 && (
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-primary">
                  Suits these needs
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {needs.map((n) => (
                    <Link
                      key={n.need_id}
                      href={`/shop-by-need/${n.need_slug}`}
                      className="rounded-full border border-border bg-white px-4 py-2 text-sm font-medium text-charcoal transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      {n.need_name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {hasAffiliate && <AffiliateDisclosure />}
          </div>
        </Container>
      </Section>

      {related.length > 0 && (
        <Section className="bg-soft-green/50">
          <Container>
            <Heading level={2}>You may also like</Heading>
            <div className="mt-8">
              <ProductGrid products={related} />
            </div>
          </Container>
        </Section>
      )}
    </>
  );
}
