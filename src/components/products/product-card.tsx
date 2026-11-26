import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight } from "lucide-react";

/**
 * Product card foundation (SPEC-02 §14). Renders only data-backed fields —
 * never fabricates prices, ratings, review counts or offers. Optional
 * fields appear only when real data exists.
 */
export type ProductCardData = {
  slug: string;
  name: string;
  brand?: string;
  category: string;
  summary?: string;
  imageUrl?: string | null;
  /** Editorial lifecycle state — shown as a badge, never a fake rating. */
  editorialStatus?: "published" | "in_review" | "draft";
  /** Verified editorial score (0–10) — only when a real assessment exists. */
  editorialScore?: number;
  /** Lowest authorized current merchant price — only when verified. */
  price?: { amount: number; currency: string; merchant: string };
};

export function ProductCard({ product }: { product: ProductCardData }) {
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-soft-green">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-sm font-medium text-muted-foreground">
            Product image
          </div>
        )}
        {product.editorialStatus === "in_review" && (
          <Badge variant="honey" className="absolute left-3 top-3">
            Under review
          </Badge>
        )}
        {product.editorialScore !== undefined && (
          <Badge variant="primary" className="absolute right-3 top-3">
            {product.editorialScore.toFixed(1)}/10 editorial score
          </Badge>
        )}
      </div>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{product.category}</Badge>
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
              }).format(product.price.amount)}
            </strong>{" "}
            at {product.price.merchant}
            <span className="ml-1 text-xs">(price checked by our team)</span>
          </p>
        )}
        <Link
          href={`/products/${product.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          Read our assessment <ArrowRight className="size-4" />
        </Link>
      </CardFooter>
    </Card>
  );
}
