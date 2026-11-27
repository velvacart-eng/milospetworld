import Link from "next/link";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Pagination that preserves the full filter query string — the URL is the
 * single source of truth for catalogue state (SPEC-04 §6).
 */
export function FilteredPagination({
  currentPage,
  totalPages,
  hrefFor,
}: {
  currentPage: number;
  totalPages: number;
  hrefFor: (page: number) => string;
}) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1,
  );

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1">
      {currentPage > 1 && (
        <Link
          href={hrefFor(currentPage - 1)}
          className="inline-flex h-9 items-center gap-1 rounded-md px-3 text-sm font-medium text-charcoal hover:bg-soft-green"
        >
          <ChevronLeft className="size-4" aria-hidden /> Previous
        </Link>
      )}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center">
          {i > 0 && pages[i - 1] !== undefined && p - pages[i - 1]! > 1 && (
            <span className="px-1 text-muted-foreground" aria-hidden>…</span>
          )}
          <Link
            href={hrefFor(p)}
            aria-current={p === currentPage ? "page" : undefined}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-md text-sm font-medium",
              p === currentPage
                ? "bg-primary text-white"
                : "text-charcoal hover:bg-soft-green",
            )}
          >
            {p}
          </Link>
        </span>
      ))}
      {currentPage < totalPages && (
        <Link
          href={hrefFor(currentPage + 1)}
          className="inline-flex h-9 items-center gap-1 rounded-md px-3 text-sm font-medium text-charcoal hover:bg-soft-green"
        >
          Next <ChevronRight className="size-4" aria-hidden />
        </Link>
      )}
    </nav>
  );
}
