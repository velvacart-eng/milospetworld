import type { Metadata } from "next";
import Link from "next/link";
import { TrustPage, trustMetadata } from "@/components/content/trust-page";
import { AffiliateDisclosure } from "@/components/layout/affiliate-disclosure";

export const metadata: Metadata = trustMetadata(
  "Affiliate Disclosure",
  "How Milo's Pet World earns money through affiliate partnerships — and why it doesn't change our recommendations.",
  "/affiliate-disclosure",
);

export default function AffiliateDisclosurePage() {
  return (
    <TrustPage
      artwork="/graphics/pages/affiliate-disclosure.webp"
      title="Affiliate Disclosure"
      intro="Milo's Pet World is funded by affiliate commissions. This page explains exactly what that means — in plain language, with no fine-print surprises."
      eyebrow="Transparency"
    >
      <AffiliateDisclosure />

      <h2>How it works</h2>
      <p>
        When we recommend a product, we may include a link to a retailer or merchant. If you
        purchase through that link, the merchant may pay us a small commission. It costs you nothing
        extra — the price is the same whether you use our link or not.
      </p>

      <h2>What commissions do NOT do</h2>
      <ul>
        <li>They do not determine which products we cover or recommend.</li>
        <li>They do not influence scores, rankings or comparison outcomes.</li>
        <li>They cannot buy favorable coverage — merchants have no editorial input.</li>
        <li>They are never hidden — every monetized page carries a disclosure.</li>
      </ul>

      <h2>When a product doesn't pay</h2>
      <p>
        Some of the best products for your dog simply don't participate in affiliate programs, or
        aren't available through our merchant partners. We still cover them — often as the pick to
        beat — because our job is your dog, not our revenue.
      </p>

      <h2>Other revenue</h2>
      <p>
        As the platform grows we may add clearly-labeled sponsored placements and premium tools.
        Sponsored content will always be labeled and never blended into editorial assessments. Any
        change to this model will be reflected on this page.
      </p>

      <h2>Questions</h2>
      <p>
        Concerns about a recommendation? Reach us through the{" "}
        <Link href="/contact">contact page</Link> — we take these seriously.
      </p>
    </TrustPage>
  );
}
