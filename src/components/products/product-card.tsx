import Link from "next/link";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight } from "lucide-react";

/**
 * Foundation product card. Renders only data-backed fields — never fabricates
 * prices, ratings or offers. Offer/price UI is added once affiliate data exists.
 */
export type ProductCardData = {
  slug: string;
  name: string;
  category: string;
  summary?: string;
  imageUrl?: string | null;
  editorialStatus?: "published" | "in_review" | "draft";
};

export function ProductCard({ product }: { product: ProductCardData }) {
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[4/3] w-full bg-soft-green">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            className="size-full object-cover"
            loading="lazy"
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
      </div>
      <CardHeader>
        <Badge variant="outline" className="w-fit">
          {product.category}
        </Badge>
        <CardTitle>
          <Link href={`/products/${product.slug}`} className="transition-colors hover:text-primary">
            {product.name}
          </Link>
        </CardTitle>
      </CardHeader>
      {product.summary && <CardContent className="pt-0">{product.summary}</CardContent>}
      <CardFooter className="mt-auto">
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
