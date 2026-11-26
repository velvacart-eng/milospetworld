import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { PawPrint } from "lucide-react";

export default function NotFound() {
  return (
    <Container className="flex flex-col items-center py-24 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-soft-green text-primary">
        <PawPrint className="size-8" aria-hidden />
      </span>
      <h1 className="mt-6 text-4xl font-extrabold text-charcoal">Page not found</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist — or it&apos;s still being researched,
        just like a good product assessment.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/">Back to home</ButtonLink>
        <ButtonLink href="/dogs" variant="outline">
          Browse dog categories
        </ButtonLink>
      </div>
    </Container>
  );
}
