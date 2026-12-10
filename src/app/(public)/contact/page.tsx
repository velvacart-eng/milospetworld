import type { Metadata } from "next";
import { pageArtwork } from "@/config/editorial-art";
import Link from "next/link";
import { TrustPage, trustMetadata } from "@/components/content/trust-page";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = trustMetadata(
  "Contact",
  `Get in touch with the ${siteConfig.name} team — corrections, questions and feedback.`,
  "/contact",
);

export default function ContactPage() {
  return (
    <TrustPage
      artwork={pageArtwork.contact}
      title="Contact Us"
      intro={`Whether it's a correction, a product suggestion or a question about our research — we'd like to hear from you.`}
      eyebrow="Contact"
    >
      <h2>Email</h2>
      <p>
        <a href="mailto:hello@milospetworld.com">hello@milospetworld.com</a> — the best way to reach
        us. We aim to respond within 2–3 business days.
      </p>
      <h2>What to write about</h2>
      <ul>
        <li>
          <strong>Corrections</strong> — spotted an error? Include the page URL and what should
          change. Corrections are prioritized.
        </li>
        <li>
          <strong>Product suggestions</strong> — tell us what your dog needs and why. Category
          requests help us plan research.
        </li>
        <li>
          <strong>Merchant/partnership inquiries</strong> — include program details and expected
          volume.
        </li>
        <li>
          <strong>Press &amp; collaborations</strong> — pitch away, politely.
        </li>
      </ul>
      <h2>Please don't</h2>
      <ul>
        <li>Send personal data about your dog beyond what a suggestion requires</li>
        <li>
          Request paid placement or guaranteed coverage — see our{" "}
          <Link href="/editorial-policy">editorial policy</Link>
        </li>
        <li>
          Expect veterinary advice — we're a product research site, not a clinic. For health
          concerns, consult your veterinarian.
        </li>
      </ul>
    </TrustPage>
  );
}
