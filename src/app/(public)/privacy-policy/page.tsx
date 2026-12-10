import type { Metadata } from "next";
import { TrustPage, trustMetadata } from "@/components/content/trust-page";

export const metadata: Metadata = trustMetadata(
  "Privacy Policy",
  "How Milo's Pet World collects, uses and protects your data.",
  "/privacy-policy",
);

export default function PrivacyPolicyPage() {
  return (
    <TrustPage
      artwork="/graphics/pages/privacy-policy.webp"
      title="Privacy Policy"
      intro="This policy explains what information Milo's Pet World collects, why, and the choices you have. It will be expanded as features launch."
      eyebrow="Legal"
    >
      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Usage data</strong> — pages visited, approximate region, device type, collected
          via privacy-respecting analytics.
        </li>
        <li>
          <strong>Communications</strong> — if you email us, we keep the correspondence needed to
          respond.
        </li>
        <li>
          <strong>Account data (future)</strong> — if accounts launch, email and preferences you
          provide.
        </li>
      </ul>
      <h2>What we don't collect</h2>
      <ul>
        <li>We don't sell your personal information.</li>
        <li>We don't run invasive ad trackers beyond disclosed affiliate/analytics cookies.</li>
        <li>We don't ask for your dog's medical records.</li>
      </ul>
      <h2>Cookies</h2>
      <p>
        We use essential cookies for site function and analytics cookies to understand usage. See
        our <a href="/cookie-policy">Cookie Policy</a> for details and choices.
      </p>
      <h2>Third parties</h2>
      <p>
        We use Supabase for authentication/data infrastructure, Vercel for hosting, and merchant
        networks for affiliate tracking. Each has their own privacy policy governing their
        processing.
      </p>
      <h2>Your rights</h2>
      <p>
        Depending on your jurisdiction (including GDPR/CCPA), you may have rights to access, correct
        or delete your data. Contact us via the <a href="/contact">contact page</a> to exercise
        them.
      </p>
      <h2>Changes</h2>
      <p>
        We'll update this page as the platform evolves — material changes will be dated and, where
        appropriate, notified.
      </p>
    </TrustPage>
  );
}
