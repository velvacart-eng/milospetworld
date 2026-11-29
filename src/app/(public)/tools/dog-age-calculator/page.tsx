import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { pageArtwork } from "@/config/editorial-art";
import { DogAgeCalculator } from "@/components/tools/dog-age-calculator";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Dog Age Calculator — Dog Years to Human Years",
  description:
    "Free dog age calculator — convert your dog's age to human years by size and life stage, with care guidance for puppies, adults and seniors.",
  path: "/tools/dog-age-calculator",
});

export default function DogAgeCalculatorPage() {
  return (
    <Section className="pt-10">
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Tools", href: "/tools" },
            { label: "Dog Age Calculator" },
          ]}
          className="mb-8"
        />
        <header className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Free tool</p>
          <Heading level={1} className="mt-3">Dog age calculator</Heading>
          <p className="mt-4 text-lg text-muted-foreground">
            Find out how old your dog is in human years — adjusted for size, since small dogs
            age more slowly than giant breeds.
          </p>
        </header>
        <div className="mt-8 max-w-3xl">
          <DogAgeCalculator />
        </div>
        <div className="mt-10 max-w-3xl">
          <EditorialBanner src={pageArtwork.tools} />
        </div>
      </Container>
    </Section>
  );
}
