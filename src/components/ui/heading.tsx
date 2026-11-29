import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

type HeadingProps = ComponentProps<"h1"> & {
  level?: 1 | 2 | 3 | 4;
  variant?: "display" | "title" | "section" | "card";
};

const sizeMap = {
  display: "text-3xl sm:text-4xl lg:text-5xl font-black tracking-[-0.02em] leading-[1.08]",
  title: "text-3xl sm:text-4xl font-black tracking-[-0.02em] leading-tight",
  section: "text-2xl sm:text-3xl font-black tracking-[-0.015em] leading-snug",
  card: "text-lg font-bold leading-snug",
} as const;

export function Heading({ level = 2, variant, className, ...props }: HeadingProps) {
  const Tag = `h${level}` as "h1" | "h2" | "h3" | "h4";
  const resolvedVariant = variant ?? (level === 1 ? "display" : level === 2 ? "section" : "card");
  return <Tag className={cn(sizeMap[resolvedVariant], className)} {...props} />;
}
