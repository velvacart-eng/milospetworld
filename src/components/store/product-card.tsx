import Link from "next/link";
import { Card } from "@/components/ui/card";
import { PawIcon } from "@/components/ui/paw-icon";
import { formatPrice, type StoreProductWithVariants } from "@/lib/store/catalogue";

export function StoreProductCard({
  product,
}: {
  product: StoreProductWithVariants;
}) {
  const image = product.images?.[0] ?? product.variants[0]?.image_url ?? null;
  return (
    <Link href={`/store/product/${product.slug}`} className="group block">
      <Card className="overflow-hidden transition group-hover:shadow-[var(--shadow-popover)]">
        <div className="aspect-square bg-soft-green">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt={product.name}
              className="h-full w-full object-cover transition group-hover:scale-[1.03]"
              loading="lazy"
            />
          ) : (
            <PawIcon className="h-12 w-12 text-primary/30" />
          )}
        </div>
        <div className="p-4">
          <h3 className="line-clamp-2 text-sm font-bold leading-snug text-charcoal">
            {product.name}
          </h3>
          <p className="mt-1 text-sm font-semibold text-primary">
            {product.from_price_cents > 0
              ? `From ${formatPrice(product.from_price_cents)}`
              : "See options"}
          </p>
        </div>
      </Card>
    </Link>
  );
}
