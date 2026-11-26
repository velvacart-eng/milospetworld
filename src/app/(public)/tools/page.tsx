import { ComingSoonPage, comingSoonMetadata } from "@/components/layout/coming-soon";
import { Wrench } from "lucide-react";

export const metadata = comingSoonMetadata;

export default function ToolsPage() {
  return (
    <ComingSoonPage
      icon={Wrench}
      title="Pet Tools"
      description="Free interactive tools — puppy checklists, harness sizing, expense calculators and more. First tools are in development."
    />
  );
}
