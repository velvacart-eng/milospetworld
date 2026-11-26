import { ComingSoonPage, comingSoonMetadata } from "@/components/layout/coming-soon";
import { Scale } from "lucide-react";

export const metadata = comingSoonMetadata;

export default function ComparePage() {
  return (
    <ComingSoonPage
      icon={Scale}
      title="Comparisons"
      description="Head-to-head product comparisons with transparent methodology. We're evaluating our first matchups now."
    />
  );
}
