import { cn } from "@/lib/utils";
import { ButtonLink } from "./button";
import type { LucideIcon } from "lucide-react";
import { SearchX } from "lucide-react";

export function EmptyState({
  icon: Icon = SearchX,
  title,
  description,
  actionHref,
  actionLabel,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-border bg-white px-6 py-16 text-center",
        className,
      )}
    >
      <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-soft-green">
        <Icon className="size-7 text-primary" aria-hidden />
      </div>
      <h3 className="text-lg font-bold text-charcoal">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm text-muted-foreground">{description}</p>}
      {actionHref && actionLabel && (
        <ButtonLink href={actionHref} variant="outline" size="sm" className="mt-6">
          {actionLabel}
        </ButtonLink>
      )}
    </div>
  );
}
