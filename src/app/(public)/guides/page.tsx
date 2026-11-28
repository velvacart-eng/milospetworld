import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ArticleCard } from "@/components/content/article-card";
import { ComingSoonPage, comingSoonMetadata } from "@/components/layout/coming-soon";
import { BookOpen, ArrowRight } from "lucide-react";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { GUIDE_KINDS } from "@/lib/db/home";
import type { ArticleCardData } from "@/components/content/article-card";
import { pageMetadata } from "@/lib/seo";
import { categoryImages } from "@/config/assets";
import { GUIDE_CONTEXT } from "@/config/guide-context";
import { licensedPhotosEnabled } from "@/lib/media";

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

function coverFor(slug: string): string | null {
  if (!licensedPhotosEnabled()) return null;
  const ctx = GUIDE_CONTEXT[slug];
  return ctx ? (categoryImages[ctx.categorySlug] ?? null) : null;
}

async function listGuides(): Promise<ArticleCardData[]> {
  if (!isSupabaseConfigured()) return [];
  const db = await createPublicDbClient();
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
    imageUrl: coverFor(c.slug ?? ""),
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
  const featured = guides[0]!;
  const rest = guides.slice(1);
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

        {/* Featured story — the newest guide gets editorial prominence */}
        <Link
          href={`/guides/${featured.slug}`}
          className="group mt-10 grid overflow-hidden rounded-[var(--radius-card)] border border-border bg-white shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-popover)] lg:grid-cols-[1.2fr_1fr]"
        >
          {featured.imageUrl ? (
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-soft-green lg:aspect-auto">
              <Image
                src={featured.imageUrl}
                alt={featured.title}
                fill
                sizes="(max-width: 1024px) 100vw, 55vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
          ) : (
            <div className="flex aspect-[16/10] items-center justify-center bg-gradient-to-br from-soft-green to-cream lg:aspect-auto">
              <BookOpen className="size-16 text-primary/30" aria-hidden />
            </div>
          )}
          <div className="flex flex-col justify-center gap-3 p-6 sm:p-8">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-honey">
              Featured guide
            </p>
            <h2 className="font-heading text-2xl font-extrabold leading-snug text-charcoal group-hover:text-primary sm:text-3xl">
              {featured.title}
            </h2>
            {featured.excerpt && (
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                {featured.excerpt}
              </p>
            )}
            <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
              Read the guide <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </Link>

        {rest.length > 0 && (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((g) => (
              <ArticleCard key={g.slug} article={g} />
            ))}
          </div>
        )}
      </Container>
    </Section>
  );
}
