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
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Free tools
          </p>
          <Heading level={1} className="mt-3">Tools for dog owners</Heading>
          <p className="mt-4 text-lg text-muted-foreground">
            Practical, no-signup utilities built on the same research that powers our reviews.
          </p>
        </header>
        <EditorialBanner src={pageArtwork.tools} />
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {[
            {
              href: "/tools/dog-product-finder",
              title: "Dog Product Finder",
              desc: "Answer a few questions about your dog and get honest matches from our reviewed catalogue — with reasons for every pick.",
            },
            {
              href: "/tools/dog-age-calculator",
              title: "Dog Age Calculator",
              desc: "Convert your dog's age to human years — adjusted for size, since small dogs age more slowly than giants.",
            },
            {
              href: "/tools/dog-feeding-calculator",
              title: "Feeding Calculator",
              desc: "Estimate daily calories and portion size from weight, life stage, activity and neuter status.",
            },
            {
              href: "/tools/dog-body-condition",
              title: "Body Condition Checker",
              desc: "Answer 3 questions to estimate your dog's 1–9 body condition score and get weight guidance.",
            },
          ].map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="group rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)] transition-transform hover:-translate-y-0.5"
            >
              <Wrench className="size-7 text-primary" aria-hidden />
              <h2 className="mt-3 text-lg font-bold text-charcoal group-hover:text-primary">
                {t.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.desc}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                Open tool <ArrowRight className="size-3.5" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
        <div className="mt-6 rounded-[var(--radius-card)] border border-primary/25 bg-primary-soft/40 px-6 py-5">
          <h2 className="text-base font-bold text-charcoal">Prefer checklists? Try our free guides</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Printable puppy checklists, food safety guides and vet visit prep kits — free, no signup.{" "}
            <Link href="/free" className="font-semibold text-primary hover:underline">
              Browse free guides →
            </Link>
          </p>
        </div>
      </Container>
    </Section>
  );
}
