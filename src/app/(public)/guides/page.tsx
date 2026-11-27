import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ArticleCard } from "@/components/content/article-card";
import { ComingSoonPage, comingSoonMetadata } from "@/components/layout/coming-soon";
import { BookOpen } from "lucide-react";
import { createDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { GUIDE_KINDS } from "@/lib/db/home";
import type { ArticleCardData } from "@/components/content/article-card";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  if ((await listGuides()).length === 0) return comingSoonMetadata;
  return pageMetadata({
    title: "Buying Guides",
    description:
      "Evidence-based guides to choosing dog products — from harness sizing to crate training.",
    path: "/guides",
  });
}

async function listGuides(): Promise<ArticleCardData[]> {
  if (!isSupabaseConfigured()) return [];
  const db = await createDbClient();
  if (!db) return [];
  const { data, error } = await db
    .from("public_content")
    .select("slug,title,excerpt,first_published_at,last_substantive_update_at")
    .in("kind", GUIDE_KINDS)
    .order("first_published_at", { ascending: false, nullsFirst: false });
  if (error) return [];
  return (data ?? []).map((c: { slug: string | null; title: string | null; excerpt: string | null; first_published_at: string | null; last_substantive_update_at: string | null }) => ({
    slug: c.slug ?? "",
    title: c.title ?? "",
    excerpt: c.excerpt ?? undefined,
    publishedAt: c.first_published_at ?? undefined,
    lastReviewedAt: c.last_substantive_update_at ?? undefined,
    basePath: "/guides" as const,
  }));
}

export default async function GuidesPage() {
  const guides = await listGuides();
  if (guides.length === 0) {
    return (
      <ComingSoonPage
        icon={BookOpen}
        title="Buying Guides"
        description="Evidence-based guides to choosing dog products — from harness sizing to crate training. Our first guides are in editorial review."
      />
    );
  }
  return (
    <Section className="pt-10 sm:pt-14">
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Buying Guides" },
          ]}
          className="mb-6"
        />
        <header className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">
            Evidence-based
          </p>
          <h1 className="mt-2 font-heading text-3xl font-extrabold text-charcoal sm:text-4xl">
            Buying Guides
          </h1>
          <p className="mt-3 text-muted-foreground">
            Practical, researched guides to choosing dog products with confidence.
          </p>
        </header>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {guides.map((g) => (
            <ArticleCard key={g.slug} article={g} />
          ))}
        </div>
      </Container>
    </Section>
  );
}
