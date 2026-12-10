import type { Metadata } from "next";
import { pageArtwork } from "@/config/editorial-art";
import Link from "next/link";
import { TrustPage, trustMetadata } from "@/components/content/trust-page";
import { dogCategories, siteConfig } from "@/config/site";

export const metadata: Metadata = trustMetadata(
  "About Us",
  `Learn about ${siteConfig.name} — an independent, evidence-based dog product discovery platform.`,
  "/about",
);

export default function AboutPage() {
  return (
    <TrustPage
      artwork={pageArtwork.about}
      title="About Milo's Pet World"
      intro={`${siteConfig.name} exists because choosing products for your dog shouldn't require a degree in affiliate marketing. We research, compare and explain — and we tell you exactly how we make money.`}
    >
      <h2>What we are</h2>
      <p>
        Milo&apos;s Pet World is a dog-first product discovery and editorial platform. We publish
        product assessments, comparisons and buying guides built on hands-on evaluation, verifiable
        owner feedback and published evidence. We&apos;re starting with dogs in the United States,
        with careful expansion planned as our research depth grows.
      </p>
      <h2>What we are not</h2>
      <ul>
        <li>A dropshipping store or white-label catalog</li>
        <li>A site that ranks products by commission rate</li>
        <li>A place for unverified reviews or fabricated ratings</li>
        <li>A general pet magazine — we focus on decisions you actually have to make</li>
      </ul>
      <h2>How we cover products</h2>
      <p>
        We cover{" "}
        {dogCategories.map((c, i) => (
          <span key={c.slug}>
            {i > 0 && (i === dogCategories.length - 1 ? " and " : ", ")}
            <Link href={c.href}>{c.name.toLowerCase()}</Link>
          </span>
        ))}{" "}
        — and adjacent needs like health, travel and senior care as our catalogue grows.
      </p>
      <h2>Meet the team behind the name</h2>
      <p>
        Our mascot is Milo, a golden retriever who wears his forest-green bandana everywhere he goes
        — because even a good boy needs the right gear. Read more about him on the{" "}
        <Link href="/meet-milo">Meet Milo</Link> page.
      </p>
      <Link
        href="/meet-milo"
        className="group mt-2 flex items-center gap-4 rounded-[var(--radius-card)] border border-border bg-cream p-4 transition-shadow hover:shadow-[var(--shadow-popover)]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- local brand asset */}
        <img
          src="/graphics/branding/paw-mark.webp"
          alt=""
          aria-hidden
          className="size-12 shrink-0 rounded-lg object-cover"
        />
        <span>
          <span className="block font-bold text-charcoal group-hover:text-primary">
            Say hello to Milo
          </span>
          <span className="block text-sm text-muted-foreground">
            The good boy who keeps our research honest →
          </span>
        </span>
      </Link>
    </TrustPage>
  );
}
