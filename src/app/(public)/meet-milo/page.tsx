import type { Metadata } from "next";
import Link from "next/link";
import { TrustPage, trustMetadata } from "@/components/content/trust-page";
import { brandAssets } from "@/config/assets";

export const metadata: Metadata = trustMetadata(
  "Meet Milo, the Golden Retriever Behind It All",
  "Meet Milo — the golden retriever who test-drives every harness, bed and toy behind Milo's Pet World. The good boy in the green bandana.",
  "/meet-milo",
);

export default function MeetMiloPage() {
  return (
    <TrustPage
      title="Meet Milo"
      eyebrow="Our mascot"
      banner={{
        src: brandAssets.heroDog,
        alt: "Milo, the Milo's Pet World mascot — a friendly golden retriever wearing a forest-green bandana",
      }}
      intro="Milo is a friendly golden retriever — the unofficial CEO of Milo's Pet World and the reason this whole place exists."
    >
      <h2>The good boy behind the brand</h2>
      <p>
        Milo is a golden retriever who believes every dog deserves better choices: the right harness
        for the walk, the right bed for the joints, the right toy for the brain. He wears a
        forest-green bandana — our primary brand color — as a reminder that great products and great
        dogs go together.
      </p>
      <h2>Why a dog runs a product research site</h2>
      <p>
        Because Milo has strong opinions. After years of testing harnesses that chafe, beds that
        flatten by Tuesday and toys that die in an afternoon, he decided someone needed to do the
        research properly. That someone is us — and Milo keeps us honest by testing everything (or
        trying to).
      </p>
      <h2>Brand colors, decoded</h2>
      <ul>
        <li>
          <strong>Forest green (#245C46)</strong> — the outdoors Milo loves, and the bandana he
          refuses to take off.
        </li>
        <li>
          <strong>Golden honey (#E7A936)</strong> — his coat, and the little spark of joy we want
          every recommendation to carry.
        </li>
        <li>
          <strong>Warm cream (#FFF8EC)</strong> — the comfortable spot on the floor where all the
          serious decisions happen.
        </li>
      </ul>
      <p>
        Want to see what Milo&apos;s standards look like in practice? Start with our{" "}
        <Link href="/how-we-research">research process</Link> or browse the{" "}
        <Link href="/dogs">dog categories</Link> we&apos;re currently covering.
      </p>
      <figure className="my-8">
        {/* eslint-disable-next-line @next/next/no-img-element -- local brand asset */}
        <img
          src="/graphics/banners/hero-dog.webp"
          alt="Milo, the Milo's Pet World mascot — a friendly golden retriever wearing a forest-green bandana"
          className="mx-auto w-full max-w-md rounded-[var(--radius-card)] border border-border bg-cream"
        />
        <figcaption className="mt-2 text-center text-sm text-muted-foreground">
          Milo — original brand artwork
        </figcaption>
      </figure>
      <p className="text-sm text-muted-foreground">
        Note: Milo is an original brand character — the artwork above is part of our brand kit, not
        a photograph. Photography elsewhere on the site uses verified free licenses (see photo
        credits below).
      </p>
    </TrustPage>
  );
}
