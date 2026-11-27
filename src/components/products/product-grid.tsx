import { ProductCard, toCardData } from "./product-card";
import { publicStorageUrl } from "@/lib/media";
import type { CatalogProduct, PriceInfo } from "@/lib/db/catalogue";

/** Responsive product grid — server component, public projections only. */
export function ProductGrid({
  products,
  prices = {},
}: {
  products: CatalogProduct[];
  prices?: Record<string, PriceInfo>;
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {products.map((p) => (
        <ProductCard
          key={p.id}
          product={toCardData(
            p,
            p.id ? (prices[p.id] ?? null) : null,
            publicStorageUrl(p.image_bucket, p.image_path),
          )}
        />
      ))}
    </div>
  );
}
