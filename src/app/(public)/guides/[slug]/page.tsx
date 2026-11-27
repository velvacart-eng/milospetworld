import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ContentArticle } from "@/components/content/content-article";
import { createDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { getContentBySlug } from "@/lib/db/catalogue";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

const GUIDE_KINDS = ["buying_guide", "educational_guide", "customer_need_guide"];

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
        <ContentArticle content={content} />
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
