import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { dogCategories, siteConfig } from "@/config/site";
import { pageMetadata } from "@/lib/seo";
import {
  BedDouble,
  Cpu,
  Dog,
  Footprints,
  GraduationCap,
  Puzzle,
  Scissors,
  Utensils,
  type LucideIcon,
} from "lucide-react";

export const metadata: Metadata = pageMetadata({
  title: "Dog Product Categories",
  description: `Browse all dog product categories on ${siteConfig.name} — training, toys, grooming, feeding, travel, smart tech and comfort, each researched to the same evidence standard.`,
  path: "/dogs",
});

const categoryIcons: Record<string, LucideIcon> = {
  training: GraduationCap,
  "toys-enrichment": Puzzle,
  grooming: Scissors,
  feeding: Utensils,
  "walking-travel": Footprints,
  "smart-tech": Cpu,
  "beds-comfort": BedDouble,
};

export default function DogsPage() {
  return (
    <Container className="py-14">
      <header className="max-w-2xl">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">Dogs</p>
        <h1 className="mt-2 text-4xl font-extrabold text-charcoal sm:text-5xl">
          Dog product categories
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          From training to travel gear — every dog category on Milo&apos;s Pet World is researched
          with the same standard: safety, suitability, durability and honest value.
        </p>
      </header>
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {dogCategories.map((cat) => {
          const Icon = categoryIcons[cat.slug] ?? Dog;
          return (
            <Link
              key={cat.slug}
              href={cat.href}
              className="group rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-popover)]"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-soft-green text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <h2 className="mt-4 text-lg font-bold text-charcoal group-hover:text-primary">
                {cat.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {cat.description}
              </p>
            </Link>
          );
        })}
      </div>
    </Container>
  );
}
