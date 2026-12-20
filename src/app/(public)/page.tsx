import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { AffiliateDisclosure } from "@/components/layout/affiliate-disclosure";
import { siteConfig } from "@/config/site";
import { pageMetadata } from "@/lib/seo";
import { HomeFaq, HOME_FAQ } from "@/components/home/faq";
import { Hero } from "@/components/home/hero";
import {
  AboutStrip,
  ShopByNeedTiles,
  TrainingResources,
  TrustBar,
} from "@/components/home/sections";
import {
  FeaturedComparisons,
  FeaturedGuides,
  FreeTools,
  JournalSection,
  MilosPicks,
  NewsletterSection,
} from "@/components/home/data-sections";
import { PhotoCredits } from "@/components/home/photo-credits";
import { getHomeArticles, getHomeComparisons, getHomeGuides, getHomePicks } from "@/lib/db/home";

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  // matches the hero H1 — title/H1 keyword alignment (audit fix)
  title: "Find the Best for Your Best Friend",
  description: siteConfig.description,
  path: "/",
});

/**
 * Homepage section order (SPEC-02 §9). Data-driven sections receive empty
 * arrays until genuine content ships (SPEC-04+) and render nothing —
 * no empty grids, fake cards or placeholder products.
 */
export default async function HomePage() {
  const [picks, guides, articles, comparisons] = await Promise.all([
    getHomePicks(),
    getHomeGuides(),
    getHomeArticles(),
    getHomeComparisons(),
  ]);
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <Hero />
      <TrustBar />
      <ShopByNeedTiles />

      {/* Data-driven sections — populated from published content only;
          render nothing until editorial approval publishes real items. */}
      <MilosPicks picks={picks} />
      <TrainingResources />
      <FeaturedComparisons comparisons={comparisons} />
      <FeaturedGuides guides={guides} />
      <FreeTools
        tools={[
          {
            slug: "dog-product-finder",
            title: "Dog Product Finder",
            description: "Answer a few questions about your dog and get personalized product matches with honest reasons.",
          },
        ]}
      />
      <JournalSection articles={articles} />
      <NewsletterSection enabled={false} />

      {/* Affiliate transparency — always visible */}
      <Section className="pt-0">
        <Container className="max-w-3xl">
          <AffiliateDisclosure />
        </Container>
      </Section>

      <HomeFaq />
      <AboutStrip />
      <PhotoCredits />
    </>
  );
}
