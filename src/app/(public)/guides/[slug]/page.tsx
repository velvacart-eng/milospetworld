import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ContentArticle } from "@/components/content/content-article";
import { categoryImages } from "@/config/assets";
import { licensedPhotosEnabled } from "@/lib/media";
import { createDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { getContentBySlug } from "@/lib/db/catalogue";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

const GUIDE_KINDS = ["buying_guide", "educational_guide", "customer_need_guide"];

/**
 * Editorial context per published guide: licensed cover photo (category
 * image) + useful internal links. Published bodies are immutable, so
 * internal linking lives here in the template.
 */
const GUIDE_CONTEXT: Record<
  string,
  { categorySlug: string; categoryName: string; related: { slug: string; title: string }[] }
> = {
  "essential-puppy-supplies-new-dog-owners": {
    categorySlug: "training",
    categoryName: "Training",
    related: [
      { slug: "how-to-choose-the-right-dog-harness", title: "How to Choose the Right Dog Harness" },
      { slug: "essential-dog-grooming-tools-for-home-use", title: "Essential Dog Grooming Tools for Home Use" },
    ],
  },
  "how-to-choose-the-right-dog-harness": {
    categorySlug: "walking-travel",
    categoryName: "Walking & Travel",
    related: [
      { slug: "how-to-keep-your-dog-mentally-stimulated", title: "How to Keep Your Dog Mentally Stimulated" },
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
    ],
  },
  "how-to-keep-your-dog-mentally-stimulated": {
    categorySlug: "toys-enrichment",
    categoryName: "Toys & Enrichment",
    related: [
      { slug: "how-to-choose-the-right-dog-harness", title: "How to Choose the Right Dog Harness" },
      { slug: "essential-dog-grooming-tools-for-home-use", title: "Essential Dog Grooming Tools for Home Use" },
    ],
  },
  "essential-dog-grooming-tools-for-home-use": {
    categorySlug: "grooming",
    categoryName: "Grooming & Hygiene",
    related: [
      { slug: "how-to-choose-a-comfortable-dog-bed", title: "How to Choose a Comfortable Dog Bed" },
      { slug: "how-to-keep-your-dog-mentally-stimulated", title: "How to Keep Your Dog Mentally Stimulated" },
    ],
  },
  "how-to-choose-a-comfortable-dog-bed": {
    categorySlug: "beds-comfort",
    categoryName: "Beds & Comfort",
    related: [
      { slug: "essential-dog-grooming-tools-for-home-use", title: "Essential Dog Grooming Tools for Home Use" },
      { slug: "essential-puppy-supplies-new-dog-owners", title: "Essential Puppy Supplies for New Dog Owners" },
    ],
  },
};

type Params = Promise<{ slug: string }>;

async function load(slug: string) {
  if (!isSupabaseConfigured()) return null;
  const db = await createDbClient();
  if (!db) return null;
  return getContentBySlug(db, slug, GUIDE_KINDS);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const content = await load(slug);
  if (!content) return {};
  return pageMetadata({
    title: content.title ?? "Guide",
    description:
      content.excerpt ??
      `A researched buying guide from ${"Milo's Pet World"}.`,
    path: `/guides/${slug}`,
  });
}

export default async function GuidePage({ params }: { params: Params }) {
  const { slug } = await params;
  const content = await load(slug);
  if (!content) notFound();
  const ctx = GUIDE_CONTEXT[slug];
  const cover =
    ctx && licensedPhotosEnabled() ? categoryImages[ctx.categorySlug] : null;
  return (
    <Section className="pt-10">
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Buying Guides", href: "/guides" },
            { label: content.title ?? "Guide" },
          ]}
          className="mb-8"
        />
        {cover && (
          <div className="relative mb-8 aspect-[16/7] w-full overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-card)]">
            <Image
              src={cover}
              alt={`${ctx!.categoryName} — related photography`}
              fill
              priority={false}
              sizes="(max-width: 1024px) 100vw, 768px"
              className="object-cover"
            />
          </div>
        )}
        <ContentArticle content={content} />
        {ctx && (
          <nav
            aria-label="Keep exploring"
            className="mt-12 rounded-[var(--radius-card)] border border-border bg-soft-green/50 p-6"
          >
            <h2 className="text-lg font-bold text-charcoal">Keep exploring</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href={`/dogs/${ctx.categorySlug}`} className="font-semibold text-primary hover:underline">
                  Browse {ctx.categoryName} products and guides →
                </Link>
              </li>
              <li>
                <Link href="/products" className="font-semibold text-primary hover:underline">
                  See our researched product picks →
                </Link>
              </li>
              {ctx.related.map((r) => (
                <li key={r.slug}>
                  <Link href={`/guides/${r.slug}`} className="text-muted-foreground hover:text-primary hover:underline">
                    {r.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Article",
              headline: content.title,
              ...(content.excerpt ? { description: content.excerpt } : {}),
              dateModified: content.last_substantive_update_at ?? undefined,
              mainEntityOfPage: absoluteUrl(`/guides/${slug}`),
            }),
          }}
        />
      </Container>
    </Section>
  );
}
