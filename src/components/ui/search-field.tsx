import { cn } from "@/lib/utils";
import { Search } from "lucide-react";
import type { ComponentProps } from "react";

export function SearchField({
  className,
  "aria-label": ariaLabel = "Search",
  ...props
}: ComponentProps<"input">) {
  return (
    <div className={cn("relative", className)}>
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        type="search"
        aria-label={ariaLabel}
        className={cn(
          "h-11 w-full rounded-[var(--radius-control)] border border-border bg-white pl-10 pr-4 text-sm text-charcoal",
          "placeholder:text-muted-foreground",
          "focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20",
        )}
        {...props}
      />
    </div>
  );
}
