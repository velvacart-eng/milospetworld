import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { pageMetadata } from "@/lib/seo";
import { LEAD_MAGNETS } from "@/config/lead-magnets";
import { Download, ArrowRight } from "lucide-react";

export const metadata = pageMetadata({
  title: "Free Dog Care Guides & Checklists",
  description:
    "Free downloadable guides for dog owners — new puppy checklist, dog food safety, first-30-days plan and vet visit prep. No signup required to read.",
  path: "/free",
});

export default function FreeGuidesPage() {
  return (
    <Section className="pt-10">
      <Container>
        <Breadcrumb
          items={[{ label: "Home", href: "/" }, { label: "Free Guides" }]}
          className="mb-8"
        />
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Free guides
          </p>
          <Heading level={1} className="mt-3">Free dog care guides &amp; checklists</Heading>
          <p className="mt-4 text-lg text-muted-foreground">
            Practical, printable resources from our editorial team — read them free, download
            them to keep, or print them for the fridge.
          </p>
        </header>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {LEAD_MAGNETS.map((m) => (
            <Link
              key={m.slug}
              href={`/free/${m.slug}`}
              className="group rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)] transition-transform hover:-translate-y-0.5"
            >
              <Download className="size-7 text-primary" aria-hidden />
              <h2 className="mt-3 text-lg font-bold text-charcoal group-hover:text-primary">
                {m.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {m.tagline}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                Get the guide <ArrowRight className="size-3.5" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-10 text-sm text-muted-foreground">
          Prefer articles? Browse our{" "}
          <Link href="/guides" className="font-semibold text-primary hover:underline">
            buying guides
          </Link>{" "}
          and{" "}
          <Link href="/journal" className="font-semibold text-primary hover:underline">
            journal
          </Link>
          .
        </p>
      </Container>
    </Section>
  );
}
