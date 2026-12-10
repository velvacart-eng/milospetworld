import type { Metadata } from "next";
import Link from "next/link";
import { TrustPage, trustMetadata } from "@/components/content/trust-page";

export const metadata: Metadata = trustMetadata(
  "Editorial Policy",
  "How Milo's Pet World creates, reviews and approves product assessments, comparisons and guides.",
  "/editorial-policy",
);

export default function EditorialPolicyPage() {
  return (
    <TrustPage
      artwork="/graphics/pages/editorial-policy.webp"
      title="Editorial Policy"
      intro="This policy explains who writes our content, how it's reviewed, and the standards every assessment must meet before publication."
      eyebrow="Trust & transparency"
    >
      <h2>Our editorial standards</h2>
      <ul>
        <li>
          <strong>Evidence over opinion.</strong> Recommendations must be supported by testing,
          documented sources or clearly labeled expert consensus.
        </li>
        <li>
          <strong>No fabricated signals.</strong> We never invent ratings, review counts, prices,
          awards or "editor's choice" badges.
        </li>
        <li>
          <strong>Safety disclosures.</strong> Recalls, known hazards and breed/age suitability
          concerns are flagged prominently.
        </li>
        <li>
          <strong>Clear commercial relationships.</strong> Affiliate relationships are disclosed on
          every page that contains them.
        </li>
      </ul>

      <h2>How content is produced</h2>
      <p>
        We use AI tools to assist with research organization, data summarization and first drafts.
        AI output is never published directly: every piece of content passes through human editorial
        review for accuracy, tone and completeness before it goes live. Where AI was materially used
        in research, we note it.
      </p>

      <h2>Corrections</h2>
      <p>
        When we get something wrong, we fix it and note the correction at the top of the affected
        article. Significant corrections are logged internally with the reason and date.
      </p>

      <h2>Independence</h2>
      <p>
        Merchants and affiliate networks cannot pay for placement, review removal or favorable
        coverage. If a product earns a recommendation, it earned it on merit. See our{" "}
        <Link href="/affiliate-disclosure">affiliate disclosure</Link> for the full commercial
        picture.
      </p>

      <h2>Contact</h2>
      <p>
        Spot something inaccurate? Email us via the <Link href="/contact">contact page</Link> —
        editorial corrections are prioritized.
      </p>
    </TrustPage>
  );
}
