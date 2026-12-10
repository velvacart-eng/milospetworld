import type { Metadata } from "next";
import { CartProvider } from "@/components/store/cart-provider";
import { StoreNav } from "@/components/store/store-nav";
import { StoreFooter } from "@/components/store/store-footer";
import { ExitIntentPopup } from "@/components/store/exit-intent-popup";
import { MetaPixel } from "@/components/store/meta-pixel";
import { SweepPing } from "@/components/store/sweep-ping";
import { listStoreCategories } from "@/lib/store/catalogue";

export const metadata: Metadata = {
  title: { default: "Milo's Pet World Store", template: "%s | Milo's Pet World Store" },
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
      {/* CJ CDN hosts all product imagery — warm the connection early. */}
      <link rel="preconnect" href="https://cf.cjdropshipping.com" crossOrigin="anonymous" />
      <link rel="dns-prefetch" href="https://cf.cjdropshipping.com" />
      <MetaPixel />
      <StoreNav categories={categories} />
      <main className="flex-1">{children}</main>
      <StoreFooter categories={categories} />
      <ExitIntentPopup />
      <SweepPing />
    </CartProvider>
  );
}
