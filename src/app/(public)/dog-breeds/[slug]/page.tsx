import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ButtonLink } from "@/components/ui/button";
import { BreedArt, breedMeta } from "@/components/breeds/breed-card";
import { ProductGrid } from "@/components/products/product-grid";
import { breeds, getBreed, breedSlugs, type BreedProfile } from "@/config/breeds";
import { dogCategories } from "@/config/site";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import type { CatalogProduct } from "@/lib/db/catalogue";
import { listStoreProducts } from "@/lib/store/catalogue";
import { formatPrice } from "@/lib/store/format";
import type { StoreProductWithVariants } from "@/lib/store/types";
import { ArrowRight, BookOpen, HelpCircle, PawPrint } from "lucide-react";

export const revalidate = 3600;

export function generateStaticParams() {
  return breedSlugs().map((slug) => ({ slug }));
}

type Params = Promise<{ slug: string }>;

/** Affiliate catalogue categories → Milo's Store category slugs. */
const STORE_CATEGORY: Record<string, string> = {
  "toys-enrichment": "toys",
  feeding: "feeding",
  "walking-travel": "walking",
  training: "training",
  grooming: "grooming",
  "beds-comfort": "comfort",
};

/** Up to 4 store products across the breed's relevant store categories. */
async function loadStorePicks(breed: BreedProfile) {
  if (!isSupabaseConfigured()) return [] as StoreProductWithVariants[];
  const cats = breed.productCategories
    .map((c) => STORE_CATEGORY[c])
    .filter((c): c is string => Boolean(c));
  const picks: StoreProductWithVariants[] = [];
  for (const c of cats) {
    if (picks.length >= 4) break;
    const ps = await listStoreProducts({ category: c, sort: "popular", limit: 4 });
    for (const p of ps) {
      if (picks.length >= 4) break;
      if (!picks.some((x) => x.id === p.id)) picks.push(p);
    }
  }
  return picks;
}

async function loadBreedProducts(breed: BreedProfile) {
  if (!isSupabaseConfigured()) return { products: [] as CatalogProduct[], guides: [] as { slug: string; title: string; kind: string }[] };
  const db = await createPublicDbClient();
  if (!db) return { products: [] as CatalogProduct[], guides: [] as { slug: string; title: string; kind: string }[] };

  const [prodRes, guideRes] = await Promise.all([
    db
      .from("public_product_catalog")
      .select(
        "id,slug,name,product_type,short_description,summary,primary_category_id,primary_category_slug,primary_category_name,brand_name,brand_slug,last_reviewed_at,created_at,editorial_score,image_bucket,image_path,image_alt",
      )
      .in("primary_category_slug", breed.productCategories)
      .order("editorial_score", { ascending: false, nullsFirst: false })
      .limit(6),
    db
      .from("public_content")
      .select("kind,slug,title")
      .in("slug", breed.guideSlugs),
  ]);

  // Preserve the curated guide order from the breed profile.
  const guideRows = guideRes.data ?? [];
  const guides = breed.guideSlugs
    .map((s) => guideRows.find((g) => g.slug === s))
    .filter((g): g is NonNullable<typeof g> => Boolean(g))
    .map((g) => ({ slug: g.slug as string, title: g.title as string, kind: g.kind as string }));

  return { products: (prodRes.data ?? []) as CatalogProduct[], guides };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const breed = getBreed(slug);
  if (!breed) return {};
  return pageMetadata({
    title: `${breed.name} — Breed Guide & Product Picks`,
    description: `${breed.overview.slice(0, 155)}… Size, exercise, grooming and training notes plus researched products for ${breed.name} owners.`,
    path: `/dog-breeds/${slug}`,
  });
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-white px-4 py-3">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-bold text-charcoal">{value}</p>
    </div>
  );
}

export default async function BreedPage({ params }: { params: Params }) {
  const { slug } = await params;
  const breed = getBreed(slug);
  if (!breed) notFound();

  const { products, guides } = await loadBreedProducts(breed);
  const storePicks = await loadStorePicks(breed);
  const categories = breed.productCategories
    .map((s) => dogCategories.find((c) => c.slug === s))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const relatedBreeds = breeds
    .filter((b) => b.slug !== breed.slug)
    .sort((a, b) => Math.abs(a.energy - breed.energy) + Math.abs(a.size.length - breed.size.length) - (Math.abs(b.energy - breed.energy) + Math.abs(b.size.length - breed.size.length)))
    .slice(0, 3);

  const crumbs = [
    { name: "Home", url: absoluteUrl("/") },
    { name: "Dog Breeds", url: absoluteUrl("/dog-breeds") },
    { name: breed.name, url: absoluteUrl(`/dog-breeds/${slug}`) },
  ];

  const jsonLd = [
    breadcrumbJsonLd(crumbs),
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: breed.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];

  return (
    <>
      {jsonLd.map((j, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(j) }} />
      ))}

      {/* Hero */}
      <Section className="pt-10">
        <Container>
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Dog Breeds", href: "/dog-breeds" },
              { label: breed.name },
            ]}
            className="mb-8"
          />
          <div className="grid gap-8">
            <div className="overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-card)]">
              <BreedArt slug={breed.slug} name={breed.name} sizes="(min-width: 1344px) 1280px, 100vw" className="aspect-[3/2] w-full sm:aspect-[2/1]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="soft">{breed.group}</Badge>
                <Badge variant="soft">{breed.size} breed</Badge>
                <Badge variant="soft">{breed.grooming} grooming</Badge>
              </div>
              <Heading level={1} className="mt-4">{breed.name}</Heading>
              <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{breed.overview}</p>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {breedMeta(breed).map((m) => (
                  <Stat key={m} label="" value={m} />
                ))}
                <Stat label="Life expectancy" value={breed.lifeExpectancy} />
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Characteristics */}
      <Section>
        <Container>
          <div className="grid gap-10 lg:grid-cols-2">
            <div>
              <Heading level={2}>Key characteristics</Heading>
              <ul className="mt-4 space-y-2.5">
                {breed.characteristics.map((c) => (
                  <li key={c} className="flex items-start gap-2.5 text-muted-foreground">
                    <PawPrint className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-6">
              <div>
                <Heading level={3}>Exercise needs</Heading>
                <p className="mt-2 leading-relaxed text-muted-foreground">{breed.exerciseNeeds}</p>
              </div>
              <div>
                <Heading level={3}>Enrichment & mental stimulation</Heading>
                <p className="mt-2 leading-relaxed text-muted-foreground">{breed.enrichmentNeeds}</p>
              </div>
              <div>
                <Heading level={3}>Grooming</Heading>
                <p className="mt-2 leading-relaxed text-muted-foreground">{breed.groomingNotes}</p>
              </div>
              <div>
                <Heading level={3}>Training considerations</Heading>
                <p className="mt-2 leading-relaxed text-muted-foreground">{breed.trainingNotes}</p>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Product categories */}
      {categories.length > 0 && (
        <Section className="bg-cream/60">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Heading level={2}>Shop by category for {breed.name}s</Heading>
                <p className="mt-2 text-muted-foreground">
                  Product categories that tend to suit this breed&apos;s size, energy and coat.
                </p>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((c) => (
                <Link
                  key={c.slug}
                  href={c.href}
                  className="group rounded-[var(--radius-card)] border border-border bg-white p-5 shadow-[var(--shadow-card)] transition-transform hover:-translate-y-0.5"
                >
                  <h3 className="font-bold text-charcoal group-hover:text-primary">{c.name}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{c.description}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                    Browse {c.name} <ArrowRight className="size-3.5" aria-hidden />
                  </span>
                </Link>
              ))}
            </div>
          </Container>
        </Section>
      )}

      {/* Researched products */}
      {products.length > 0 && (
        <Section>
          <Container>
            <Heading level={2}>Products we&apos;ve researched for {breed.name}s</Heading>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              A selection from categories relevant to this breed. Every listing links to a full
              editorial assessment — suitability still depends on your individual dog.
            </p>
            <div className="mt-8">
              <ProductGrid products={products} />
            </div>
            <div className="mt-6">
              <ButtonLink href="/products" variant="secondary">Browse the full catalogue</ButtonLink>
            </div>
          </Container>
        </Section>
      )}

      {/* Milo's Store picks — shop-side products suited to this breed */}
      {storePicks.length > 0 && (
        <Section className="bg-cream/60">
          <Container>
            <Heading level={2}>Shop picks for {breed.name}s</Heading>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              From our own store — the gear we&apos;d actually buy for a {breed.name}. Free
              shipping over $75, 30-day returns.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {storePicks.map((p) => (
                <a
                  key={p.id}
                  href={`https://shop.milospetworld.com/product/${p.slug}`}
                  className="group rounded-[var(--radius-card)] border border-border bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-popover)]"
                >
                  {p.images?.[0] && (
                    <img
                      src={p.images[0]}
                      alt={p.name}
                      className="aspect-square w-full rounded-md object-cover"
                      loading="lazy"
                    />
                  )}
                  <h3 className="mt-3 line-clamp-2 text-sm font-bold text-charcoal group-hover:text-primary">
                    {p.name}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-primary">
                    {formatPrice(p.from_price_cents)}
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                    Shop now <ArrowRight className="size-3" aria-hidden />
                  </span>
                </a>
              ))}
            </div>
          </Container>
        </Section>
      )}

      {/* Guides */}
      {guides.length > 0 && (
        <Section className="bg-cream/60">
          <Container>
            <Heading level={2}>Guides for {breed.name} owners</Heading>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {guides.map((g) => (
                <Link
                  key={g.slug}
                  href={g.kind === "journal_article" ? `/journal/${g.slug}` : `/guides/${g.slug}`}
                  className="group flex items-start gap-3 rounded-[var(--radius-card)] border border-border bg-white p-5 shadow-[var(--shadow-card)]"
                >
                  <BookOpen className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <div>
                    <h3 className="font-bold text-charcoal group-hover:text-primary">{g.title}</h3>
                    <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {g.kind.replace(/_/g, " ")}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </Container>
        </Section>
      )}

      {/* FAQ */}
      <Section>
        <Container>
          <Heading level={2}>Frequently asked questions</Heading>
          <div className="mt-6 max-w-3xl space-y-4">
            {breed.faq.map((f) => (
              <details key={f.q} className="group rounded-[var(--radius-card)] border border-border bg-white p-5">
                <summary className="flex cursor-pointer items-center gap-2 font-bold text-charcoal">
                  <HelpCircle className="size-4 shrink-0 text-primary" aria-hidden />
                  {f.q}
                </summary>
                <p className="mt-3 pl-6 leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </Section>

      {/* Related breeds + references */}
      <Section className="bg-charcoal text-white">
        <Container>
          <div className="grid gap-10 lg:grid-cols-2">
            <div>
              <Heading level={2} className="text-white">Related breed profiles</Heading>
              <div className="mt-5 flex flex-wrap gap-2">
                {relatedBreeds.map((b) => (
                  <Link
                    key={b.slug}
                    href={`/dog-breeds/${b.slug}`}
                    className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white/90 transition-colors hover:border-honey hover:text-honey"
                  >
                    {b.name}
                  </Link>
                ))}
                <Link
                  href="/dog-breeds"
                  className="rounded-full border border-honey/50 px-4 py-2 text-sm font-semibold text-honey transition-colors hover:bg-honey hover:text-charcoal"
                >
                  All breeds →
                </Link>
              </div>
            </div>
            <div>
              <Heading level={3} className="text-white">References</Heading>
              <ul className="mt-4 space-y-2 text-sm">
                {breed.references.map((r) => (
                  <li key={r.url}>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white/80 underline decoration-white/30 underline-offset-2 hover:text-honey"
                    >
                      {r.label} ↗
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-white/60">
                Breed information reflects general breed characteristics. Individual dogs vary —
                always assess your own dog&apos;s needs. Consult a veterinarian for health
                questions.
              </p>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
