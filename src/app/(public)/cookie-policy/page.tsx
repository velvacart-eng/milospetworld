import type { Metadata } from "next";
import { TrustPage, trustMetadata } from "@/components/content/trust-page";

export const metadata: Metadata = trustMetadata(
  "Cookie Policy",
  "How Milo's Pet World uses cookies and similar technologies.",
  "/cookie-policy",
);

export default function CookiePolicyPage() {
  return (
    <TrustPage
      artwork="/graphics/pages/cookie-policy.webp"
      title="Cookie Policy"
      intro="Cookies help the site work and help us understand how it's used. This page lists what we use and why."
      eyebrow="Legal"
    >
      <h2>What cookies are</h2>
      <p>
        Small text files stored on your device when you visit a site. They let sites remember
        preferences and measure usage.
      </p>
      <h2>Cookies we use</h2>
      <ul>
        <li>
          <strong>Essential</strong> — required for the site to function (e.g., security, session).
          Cannot be disabled.
        </li>
        <li>
          <strong>Analytics</strong> — privacy-respecting usage measurement (pages visited,
          referrers, approximate region). Can be declined where supported.
        </li>
        <li>
          <strong>Affiliate attribution</strong> — when you click an outbound merchant link, partner
          cookies may attribute a purchase so commissions can be tracked. These are set by the
          merchant/affiliate network, not by us.
        </li>
      </ul>
      <h2>Your choices</h2>
      <p>
        Most browsers let you block or delete cookies via settings. Blocking essential cookies may
        break parts of the site. Analytics cookies can be declined through our consent banner when
        enabled (launching with analytics rollout).
      </p>
      <h2>Third-party cookies</h2>
      <p>
        Affiliate networks and merchants set their own cookies on their domains when you follow
        outbound links — their policies govern those cookies.
      </p>
    </TrustPage>
  );
}
