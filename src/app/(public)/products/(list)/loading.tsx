import { Container } from "@/components/ui/container";
import { ProductCardSkeleton } from "@/components/ui/skeleton";

export default function ProductsLoading() {
  return (
    <div className="py-10 sm:py-14">
      <Container>
        <div className="mb-8 h-9 w-64 animate-pulse rounded-md bg-border/70" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded-md bg-border/70" />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      </Container>
    </div>
  );
}
