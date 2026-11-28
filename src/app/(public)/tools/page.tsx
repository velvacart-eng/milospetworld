import Link from "next/link";
import { EditorialBanner } from "@/components/content/editorial-banner";
import { pageArtwork } from "@/config/editorial-art";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { pageMetadata } from "@/lib/seo";
import { Wrench, ArrowRight } from "lucide-react";

export const metadata = pageMetadata({
  title: "Pet Tools",
  description: "Free interactive tools for dog owners — product finder, checklists and more from Milo's Pet World.",
  path: "/tools",
});

export default function ToolsPage() {
  return (
    <Section className="pt-10">
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Tools" },
          ]}
          className="mb-8"
        />
        <header className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Free tools
          </p>
          <Heading level={1} className="mt-3">Tools for dog owners</Heading>
          <p className="mt-4 text-lg text-muted-foreground">
            Practical, no-signup utilities built on the same research that powers our reviews.
          </p>
          <EditorialBanner src={pageArtwork.tools} />
        </header>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          <Link
            href="/tools/dog-product-finder"
            className="group rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)] transition-transform hover:-translate-y-0.5"
          >
            <Wrench className="size-7 text-primary" aria-hidden />
            <h2 className="mt-3 text-lg font-bold text-charcoal group-hover:text-primary">
              Dog Product Finder
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Answer a few questions about your dog and get honest matches from our reviewed
              catalogue — with reasons for every pick.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
              Find my dog&apos;s matches <ArrowRight className="size-3.5" aria-hidden />
            </span>
          </Link>
          <div className="rounded-[var(--radius-card)] border border-dashed border-border bg-cream/50 p-6">
            <Wrench className="size-7 text-muted-foreground" aria-hidden />
            <h2 className="mt-3 text-lg font-bold text-charcoal">More tools coming</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Puppy checklists, harness sizing guides and feeding calculators are in
              development.
            </p>
          </div>
        </div>
      </Container>
    </Section>
  );
}
