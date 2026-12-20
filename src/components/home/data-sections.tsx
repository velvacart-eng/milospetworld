import Image from "next/image";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { ProductCard, type ProductCardData } from "@/components/products/product-card";
import { ArticleCard, type ArticleCardData } from "@/components/content/article-card";
import { ArrowRight } from "lucide-react";
import { journalCategories } from "@/config/site";
import { comparisonIllustration } from "@/config/illustration-index";
import { pageArtwork } from "@/config/editorial-art";

/**
 * Data-driven homepage sections. Each returns null when it has no genuine
 * content — empty grids and placeholder cards are never rendered.
 * Wire real data in when SPEC-04/05/13/15/20 ship.
 */

export function MilosPicks({ picks }: { picks: ProductCardData[] }) {
  if (picks.length === 0) return null;
  return (
    <Section>
      <Container>
        <SectionHeader
          eyebrow="Milo's Picks"
          title="Editor's chosen essentials"
          description="A small set of products our editors would actually buy — updated as research evolves."
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {picks.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function FeaturedComparisons({
  comparisons,
}: {
  comparisons: { slug: string; title: string; summary?: string | null }[];
}) {
  if (comparisons.length === 0) return null;
  return (
    <Section className="bg-white">
      <Container>
        <SectionHeader
          eyebrow="Head-to-head"
          title="Featured comparisons"
          description="Side-by-side verdicts on the products dog owners ask about most."
          href="/compare"
          linkLabel="All comparisons"
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {comparisons.map((c) => (
            <a
              key={c.slug}
              href={`/compare/${c.slug}`}
              className="group overflow-hidden rounded-[var(--radius-card)] border border-border bg-cream transition-shadow hover:shadow-[var(--shadow-popover)]"
            >
              <div className="relative aspect-[16/9] bg-soft-green">
                <Image
                  src={comparisonIllustration(c.slug) ?? pageArtwork.compare}
                  alt={c.title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover"
                />
              </div>
              <div className="p-6">
                <h3 className="font-bold text-charcoal group-hover:text-primary">{c.title}</h3>
                {c.summary && (
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{c.summary}</p>
                )}
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                  Read comparison <ArrowRight className="size-4" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function FeaturedGuides({ guides }: { guides: ArticleCardData[] }) {
  if (guides.length === 0) return null;
  return (
    <Section>
      <Container>
        <SectionHeader
          eyebrow="Learn"
          title="Featured buying guides"
          description="Evidence-based guides to choosing dog products with confidence."
          href="/guides"
          linkLabel="All guides"
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {guides.map((g) => (
            <ArticleCard key={g.slug} article={{ ...g, basePath: "/guides" }} />
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function JournalSection({ articles }: { articles: ArticleCardData[] }) {
  if (articles.length === 0) return null;
  return (
    <Section className="bg-white">
      <Container>
        <SectionHeader
          eyebrow="The Happy Pet Journal"
          title="Stories & field notes"
          description="Practical dog care writing across training, play, grooming, feeding, travel and everyday care."
          href="/journal"
          linkLabel="Visit the journal"
        />
        <div className="mt-6 flex flex-wrap gap-2">
          {journalCategories.map((cat) => (
            <Badge key={cat} variant="outline">
              {cat}
            </Badge>
          ))}
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <ArticleCard key={a.slug} article={{ ...a, basePath: "/journal" }} />
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function FreeTools({
  tools,
}: {
  tools: { slug: string; title: string; description: string }[];
}) {
  if (tools.length === 0) return null;
  return (
    <Section>
      <Container>
        <SectionHeader
          eyebrow="Free tools"
          title="Pet tools worth using"
          description="Interactive helpers for everyday dog decisions — no signup required."
          href="/tools"
          linkLabel="All tools"
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((t) => (
            <a
              key={t.slug}
              href={`/tools/${t.slug}`}
              className="group rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-popover)]"
            >
              <h3 className="font-bold text-charcoal group-hover:text-primary">{t.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.description}</p>
            </a>
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function NewsletterSection({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;
  return (
    <Section>
      <Container>
        <div className="rounded-[var(--radius-card)] border border-border bg-white p-8 text-center shadow-[var(--shadow-card)] sm:p-12">
          <Badge variant="honey" className="mb-4">
            Newsletter
          </Badge>
          <Heading level={2}>Join Milo&apos;s World</Heading>
          <p className="mx-auto mt-3 max-w-md text-muted-foreground">
            Get helpful pet tips, product discoveries and practical ideas for a happier life with
            your best friend.
          </p>
          {/* Subscription UI renders only when a consent-aware backend is configured (SPEC-17+).
              No email capture, no fake subscriber counts. */}
        </div>
      </Container>
    </Section>
  );
}

function SectionHeader({
  eyebrow,
  title,
  description,
  href,
  linkLabel,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <Badge variant="soft" className="mb-3">
          {eyebrow}
        </Badge>
        <Heading level={2}>{title}</Heading>
        {description && <p className="mt-3 text-muted-foreground">{description}</p>}
      </div>
      {href && linkLabel && (
        <ButtonLink href={href} variant="ghost">
          {linkLabel} <ArrowRight className="size-4" />
        </ButtonLink>
      )}
    </div>
  );
}
