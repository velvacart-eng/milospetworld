import { Star } from "lucide-react";

/** Renders a 5-star rating. `value` is 0–5 (decimals fill proportionally). */
export function StarRating({
  value,
  size = "sm",
  showValue = false,
}: {
  value: number;
  size?: "sm" | "md";
  showValue?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  const cls = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      <span className="relative inline-flex">
        <span className="flex text-border">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className={cls} fill="currentColor" strokeWidth={0} />
          ))}
        </span>
        <span
          className="absolute inset-0 flex overflow-hidden text-honey"
          style={{ width: `${pct}%` }}
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className={`${cls} shrink-0`} fill="currentColor" strokeWidth={0} />
          ))}
        </span>
      </span>
      {showValue && (
        <span className="text-xs font-semibold text-charcoal">{value.toFixed(1)}</span>
      )}
    </span>
  );
}
