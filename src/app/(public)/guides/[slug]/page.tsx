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
              {ctx.related.map((r) => {
                const relCtx = GUIDE_CONTEXT[r.slug];
                const relCover =
                  relCtx && licensedPhotosEnabled()
                    ? categoryImages[relCtx.categorySlug]
                    : null;
                return (
                  <li key={r.slug}>
                    <Link
                      href={`/guides/${r.slug}`}
                      className="group flex items-center gap-3 rounded-lg p-2 -mx-2 transition-colors hover:bg-white"
                    >
                      {relCover && (
                        <span className="relative size-14 shrink-0 overflow-hidden rounded-md bg-soft-green">
                          <Image
                            src={relCover}
                            alt=""
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        </span>
                      )}
                      <span className="text-sm text-muted-foreground group-hover:text-primary group-hover:underline">
                        {r.title}
                      </span>
                    </Link>
                  </li>
                );
              })}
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
