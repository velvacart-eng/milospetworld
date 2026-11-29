import type { Metadata } from "next";
import { pageArtwork } from "@/config/editorial-art";
import { TrustPage, trustMetadata } from "@/components/content/trust-page";
import { PhotoCreditList } from "@/components/home/photo-credits";

export const metadata: Metadata = trustMetadata(
  "Photo Credits",
  "Licenses, creators and sources for the photography used on Milo's Pet World.",
);

export default function PhotoCreditsPage() {
  return (
    <TrustPage
      artwork={pageArtwork.photoCredits}
      title="Photo Credits"
      intro="All photography on this site is used under free licenses or is original artwork owned by Milo's Pet World. Below is the complete attribution record."
      eyebrow="Transparency"
    >
      <p>Product listings and guides include AI-generated scenes to illustrate equipment and training activities. Manufacturer photographs are shown when approved for use.</p>
      <PhotoCreditList />
      <p className="text-sm text-muted-foreground">
        Some images have been resized and recompressed for web delivery; CC BY-SA
        adaptations remain under their original share-alike terms. The machine-readable
        manifest is maintained in the project repository.
      </p>
    </TrustPage>
  );
}
