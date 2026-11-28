import { ComingSoonPage, comingSoonMetadata } from "@/components/layout/coming-soon";
import { pageArtwork } from "@/config/editorial-art";
import { Trophy } from "lucide-react";

export const metadata = comingSoonMetadata;

export default function BestPage() {
  return (
    <ComingSoonPage
      icon={Trophy}
      artwork={pageArtwork.best}
      title="Best Of"
      description="Our 'Best Of' roundups — the products we'd actually buy, updated as research evolves. First lists publish after editorial review."
    />
  );
}
