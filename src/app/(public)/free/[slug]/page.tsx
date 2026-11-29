import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { renderMarkdownBlocks } from "@/components/content/content-article";
import { LeadMagnetCapture } from "@/components/lead-magnet/capture";
import { PrintButton } from "@/components/lead-magnet/print-button";
import { LEAD_MAGNETS, getLeadMagnet } from "@/config/lead-magnets";
import { pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return LEAD_MAGNETS.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const magnet = getLeadMagnet(slug);
  if (!magnet) return {};
  return pageMetadata({
    title: magnet.title,
    description: magnet.description,
    path: `/free/${magnet.slug}`,
  });
}

export default async function LeadMagnetPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const magnet = getLeadMagnet(slug);
  if (!magnet) notFound();

  return (
    <Section className="pt-10 print:pt-0">
      <Container>
        <div className="print:hidden">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Free Guides", href: "/free" },
              { label: magnet.title },
            ]}
            className="mb-8"
          />
        </div>

        <header className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary print:hidden">
            Free guide
          </p>
          <Heading level={1} className="mt-3">{magnet.title}</Heading>
          <p className="mt-4 text-lg text-muted-foreground">{magnet.tagline}</p>
        </header>

        {/* Email capture — hidden when printing */}
        <div className="mt-8 max-w-3xl rounded-[var(--radius-card)] border border-border bg-cream/50 p-5 print:hidden">
          <h2 className="text-base font-bold text-charcoal">Get this guide by email</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            We&apos;ll send you this guide plus new free resources as we publish them.
          </p>
          <div className="mt-3">
            <LeadMagnetCapture magnet={magnet.slug} source={`/free/${magnet.slug}`} />
          </div>
        </div>

        {/* Printable document */}
        <article className="prose-milo mt-10 max-w-3xl rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)] sm:p-10 print:border-0 print:p-0 print:shadow-none">
          <div className="mb-8 border-b border-border pb-6 print:mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Milo&apos;s Pet World — free guide
            </p>
            <h2 className="mt-2 text-2xl font-bold text-charcoal">{magnet.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{magnet.tagline}</p>
          </div>
          <div className="text-charcoal">{renderMarkdownBlocks(magnet.body)}</div>
          <footer className="mt-10 border-t border-border pt-6 text-xs text-muted-foreground">
            <p>
              Published by Milo&apos;s Pet World — independent dog product reviews and
              evidence-based care guides. This guide is free to use and share; please
              link back to milospetworld.com.
            </p>
          </footer>
        </article>

        <div className="mt-8 flex flex-wrap items-center gap-3 print:hidden">
          <PrintButton />
          <Link href="/free" className="text-sm font-semibold text-primary hover:underline">
            ← All free guides
          </Link>
        </div>
      </Container>
    </Section>
  );
}
