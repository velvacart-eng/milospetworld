import type { Metadata } from "next";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { pageArtwork } from "@/config/editorial-art";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Heading } from "@/components/ui/heading";
import { ArticleCard } from "@/components/content/article-card";
import { ComingSoonPage, comingSoonMetadata } from "@/components/layout/coming-soon";
import { Newspaper } from "lucide-react";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import type { ArticleCardData } from "@/components/content/article-card";
import { pageMetadata } from "@/lib/seo";
import { guideCover } from "@/lib/guide-art";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  if ((await listArticles()).length === 0) return comingSoonMetadata;
  return pageMetadata({
    title: "The Happy Pet Journal",
    description:
      "Stories, research notes and practical dog care writing from the Milo's Pet World team.",
    path: "/journal",
  });
}

async function listArticles(): Promise<ArticleCardData[]> {
  if (!isSupabaseConfigured()) return [];
  const db = await createPublicDbClient();
  if (!db) return [];
  const { data, error } = await db
    .from("public_content")
    .select("slug,title,excerpt,first_published_at,last_substantive_update_at")
    .eq("kind", "journal_article")
    .order("first_published_at", { ascending: false, nullsFirst: false });
  if (error) return [];
  return (data ?? []).map((c: { slug: string | null; title: string | null; excerpt: string | null; first_published_at: string | null; last_substantive_update_at: string | null }) => ({
    slug: c.slug ?? "",
    title: c.title ?? "",
    excerpt: c.excerpt ?? undefined,
    publishedAt: c.first_published_at ?? undefined,
    lastReviewedAt: c.last_substantive_update_at ?? undefined,
    imageUrl: guideCover(c.slug ?? "", "journal"),
    basePath: "/journal" as const,
  }));
}

export default async function JournalPage() {
  const articles = await listArticles();
  if (articles.length === 0) {
    return (
      <ComingSoonPage
        icon={Newspaper}
          artwork={pageArtwork.journal}
        title="The Happy Pet Journal"
        description="Stories, research notes and practical dog care writing from the Milo's Pet World team. Launching soon."
      />
    );
  }
  return (
    <Section className="pt-10 sm:pt-14">
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Journal" },
          ]}
          className="mb-6"
        />
        <header className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">
            From the team
          </p>
          <Heading level={1} className="mt-2">
            The Happy Pet Journal
          </Heading>
          <p className="mt-3 text-muted-foreground">
            Stories, research notes and practical dog care writing.
          </p>
          <EditorialBanner src={pageArtwork.journal} />
        </header>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <ArticleCard key={a.slug} article={a} />
          ))}
        </div>
      </Container>
    </Section>
  );
}
