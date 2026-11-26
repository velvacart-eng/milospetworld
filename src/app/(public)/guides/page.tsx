import { ComingSoonPage, comingSoonMetadata } from "@/components/layout/coming-soon";
import { BookOpen } from "lucide-react";

export const metadata = comingSoonMetadata;

export default function GuidesPage() {
  return (
    <ComingSoonPage
      icon={BookOpen}
      title="Buying Guides"
      description="Evidence-based guides to choosing dog products — from harness sizing to crate training. Our first guides are in editorial review."
    />
  );
}
