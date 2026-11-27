import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Package } from "lucide-react";
import type { CatalogProduct, PriceInfo } from "@/lib/db/catalogue";

/**
 * Product card (SPEC-04 §9). Renders only data-backed fields — never
 * fabricates prices, ratings, review counts, discounts or stock urgency.
 * Optional fields appear only when real verified data exists.
 */
export type ProductCardData = {
  slug: string;
  name: string;
  brand?: string;
  category?: string;
  productType?: "physical" | "digital";
  summary?: string;
  imageUrl?: string | null;
  imageAlt?: string | null;
  /** Verified editorial score (0–10) — only when a real assessment exists. */
  editorialScore?: number;
  /** Lowest authorized current merchant price — only when verified. */
  price?: { amount: number; currency: string; merchant?: string | null };
  lastReviewedAt?: string | null;
};

export function ProductCard({ product }: { product: ProductCardData }) {
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-soft-green">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.imageAlt ?? product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
        ) : (
          <div
            className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground"
            role="img"
            aria-label={`${product.name} — no approved image yet`}
          >
            <Package className="size-8 opacity-50" aria-hidden />
            <span className="text-xs font-medium">Image coming soon</span>
          </div>
        )}
        {product.editorialScore !== undefined && product.editorialScore !== null && (
          <Badge variant="primary" className="absolute right-3 top-3">
            {Number(product.editorialScore).toFixed(1)}/10 editorial score
          </Badge>
        )}
      </div>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          {product.category && <Badge variant="outline">{product.category}</Badge>}
          {product.productType === "digital" && <Badge variant="soft">Digital</Badge>}
          {product.brand && (
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {product.brand}
            </span>
          )}
        </div>
        <CardTitle>
          <Link href={`/products/${product.slug}`} className="transition-colors hover:text-primary">
            {product.name}
          </Link>
        </CardTitle>
      </CardHeader>
      {product.summary && <CardContent className="pt-0">{product.summary}</CardContent>}
      <CardFooter className="mt-auto flex-col items-start gap-2">
        {product.price && (
          <p className="text-sm text-muted-foreground">
            From{" "}
            <strong className="text-charcoal">
              {new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: product.price.currency,
              }).format(product.price.amount / 100)}
            </strong>
            {product.price.merchant ? ` at ${product.price.merchant}` : ""}
            <span className="ml-1 text-xs">(price checked by our team)</span>
          </p>
        )}
        {product.lastReviewedAt && (
          <p className="text-xs text-muted-foreground">
            Last reviewed{" "}
            {new Date(product.lastReviewedAt).toLocaleDateString("en-US", {
              year: "numeric", month: "short",
            })}
          </p>
        )}
        <Link
          href={`/products/${product.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          View product <ArrowRight className="size-4" />
        </Link>
      </CardFooter>
    </Card>
  );
}

/** Map a catalogue projection row (+ optional price) to card data. */
export function toCardData(
  p: CatalogProduct,
  price?: PriceInfo | null,
  imageUrl?: string | null,
): ProductCardData {
  return {
    slug: p.slug ?? "",
    name: p.name ?? "",
    brand: p.brand_name ?? undefined,
    category: p.primary_category_name ?? undefined,
    productType: (p.product_type as "physical" | "digital" | null) ?? undefined,
    summary: p.short_description ?? p.summary ?? undefined,
    imageUrl: imageUrl ?? null,
    imageAlt: p.image_alt ?? p.name ?? null,
    editorialScore: p.editorial_score ?? undefined,
    price: price
      ? { amount: price.amount, currency: price.currency, merchant: price.merchant }
      : undefined,
    lastReviewedAt: p.last_reviewed_at ?? null,
  };
}
