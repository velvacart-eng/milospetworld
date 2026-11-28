import type { Metadata } from "next";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { pageArtwork } from "@/config/editorial-art";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { BreedBrowser } from "@/components/breeds/breed-browser";
import { breeds } from "@/config/breeds";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "Dog Breed Guides",
  description:
    "Breed profiles for popular dogs — size, energy, grooming, training and the products that suit each breed. Honest, researched guidance for every dog owner.",
  path: "/dog-breeds",
});

const crumbs = [
  { name: "Home", url: absoluteUrl("/") },
  { name: "Dog Breeds", url: absoluteUrl("/dog-breeds") },
];

export default function DogBreedsPage() {
  return (
    <Section className="pt-10">
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Dog Breeds" },
          ]}
          className="mb-8"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(crumbs)) }}
        />

        <header className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Breed discovery
          </p>
          <Heading level={1} className="mt-3">
            Find your breed — or your next one
          </Heading>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Every dog is an individual, but breed tendencies matter when choosing toys,
            gear and routines. These profiles cover size, energy, grooming and training
            so you can match products to the dog in front of you — not a stereotype.
          </p>
          <EditorialBanner src={pageArtwork.breeds} />
        </header>

        <div className="mt-10">
          <BreedBrowser breeds={breeds} />
        </div>

        <p className="mt-10 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Breed profiles describe general characteristics — they are not veterinary or
          behavioural advice, and no two dogs of the same breed are identical. Always
          consider your individual dog&apos;s size, age, health and temperament. Product
          suggestions link only to items we have researched and reviewed.
        </p>
      </Container>
    </Section>
  );
}
