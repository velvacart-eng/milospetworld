import { ComingSoonPage, comingSoonMetadata } from "@/components/layout/coming-soon";
import { Search } from "lucide-react";

export const metadata = comingSoonMetadata;

export default function ProductsPage() {
  return (
    <ComingSoonPage
      icon={Search}
      title="Product Discovery"
      description="Our searchable catalogue of researched dog products is nearly ready. Every listing will link to a full editorial assessment — never a bare affiliate link."
    />
  );
}
