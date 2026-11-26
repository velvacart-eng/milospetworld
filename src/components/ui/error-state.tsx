"use client";

import { Button } from "./button";
import { AlertTriangle } from "lucide-react";

export function ErrorState({
  title = "Something went wrong",
  description = "We're sorry — an unexpected error occurred. Please try again.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-border bg-white px-6 py-16 text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-honey-light">
        <AlertTriangle className="size-7 text-honey" aria-hidden />
      </div>
      <h2 className="text-lg font-bold text-charcoal">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
      <Button variant="outline" size="sm" className="mt-6" onClick={() => window.location.reload()}>
        Try again
      </Button>
    </div>
  );
}
