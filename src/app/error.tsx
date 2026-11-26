"use client";

import { ErrorState } from "@/components/ui/error-state";
import { Container } from "@/components/ui/container";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Container className="py-20">
      <ErrorState />
      <div className="mt-4 text-center">
        <button
          onClick={reset}
          className="text-sm font-semibold text-primary underline underline-offset-2"
        >
          Retry
        </button>
        {error.digest && (
          <p className="mt-2 text-xs text-muted-foreground">Error ref: {error.digest}</p>
        )}
      </div>
    </Container>
  );
}
