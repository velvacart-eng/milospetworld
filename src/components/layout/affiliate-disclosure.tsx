import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Affiliate disclosure. Must appear wherever affiliate links/offers are shown.
 */
export function AffiliateDisclosure({ className }: { className?: string }) {
  return (
    <aside
      className={cn(
        "flex items-start gap-2.5 rounded-[var(--radius-control)] border border-honey/40 bg-honey-light px-4 py-3 text-sm text-charcoal",
        className,
      )}
    >
      <Info className="mt-0.5 size-4 shrink-0 text-honey" aria-hidden />
      <p>
        <strong>Affiliate disclosure:</strong> Milo&apos;s Pet World participates in affiliate
        programs. If you buy through our links we may earn a commission at no extra cost to you.
        This never influences our research or recommendations.{" "}
        <a href="/affiliate-disclosure" className="font-semibold underline underline-offset-2">
          Learn more
        </a>
        .
      </p>
    </aside>
  );
}
