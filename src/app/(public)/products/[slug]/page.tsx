import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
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
import { getPublicAssessmentForProduct } from "@/lib/db/assessments";
import { AssessmentSummaryCard } from "@/components/products/assessment";
import {
  getCatalogueProduct,
  listProductVariants,
  listProductMedia,
  listProductAttributes,
  listProductNeeds,
  listRelatedProducts,
  listActiveMarkets,
  listContentForProduct,
  winningOfferForMarket,
  type PriceInfo,
} from "@/lib/db/catalogue";
import { publicStorageUrl } from "@/lib/media";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import { Package, Ruler } from "lucide-react";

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

export default async function ProductDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  if (!isSupabaseConfigured()) notFound();
  const db = await createPublicDbClient();
  if (!db) notFound();

  const product = await getCatalogueProduct(db, slug);
  if (!product) notFound();

  const [variants, media, attributes, needs, offers, related, markets, content, assessment] =
    await Promise.all([
      listProductVariants(db, product.id ?? ""),
      listProductMedia(db, product.id ?? ""),
      listProductAttributes(db, product.id ?? ""),
      listProductNeeds(db, product.id ?? ""),
      listPublicOffersForProduct(db, product.id ?? ""),
      listRelatedProducts(db, product),
      listActiveMarkets(db),
      listContentForProduct(db, product.id ?? ""),
      product.id ? getPublicAssessmentForProduct(db, product.id) : Promise.resolve(null),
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
  const gallery = media.filter((m) => m.kind === "image");
  const heroImage = gallery[0];
  const heroUrl = publicStorageUrl(heroImage?.storage_bucket, heroImage?.storage_path);

  const crumbs = [
    { name: "Home", url: absoluteUrl("/") },
    { name: "Products", url: absoluteUrl("/products") },
    { name: product.name ?? "Product", url: absoluteUrl(`/products/${slug}`) },
  ];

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
          url: absoluteUrl(`/products/${slug}`),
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
            className="mb-8"
          />

          <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            {/* Gallery */}
            <div>
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-card)] border border-border bg-soft-green">
                {heroUrl ? (
                  <Image
                    src={heroUrl}
                    alt={heroImage?.alt_text ?? product.name ?? "Product image"}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="object-cover"
                  />
                ) : (
                  <div
                    className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground"
                    role="img"
                    aria-label={`${product.name} — no approved image yet`}
                  >
                    <Package className="size-10 opacity-50" aria-hidden />
                    <span className="text-sm font-medium">Image coming soon</span>
                  </div>
                )}
              </div>
              {gallery.length > 1 && (
                <div className="mt-3 grid grid-cols-4 gap-3">
                  {gallery.slice(1, 5).map((m) => {
                    const url = publicStorageUrl(m.storage_bucket, m.storage_path);
                    if (!url) return null;
                    return (
                      <div
                        key={m.id}
                        className="relative aspect-square overflow-hidden rounded-lg border border-border bg-soft-green"
                      >
                        <Image
                          src={url}
                          alt={m.alt_text ?? product.name ?? "Product image"}
                          fill
                          sizes="15vw"
                          className="object-cover"
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Summary */}
            <div>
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
              <Heading level={1} className="mt-4">
                {product.name}
              </Heading>
              {product.short_description && (
                <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
                  {product.short_description}
                </p>
              )}

              {/* Verified price — displayable offers only */}
              {primaryPrice && (
                <div className="mt-6 rounded-[var(--radius-card)] border border-border bg-white p-5">
                  <p className="text-sm text-muted-foreground">From</p>
                  <p className="mt-1 text-2xl font-extrabold text-charcoal">
                    {new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: primaryPrice.currency,
                    }).format(primaryPrice.amount / 100)}
                    {primaryPrice.merchant && (
                      <span className="ml-2 text-base font-semibold text-muted-foreground">
                        at {primaryPrice.merchant}
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Verified merchant price — checked by our team
                    {priceOffer?.last_verified_at &&
                      ` on ${new Date(priceOffer.last_verified_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}`}
                    .
                  </p>
                </div>
              )}

              {/* Editorial assessment */}
              <div className="mt-6 rounded-[var(--radius-card)] border border-border bg-soft-green p-5">
                <h2 className="text-sm font-bold uppercase tracking-wide text-primary">
                  Editorial assessment
                </h2>
                <dl className="mt-3 space-y-2 text-sm">
                  {product.editorial_score !== null && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">Editorial score</dt>
                      <dd className="font-bold text-charcoal">
                        {Number(product.editorial_score).toFixed(1)}/10
                        <span className="ml-1 font-normal text-muted-foreground">
                          (our assessment, not a customer rating)
                        </span>
                      </dd>
                    </div>
                  )}
                  {product.last_reviewed_at && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">Last reviewed</dt>
                      <dd className="font-semibold text-charcoal">
                        {new Date(product.last_reviewed_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </dd>
                    </div>
                  )}
                  {product.editorial_score_at && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">Score assessed</dt>
                      <dd className="font-semibold text-charcoal">
                        {new Date(product.editorial_score_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              {assessment && (
                <AssessmentSummaryCard
                  assessment={assessment}
                  productSlug={slug}
                  productName={product.name}
                />
              )}

              {hasAffiliate && <AffiliateDisclosure className="mt-6" />}

              {/* Needs this product suits */}
              {needs.length > 0 && (
                <div className="mt-6">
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
            </div>
          </div>

          {/* Description */}
          {(product.summary || product.description) && (
            <div className="mt-14 max-w-3xl">
              <Heading level={2}>About this product</Heading>
              {product.summary && (
                <p className="mt-4 text-lg leading-relaxed text-charcoal/90">{product.summary}</p>
              )}
              {product.description && (
                <p className="mt-4 whitespace-pre-line leading-relaxed text-muted-foreground">
                  {product.description}
                </p>
              )}
            </div>
          )}

          {/* Specifications */}
          {attributes.length > 0 && (
            <div className="mt-14 max-w-3xl">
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
            <div className="mt-14 max-w-3xl">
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

          {/* Availability by market */}
          {displayOffers.length > 0 && (
            <div className="mt-14 max-w-3xl">
              <Heading level={2}>Availability</Heading>
              <ul className="mt-5 space-y-2">
                {displayOffers.slice(0, 8).map((o) => (
                  <li
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-card)] border border-border bg-white px-5 py-3 text-sm"
                  >
                    <span className="font-medium text-charcoal">
                      {o.merchant_name ?? "Partner merchant"}
                      {o.market_code && (
                        <span className="ml-2 text-muted-foreground">
                          {marketNames.get(o.market_code) ?? o.market_code}
                        </span>
                      )}
                    </span>
                    <span className="flex items-center gap-3 text-muted-foreground">
                      <span>
                        {o.price_amount_minor !== null &&
                          `${new Intl.NumberFormat("en-US", {
                            style: "currency",
                            currency: o.price_currency ?? o.market_currency ?? "USD",
                          }).format(o.price_amount_minor / 100)}`}
                        {o.availability ? ` · ${o.availability}` : ""}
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
                          Affiliate link pending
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
            <div className="mt-14 max-w-3xl">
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
