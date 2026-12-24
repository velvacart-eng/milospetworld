import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ContentArticle } from "@/components/content/content-article";
import { ContentSidebar } from "@/components/content/content-sidebar";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { guideCover } from "@/lib/guide-art";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { getContentBySlug } from "@/lib/db/catalogue";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}

const GUIDE_KINDS = ["buying_guide", "educational_guide", "customer_need_guide"];

import { GUIDE_CONTEXT } from "@/config/guide-context";
import { KeepExploring } from "@/components/content/keep-exploring";

const infographicDescriptions: Record<string, string> = {
  "best-automatic-pet-feeders": "Automatic feeders. Portion control, Set schedules, Easy cleaning.",
  "best-dog-puzzle-toys-for-mental-stimulation": "Puzzle toys. Mental exercise, Slow eating, Durable build.",
  "best-fetch-toys-for-dogs": "Fetch toys. Easy to throw, Built to last, Water friendly.",
  "essential-dog-grooming-tools-for-home-use": "Grooming tools. Match the brush, Nail care, Go gentle.",
  "essential-puppy-supplies-new-dog-owners": "Puppy essentials. Safe chews, Crate and bed, First-aid kit.",
  "how-to-choose-a-comfortable-dog-bed": "Comfortable beds. Measure your dog, Supportive foam, Washable cover.",
  "how-to-choose-a-no-pull-dog-harness": "No-pull harnesses. Front clip option, Padded fit, Reflective trim.",
  "how-to-choose-an-online-dog-training-program": "Online training. Clear curriculum, Reward-based, Refund policy.",
  "how-to-choose-the-right-dog-harness": "Choosing a harness. Measure first, Check clip points, Adjustable fit.",
};

type Params = Promise<{ slug: string }>;

async function load(slug: string) {
  if (!isSupabaseConfigured()) return null;
  const db = await createPublicDbClient();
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
        <div className="mb-8"><EditorialBanner src={guideCover(slug)} /></div>
        <div className="grid gap-12 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <ContentArticle content={content} />
            {infographicDescriptions[slug] && (
              <Image
                src={`/graphics/infographics/${slug}.webp`}
                alt={infographicDescriptions[slug]}
                width={1200}
                height={800}
                className="mx-auto mt-8 h-auto w-full max-w-3xl rounded-[var(--radius-card)]"
              />
            )}
            {ctx && <KeepExploring ctx={ctx} />}
          </div>
          <ContentSidebar />
        </div>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Article",
              headline: content.title,
              ...(content.excerpt ? { description: content.excerpt } : {}),
              author: {
                "@type": "Organization",
                name: "Milo's Pet World",
                url: absoluteUrl("/"),
              },
              publisher: {
                "@type": "Organization",
                name: "Milo's Pet World",
                url: absoluteUrl("/"),
              },
              datePublished:
                content.first_published_at ??
                content.last_substantive_update_at ??
                undefined,
              dateModified: content.last_substantive_update_at ?? undefined,
              mainEntityOfPage: absoluteUrl(`/guides/${slug}`),
            }),
          }}
        />
      </Container>
    </Section>
  );
}
