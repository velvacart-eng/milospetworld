import { StarRating } from "./star-rating";
import type { StoreReviewRow } from "@/lib/store/catalogue";
import { MessageSquareHeart } from "lucide-react";

function initials(name: string | null): string {
  if (!name) return "M";
  return name.replace(/[^a-zA-Z ]/g, "").trim().charAt(0).toUpperCase() || "M";
}

export function ReviewsSection({
  reviews,
  ratingAvg,
  ratingCount,
}: {
  reviews: StoreReviewRow[];
  ratingAvg: number | null;
  ratingCount: number;
}) {
  const rated = reviews.filter((r) => r.rating != null);
  const avg =
    ratingAvg ??
    (rated.length
      ? rated.reduce((a, r) => a + (r.rating ?? 0), 0) / rated.length
      : null);

  return (
    <section className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-[-0.015em] text-charcoal">
            Customer reviews
          </h2>
          {avg != null && ratingCount > 0 ? (
            <div className="mt-2 flex items-center gap-2">
              <StarRating value={avg} size="md" showValue />
              <span className="text-sm text-muted-foreground">
                {ratingCount} review{ratingCount === 1 ? "" : "s"}
              </span>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              Be the first to share your experience with this product.
            </p>
          )}
        </div>
      </div>

      {reviews.length === 0 ? (
        <div className="mt-6 flex items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-border bg-white/60 p-6 text-sm text-muted-foreground">
          <MessageSquareHeart className="h-5 w-5 shrink-0 text-primary/60" />
          No reviews yet — verified buyer reviews will appear here after
          purchase.
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {reviews.map((r) => (
            <article
              key={r.id}
              className="rounded-[var(--radius-card)] border border-border bg-white p-5"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
                  {initials(r.author_name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-charcoal">
                    {r.author_name ?? "Verified buyer"}
                    {r.country && (
                      <span className="ml-1.5 font-normal text-muted-foreground">
                        · {r.country}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(r.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
                {r.rating != null && (
                  <span className="ml-auto">
                    <StarRating value={r.rating} />
                  </span>
                )}
              </div>
              {r.body && (
                <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-muted-foreground">
                  {r.body}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
