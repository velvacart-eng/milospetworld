import type { Metadata } from "next";
import { pageArtwork } from "@/config/editorial-art";
import Link from "next/link";
import { TrustPage, trustMetadata } from "@/components/content/trust-page";

export const metadata: Metadata = trustMetadata(
  "How We Research",
  "The methodology behind Milo's Pet World's product assessments, comparisons and buying guides.",
  "/how-we-research",
);

export default function HowWeResearchPage() {
  return (
    <TrustPage
      artwork={pageArtwork.research}
      title="How We Research"
      intro="Product research at Milo's Pet World follows a documented methodology. This page explains each stage — from candidate selection to publication."
      eyebrow="Our methodology"
    >
      <h2>Stage 1 — Candidate selection</h2>
      <p>
        We start with real owner pain points and category gaps — not affiliate program catalogs.
        Candidates are shortlisted based on owner demand, category relevance and available evidence.
      </p>

      <h2>Stage 2 — Evidence gathering</h2>
      <ul>
        <li>Hands-on testing where feasible (durability, fit, safety)</li>
        <li>Verified owner feedback across multiple sources</li>
        <li>Published studies and veterinary/behavioral guidance where relevant</li>
        <li>Manufacturer specifications checked against real-world performance</li>
        <li>Recall and safety database checks (CPSC, manufacturer notices)</li>
      </ul>

      <h2>Stage 3 — Scoring</h2>
      <p>
        Products are scored across consistent criteria per category — typically safety, suitability
        for stated use cases, durability, ease of use, value and support. Scores are documented
        internally with the evidence behind each criterion.
      </p>

      <h2>Stage 4 — Editorial review</h2>
      <p>
        A human editor reviews every assessment for accuracy, balance and tone. Nothing publishes
        while a material claim lacks a source or a safety concern is unaddressed.
      </p>

      <h2>Stage 5 — Ongoing maintenance</h2>
      <p>
        Assessments carry review dates. We re-check products when formulations change, recalls are
        issued, or owner-reported issues accumulate.
      </p>

      <h2>AI's role</h2>
      <p>
        AI assists with organizing research, summarizing large volumes of owner feedback and
        drafting. Human editors verify every claim before publication. AI never determines rankings
        or scores.
      </p>

      <h2>Limitations</h2>
      <p>
        We test in real homes, not labs — results reflect our environment and sample sizes, and we
        say so when it matters. Read our <Link href="/editorial-policy">editorial policy</Link> for
        the standards behind this process.
      </p>
    </TrustPage>
  );
}
