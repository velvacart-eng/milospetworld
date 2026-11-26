import { ComingSoonPage, comingSoonMetadata } from "@/components/layout/coming-soon";
import { Newspaper } from "lucide-react";

export const metadata = comingSoonMetadata;

export default function JournalPage() {
  return (
    <ComingSoonPage
      icon={Newspaper}
      title="The Happy Pet Journal"
      description="Stories, research notes and practical dog care writing from the Milo's Pet World team. Launching soon."
    />
  );
}
