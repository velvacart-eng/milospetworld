import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { PawPrint } from "lucide-react";

export default function StoreNotFound() {
  return (
    <Container className="flex flex-col items-center py-24 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-soft-green text-primary">
        <PawPrint className="size-8" aria-hidden />
      </span>
      <h1 className="mt-6 text-4xl font-extrabold text-charcoal">Product not found</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        This product doesn&apos;t exist or is no longer available — browse the store categories
        instead.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/store">Back to store</ButtonLink>
        <ButtonLink href="/store/track" variant="outline">
          Track your order
        </ButtonLink>
      </div>
    </Container>
  );
}
