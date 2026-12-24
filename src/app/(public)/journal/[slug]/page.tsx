import type { Metadata } from "next";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { guideCover } from "@/lib/guide-art";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ContentArticle } from "@/components/content/content-article";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { getContentBySlug } from "@/lib/db/catalogue";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import { GUIDE_CONTEXT } from "@/config/guide-context";
import { KeepExploring } from "@/components/content/keep-exploring";
import { ContentSidebar } from "@/components/content/content-sidebar";

export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}

type Params = Promise<{ slug: string }>;

async function load(slug: string) {
  if (!isSupabaseConfigured()) return null;
  const db = await createPublicDbClient();
  if (!db) return null;
  return getContentBySlug(db, slug, "journal_article");
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const content = await load(slug);
  if (!content) return {};
  return pageMetadata({
    title: content.title ?? "Journal",
    description:
      content.excerpt ??
      `An article from The Happy Pet Journal on ${"Milo's Pet World"}.`,
    path: `/journal/${slug}`,
  });
}

export default async function JournalArticlePage({ params }: { params: Params }) {
  const { slug } = await params;
  const content = await load(slug);
  if (!content) notFound();
  return (
    <Section className="pt-10">
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "The Happy Pet Journal", href: "/journal" },
            { label: content.title ?? "Article" },
          ]}
          className="mb-8"
        />
        <EditorialBanner src={guideCover(slug, "journal")} />
        <div className="mt-8 grid gap-12 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <ContentArticle content={content} />
          </div>
          <ContentSidebar />
        </div>
        {GUIDE_CONTEXT[slug] && <KeepExploring ctx={GUIDE_CONTEXT[slug]} />}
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
              mainEntityOfPage: absoluteUrl(`/journal/${slug}`),
            }),
          }}
        />
      </Container>
    </Section>
  );
}
