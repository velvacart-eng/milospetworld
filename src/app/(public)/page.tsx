import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { AffiliateDisclosure } from "@/components/layout/affiliate-disclosure";
import { siteConfig } from "@/config/site";
import { pageMetadata } from "@/lib/seo";
import { Hero } from "@/components/home/hero";
import {
  AboutStrip,
  DiscoverByNeed,
  ExploreByCategory,
  PrinciplesStrip,
  TrainingResources,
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
import { getHomeArticles, getHomeGuides, getHomePicks } from "@/lib/db/home";

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  title: siteConfig.tagline,
  description: siteConfig.description,
  path: "/",
});

/**
 * Homepage section order (SPEC-02 §9). Data-driven sections receive empty
 * arrays until genuine content ships (SPEC-04+) and render nothing —
 * no empty grids, fake cards or placeholder products.
 */
export default async function HomePage() {
  const [picks, guides, articles] = await Promise.all([
    getHomePicks(),
    getHomeGuides(),
    getHomeArticles(),
  ]);
  return (
    <>
      <Hero />
      <PrinciplesStrip />
      <ExploreByCategory />
      <DiscoverByNeed />

      {/* Data-driven sections — populated from published content only;
          render nothing until editorial approval publishes real items. */}
      <MilosPicks picks={picks} />
      <TrainingResources />
      <FeaturedComparisons comparisons={[]} />
      <FeaturedGuides guides={guides} />
      <FreeTools tools={[]} />
      <JournalSection articles={articles} />
      <NewsletterSection enabled={false} />

      {/* Affiliate transparency — always visible */}
      <Section className="pt-0">
        <Container className="max-w-3xl">
          <AffiliateDisclosure />
        </Container>
      </Section>

      <AboutStrip />
      <PhotoCredits />
    </>
  );
}
