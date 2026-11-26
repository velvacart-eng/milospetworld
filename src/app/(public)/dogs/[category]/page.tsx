import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ButtonLink } from "@/components/ui/button";
import { dogCategories, shopByNeeds } from "@/config/site";
import { categoryPageContent } from "@/config/category-pages";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";
import { AlertTriangle, ArrowRight, ClipboardCheck, Lightbulb, ShieldCheck } from "lucide-react";

export function generateStaticParams() {
  return dogCategories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const cat = dogCategories.find((c) => c.slug === category);
  if (!cat) return {};
  const content = categoryPageContent[cat.slug];
  return {
    title: `${cat.name} for Dogs`,
    description: content
      ? `${cat.description} — buying considerations, safety notes and honest research from ${"Milo's Pet World"}.`
      : cat.description,
    alternates: { canonical: absoluteUrl(cat.href) },
  };
}

export default async function DogCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const cat = dogCategories.find((c) => c.slug === category);
  if (!cat) notFound();
  const content = categoryPageContent[cat.slug];
  const relatedNeeds = shopByNeeds.filter((n) => n.href === cat.href);
  const relatedCats = (content?.relatedCategories ?? [])
    .map((slug) => dogCategories.find((c) => c.slug === slug))
    .filter((c): c is (typeof dogCategories)[number] => Boolean(c));

  const crumbs = [
    { name: "Home", url: absoluteUrl("/") },
    { name: "Dogs", url: absoluteUrl("/dogs") },
    { name: cat.name, url: absoluteUrl(cat.href) },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(crumbs)) }}
      />

      {/* Category hero */}
      <section className="border-b border-border bg-gradient-to-b from-soft-green to-cream">
        <Container className="py-12 sm:py-16">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Dogs", href: "/dogs" },
              { label: cat.name },
            ]}
          />
          <div className="mt-6 max-w-3xl">
            <Badge variant="soft" className="mb-4">
              Dog category
            </Badge>
            <Heading level={1}>{cat.name}</Heading>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{cat.description}</p>
          </div>
        </Container>
      </section>

      <Section>
        <Container className="max-w-4xl">
          {content ? (
            <div className="space-y-12">
              {/* Original introduction */}
              <div>
                <h2 className="text-2xl font-bold text-charcoal">About this category</h2>
                <p className="mt-4 leading-relaxed text-muted-foreground">{content.intro}</p>
              </div>

              {/* Relevant customer needs */}
              {relatedNeeds.length > 0 && (
                <div>
                  <h2 className="text-2xl font-bold text-charcoal">Common needs we see</h2>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {relatedNeeds.map((need) => (
                      <Link
                        key={need.slug}
                        href={need.href}
                        className="rounded-full border border-border bg-white px-4 py-2 text-sm font-medium text-charcoal transition-colors hover:border-primary/40 hover:text-primary"
                      >
                        {need.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Buying considerations */}
              <div>
                <h2 className="flex items-center gap-2 text-2xl font-bold text-charcoal">
                  <Lightbulb className="size-6 text-honey" aria-hidden />
                  What we evaluate before recommending
                </h2>
                <ul className="mt-4 space-y-3">
                  {content.buyingConsiderations.map((item) => (
                    <li key={item} className="flex gap-3 text-muted-foreground">
                      <ClipboardCheck className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Safety considerations */}
              <div className="rounded-[var(--radius-card)] border border-honey/40 bg-honey-light p-6">
                <h2 className="flex items-center gap-2 text-xl font-bold text-charcoal">
                  <ShieldCheck className="size-5 text-honey" aria-hidden />
                  Safety considerations
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {content.safetyConsiderations.map((item) => (
                    <li key={item} className="flex gap-3 text-sm text-charcoal/85">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-honey" aria-hidden />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Future product assessments — hidden until real data exists */}
              <p className="rounded-[var(--radius-card)] border border-dashed border-border bg-white p-6 text-sm text-muted-foreground">
                <strong className="text-charcoal">Product assessments coming soon.</strong> Our team
                is currently researching {cat.name.toLowerCase()} products. Published assessments
                will appear here after human editorial review — never rushed recommendations.
              </p>
            </div>
          ) : (
            <p className="text-muted-foreground">
              We&apos;re still developing the editorial content for this category.
            </p>
          )}
        </Container>
      </Section>

      {/* Related guides — hidden until real published guides exist */}
      {content?.relatedGuides && content.relatedGuides.length > 0 && (
        <Section className="pt-0">
          <Container className="max-w-4xl">
            <h2 className="text-xl font-bold text-charcoal">Related guides</h2>
            <ul className="mt-4 space-y-2">
              {content.relatedGuides.map((guide) => (
                <li key={guide.href}>
                  <Link
                    href={guide.href}
                    className="font-semibold text-primary hover:underline"
                  >
                    {guide.title}
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      )}

      {/* Related categories */}
      {relatedCats.length > 0 && (
        <Section className="bg-white pt-0">
          <Container className="max-w-4xl">
            <h2 className="text-xl font-bold text-charcoal">Related categories</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {relatedCats.map((rel) => (
                <Link
                  key={rel.slug}
                  href={rel.href}
                  className="group rounded-[var(--radius-card)] border border-border bg-cream p-5 transition-shadow hover:shadow-[var(--shadow-popover)]"
                >
                  <h3 className="font-bold text-charcoal group-hover:text-primary">{rel.name}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{rel.description}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                    Explore <ArrowRight className="size-4" />
                  </span>
                </Link>
              ))}
            </div>
            <div className="mt-8">
              <ButtonLink href="/how-we-research" variant="outline" size="sm">
                How our research works
              </ButtonLink>
            </div>
          </Container>
        </Section>
      )}
    </>
  );
}
