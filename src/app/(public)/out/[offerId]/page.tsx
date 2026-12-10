import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { ButtonLink } from "@/components/ui/button";
import { resolveOutboundOffer } from "@/lib/affiliates/outbound";
import { createPublicDbClient } from "@/lib/db/client";
import { LEAD_MAGNETS } from "@/config/lead-magnets";
import { pageMetadata } from "@/lib/seo";
import { ArrowRight, Download, ExternalLink, Gift } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Your free dog care guides",
  description: "Thanks for clicking through — grab your free Milo's Pet World care guides before you continue.",
  path: "/out",
  noIndex: true,
});

/**
 * Pre-click interstitial for affiliate outbound links.
 * /go/<offerId> redirects here first; the Continue button hits
 * /go/<offerId>?direct=1 which records the click and redirects to the
 * merchant. No click is recorded for simply viewing this page.
 */
export default async function OutPage({
  params,
  searchParams,
}: {
  params: Promise<{ offerId: string }>;
  searchParams: Promise<{ src?: string; cta?: string }>;
}) {
  const { offerId } = await params;
  const sp = await searchParams;
  const resolved = await resolveOutboundOffer(offerId);

  // Carry attribution through to the tracked redirect.
  const continueParams = new URLSearchParams({ direct: "1" });
  if (sp.src?.startsWith("/") && !sp.src.startsWith("//") && sp.src.length < 200) {
    continueParams.set("src", sp.src);
  }
  if (sp.cta && /^[a-z0-9_-]{1,40}$/i.test(sp.cta)) continueParams.set("cta", sp.cta);
  const continueHref = `/go/${offerId}?${continueParams.toString()}`;

  let productName: string | null = null;
  if (resolved?.productId) {
    const db = createPublicDbClient();
    const res = await db
      ?.from("public_product_catalog")
      .select("name")
      .eq("id", resolved.productId)
      .maybeSingle();
    productName = res?.data?.name ?? null;
  }

  return (
    <Section className="pt-10">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <Gift className="mx-auto size-10 text-primary" aria-hidden />
          <Heading level={1} className="mt-4">Thanks for checking it out</Heading>
          <p className="mt-4 text-lg text-muted-foreground">
            {productName
              ? <>You&apos;re about to visit <strong>{productName}</strong>{resolved?.merchantName ? <> at {resolved.merchantName}</> : null}. </>
              : "You&apos;re about to continue to the merchant. "}
            Before you go — grab one of our free dog care guides. They&apos;re yours either way.
          </p>
        </div>

        <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-2">
          {LEAD_MAGNETS.map((m) => (
            <Link
              key={m.slug}
              href={`/free/${m.slug}`}
              className="group flex items-start gap-4 rounded-[var(--radius-card)] border border-border bg-white p-5 text-left shadow-[var(--shadow-card)] transition-transform hover:-translate-y-0.5"
            >
              <Download className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />
              <span>
                <span className="block font-bold text-charcoal group-hover:text-primary">
                  {m.title}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                  {m.tagline}
                </span>
                <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                  Get it free <ArrowRight className="size-3.5" aria-hidden />
                </span>
              </span>
            </Link>
          ))}
        </div>

        <div className="mx-auto mt-10 max-w-2xl text-center">
          {resolved ? (
            <>
              <ButtonLink href={continueHref} size="lg">
                Continue to {resolved.merchantName ?? "the merchant"}
                <ExternalLink className="size-4" aria-hidden />
              </ButtonLink>
              <p className="mt-3 text-xs text-muted-foreground">
                We may earn a commission if you purchase — at no extra cost to you.
                See our{" "}
                <Link href="/affiliate-disclosure" className="underline">
                  affiliate disclosure
                </Link>
                .
              </p>
            </>
          ) : (
            <>
              <p className="text-muted-foreground">
                This offer is no longer available — it may have expired or been paused.
              </p>
              <ButtonLink href="/products" className="mt-4">
                Browse products instead
              </ButtonLink>
            </>
          )}
        </div>
      </Container>
    </Section>
  );
}
