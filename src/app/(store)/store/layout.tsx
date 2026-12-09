import type { Metadata } from "next";
import { CartProvider } from "@/components/store/cart-provider";
import { StoreNav } from "@/components/store/store-nav";
import { listStoreCategories } from "@/lib/store/catalogue";

export const metadata: Metadata = {
  title: { default: "Milo's Store", template: "%s | Milo's Store" },
};

export const revalidate = 300;

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const categories = await listStoreCategories();
  return (
    <CartProvider>
      <StoreNav categories={categories} />
      {children}
    </CartProvider>
  );
}
