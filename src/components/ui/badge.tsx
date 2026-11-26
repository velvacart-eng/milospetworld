import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

type BadgeVariant = "primary" | "honey" | "outline" | "soft";

const variants: Record<BadgeVariant, string> = {
  primary: "bg-primary text-white",
  honey: "bg-honey-light text-charcoal border border-honey/40",
  outline: "border border-border bg-white text-charcoal",
  soft: "bg-soft-green text-primary",
};

export function Badge({
  variant = "soft",
  className,
  ...props
}: ComponentProps<"span"> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
