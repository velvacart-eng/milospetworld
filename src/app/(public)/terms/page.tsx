import type { Metadata } from "next";
import { TrustPage, trustMetadata } from "@/components/content/trust-page";

export const metadata: Metadata = trustMetadata(
  "Terms of Service",
  "The terms governing use of Milo's Pet World.",
  "/terms",
);

export default function TermsPage() {
  return (
    <TrustPage
      artwork="/graphics/pages/terms.webp"
      title="Terms of Service"
      intro="These terms govern your use of Milo's Pet World. By using the site you agree to them."
      eyebrow="Legal"
    >
      <h2>The service</h2>
      <p>
        Milo's Pet World provides product research, comparisons, guides and tools for dog owners.
        Content is informational — it is not veterinary, medical or professional advice.
      </p>
      <h2>Product purchases</h2>
      <p>
        Purchases are completed on third-party merchant sites. We're not the seller, don't process
        payments, and aren't responsible for merchant fulfillment, returns or warranties. Always
        review the merchant's own terms.
      </p>
      <h2>Intellectual property</h2>
      <p>
        Site content, design and the Milo's Pet World name are our property. You may share links and
        quote briefly with attribution; wholesale copying isn't permitted.
      </p>
      <h2>Acceptable use</h2>
      <ul>
        <li>Don't scrape the site at a volume that degrades service.</li>
        <li>Don't misrepresent our content as your own.</li>
        <li>Don't attempt to access admin or internal systems.</li>
      </ul>
      <h2>Affiliate relationships</h2>
      <p>
        See our <a href="/affiliate-disclosure">affiliate disclosure</a> — commissions don't change
        editorial outcomes.
      </p>
      <h2>Disclaimer</h2>
      <p>
        Content is provided "as is." While we strive for accuracy, product formulations and
        availability change — always verify critical details (especially safety information) with
        the manufacturer and your veterinarian.
      </p>
      <h2>Changes &amp; contact</h2>
      <p>
        We may update these terms; continued use after changes constitutes acceptance. Questions:{" "}
        <a href="/contact">contact us</a>.
      </p>
    </TrustPage>
  );
}
