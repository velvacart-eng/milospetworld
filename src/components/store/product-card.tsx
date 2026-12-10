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
    <Link href={`/store/product/${product.slug}`} className="group block h-full">
      <Card className="flex h-full flex-col overflow-hidden transition group-hover:-translate-y-0.5 group-hover:shadow-[var(--shadow-popover)]">
        <div className="relative aspect-square overflow-hidden bg-soft-green">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt={product.name}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <PawIcon className="h-12 w-12 text-primary/30" />
            </div>
          )}
          <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-primary backdrop-blur">
            {product.category_slug.replace(/-/g, " ")}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className="line-clamp-2 text-sm font-bold leading-snug text-charcoal">
            {product.name}
          </h3>
          <div className="mt-auto pt-2">
            {product.from_price_cents > 0 ? (
              <p className="text-base font-bold text-primary">
                {formatPrice(product.from_price_cents)}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">See options</p>
            )}
            <p className="mt-1 text-xs font-medium text-muted-foreground transition group-hover:text-primary">
              View details →
            </p>
          </div>
        </div>
      </Card>
    </Link>
  );
}
