import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { PawIcon } from "@/components/ui/paw-icon";
import { StoreProductCard } from "@/components/store/product-card";
import { listStoreProducts, listStoreCategories } from "@/lib/store/catalogue";
import { Truck, ShieldCheck, RotateCcw, BadgeCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Shop Dog Products",
  description:
    "Curated dog products shipped fast from Milo's Pet World — tested picks for happy, healthy pups.",
};

export const revalidate = 300;

type SearchParams = Promise<{ category?: string }>;

const TRUST = [
  { icon: Truck, title: "Fast shipping", text: "7–12 days worldwide" },
  { icon: ShieldCheck, title: "Secure checkout", text: "Cards, Apple Pay & PayPal" },
  { icon: RotateCcw, title: "30-day returns", text: "Hassle-free refunds" },
  { icon: BadgeCheck, title: "Vetted picks", text: "Researched by our editors" },
];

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
  const featured = products.slice(0, 8);

  return (
    <>
      {/* Hero */}
      <div className="border-b border-border bg-gradient-to-br from-primary-soft via-cream to-honey-light">
        <Container className="py-12 sm:py-16">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary shadow-sm">
              <PawIcon className="h-3.5 w-3.5" /> Milo&apos;s Store
            </span>
            <Heading level={1} variant="display" className="mt-4">
              Products our editors actually buy
            </Heading>
            <p className="mt-3 text-lg text-muted-foreground">
              No filler, no random gadgets — every item is researched, reviewed,
              and fulfilled fast from our vetted supplier network.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#products"
                className="inline-flex h-12 items-center rounded-[var(--radius-control)] bg-primary px-6 font-semibold text-white shadow-sm transition hover:bg-primary-dark"
              >
                Shop bestsellers
              </a>
              <Link
                href="/guides"
                className="inline-flex h-12 items-center rounded-[var(--radius-control)] border border-border bg-white px-6 font-semibold text-charcoal transition hover:border-primary/40"
              >
                Read our guides
              </Link>
            </div>
          </div>
        </Container>
      </div>

      {/* Trust strip */}
      <div className="border-b border-border bg-white">
        <Container>
          <div className="grid grid-cols-2 gap-4 py-6 sm:grid-cols-4">
            {TRUST.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-charcoal">{title}</p>
                  <p className="text-xs text-muted-foreground">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </div>

      <Section id="products">
        <Container>
          {!category && featured.length > 0 && (
            <>
              <Heading level={2} variant="section" className="mb-6">
                Featured products
              </Heading>
              <div className="mb-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {featured.map((p) => (
                  <StoreProductCard key={p.id} product={p} />
                ))}
              </div>
            </>
          )}

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Heading level={2} variant="section">
              {category ? "Browse category" : "All products"}
            </Heading>
            {categories.length > 1 && (
              <div className="flex flex-wrap gap-2">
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
                    {c.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {products.length === 0 ? (
            <div className="rounded-[var(--radius-card)] border border-border bg-white p-10 text-center text-muted-foreground">
              No products in this category yet — check back soon.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {products
                .filter((p) => category || !featured.slice(0, 8).some((f) => f.id === p.id))
                .map((p) => (
                  <StoreProductCard key={p.id} product={p} />
                ))}
            </div>
          )}
        </Container>
      </Section>
    </>
  );
}
