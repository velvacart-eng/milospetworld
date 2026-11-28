import type { Metadata } from "next";
import { EditorialBanner } from "@/components/content/editorial-banner";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { ArrowRight, BookOpen, Construction, Dog, PackageSearch } from "lucide-react";
import type { LucideIcon } from "lucide-react";

/**
 * Honest placeholder for planned routes. Pages are noindex until real
 * content ships — unfinished features are never exposed as indexable pages.
 * Includes useful links to live sections so visitors always have somewhere
 * to go next.
 */
const QUICK_LINKS = [
  { href: "/dogs", label: "Dog categories", icon: Dog },
  { href: "/guides", label: "Buying guides", icon: BookOpen },
  { href: "/products", label: "Product catalogue", icon: PackageSearch },
];

export function ComingSoonPage({
  title,
  description,
  artwork,
  icon: Icon = Construction,
}: {
  title: string;
  description: string;
  artwork?: string;
  icon?: LucideIcon;
}) {
  return (
    <Container className="py-20">
      <div className="mx-auto max-w-xl text-center">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">Coming soon</p>
        <h1 className="mt-2 font-heading text-4xl font-extrabold text-charcoal">{title}</h1>
        <p className="mt-4 text-muted-foreground">{description}</p>
        {artwork && <EditorialBanner src={artwork} />}
      </div>
      <EmptyState
        icon={Icon}
        title="This section is under construction"
        description="We're building this carefully — real research, real comparisons, human-reviewed before anything publishes."
        className="mx-auto mt-10 max-w-xl"
      />
      <nav aria-label="Explore what's live" className="mx-auto mt-10 max-w-2xl">
        <p className="text-center text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Meanwhile, explore what's live
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {QUICK_LINKS.map(({ href, label, icon: LinkIcon }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex items-center gap-3 rounded-[var(--radius-card)] border border-border bg-white p-4 transition-shadow hover:shadow-[var(--shadow-popover)]"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-soft-green">
                  <LinkIcon className="size-5 text-primary" aria-hidden />
                </span>
                <span className="flex-1 text-sm font-bold text-charcoal group-hover:text-primary">
                  {label}
                </span>
                <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </Container>
  );
}

export const comingSoonMetadata: Metadata = {
  robots: { index: false, follow: true },
};
