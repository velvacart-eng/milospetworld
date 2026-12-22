import Link from "next/link";
import Image from "next/image";
import { relatedHref } from "@/config/guide-context";
import { guideCover } from "@/lib/guide-art";

type Ctx = {
  categorySlug: string;
  categoryName: string;
  related: { slug: string; title: string; type?: "guide" | "journal" | "compare" }[];
};

/** "Keep exploring" internal-linking block shared by guides, journal articles
 *  and comparisons — weaves every published piece into its topic cluster. */
export function KeepExploring({ ctx }: { ctx: Ctx }) {
  return (
    <nav
      aria-label="Keep exploring"
      className="mt-12 rounded-[var(--radius-card)] border border-border bg-soft-green/50 p-6"
    >
      <h2 className="text-lg font-bold text-charcoal">Keep exploring</h2>
      <ul className="mt-3 space-y-2 text-sm">
        <li>
          <Link href={`/dogs/${ctx.categorySlug}`} className="font-semibold text-primary hover:underline">
            Browse {ctx.categoryName} products and guides →
          </Link>
        </li>
        <li>
          <Link href="/products" className="font-semibold text-primary hover:underline">
            See our researched product picks →
          </Link>
        </li>
        {ctx.related.map((r) => {
          return (
            <li key={`${r.type ?? "guide"}-${r.slug}`}>
              <Link
                href={relatedHref(r)}
                className="group flex items-center gap-3 rounded-lg p-2 -mx-2 transition-colors hover:bg-white"
              >
                <span className="relative size-14 shrink-0 overflow-hidden rounded-md bg-soft-green">
                  <Image
                    src={guideCover(r.slug)}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </span>
                <span className="text-sm text-muted-foreground group-hover:text-primary group-hover:underline">
                  {r.title}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
