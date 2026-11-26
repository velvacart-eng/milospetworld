import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Construction } from "lucide-react";
import type { LucideIcon } from "lucide-react";

/**
 * Honest placeholder for planned routes. Pages are noindex until real
 * content ships — unfinished features are never exposed as indexable pages.
 */
export function ComingSoonPage({
  title,
  description,
  icon: Icon = Construction,
}: {
  title: string;
  description: string;
  icon?: LucideIcon;
}) {
  return (
    <Container className="py-20">
      <div className="mx-auto max-w-xl text-center">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">Coming soon</p>
        <h1 className="mt-2 text-4xl font-extrabold text-charcoal">{title}</h1>
        <p className="mt-4 text-muted-foreground">{description}</p>
      </div>
      <EmptyState
        icon={Icon}
        title="This section is under construction"
        description="We're building this carefully — real research, real comparisons, human-reviewed before anything publishes."
        actionHref="/"
        actionLabel="Back to home"
        className="mx-auto mt-10 max-w-xl"
      />
    </Container>
  );
}

export const comingSoonMetadata: Metadata = {
  robots: { index: false, follow: true },
};
