import { ComingSoonPage, comingSoonMetadata } from "@/components/layout/coming-soon";
import { Target } from "lucide-react";

export const metadata = comingSoonMetadata;

export default function ShopByNeedPage() {
  return (
    <ComingSoonPage
      icon={Target}
      title="Shop by Need"
      description="Find the right products for your situation — new puppy, reactive dog, senior dog, small spaces and more. Curated collections are on the way."
    />
  );
}
