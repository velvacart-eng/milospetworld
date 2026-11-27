import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight } from "lucide-react";
import { categoryImages } from "@/config/assets";
import { licensedPhotosEnabled } from "@/lib/media";

export function CategoryCard({
  slug,
  name,
  description,
  href,
  icon,
}: {
  slug: string;
  name: string;
  description: string;
  href: string;
  /** Original icon fallback — used until authorized category photography exists. */
  icon?: React.ReactNode;
}) {
  const imageUrl = licensedPhotosEnabled() ? (categoryImages[slug] ?? null) : null;
  return (
    <Link href={href} className="group block h-full">
      <Card className="h-full overflow-hidden transition-shadow group-hover:shadow-[var(--shadow-popover)]">
        <div className="relative aspect-[16/9] w-full bg-soft-green">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={`${name} — dog products and guides`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover"
            />
          ) : (
            <div
              className="flex size-full items-center justify-center"
              role="img"
              aria-label={`${name} category`}
            >
              {icon ?? (
                <span className="text-4xl font-extrabold text-primary/20" aria-hidden>
                  {name.charAt(0)}
                </span>
              )}
            </div>
          )}
        </div>
        <CardHeader className="pb-2">
          <CardTitle className="group-hover:text-primary">{name}</CardTitle>
        </CardHeader>
        <CardContent className="flex items-end justify-between gap-3 pt-0">
          <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
          <ArrowRight className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
        </CardContent>
      </Card>
    </Link>
  );
}

/**
 * Photo-led homepage tile — the image dominates; category name sits on a
 * gradient overlay. Used for the seven homepage category tiles per the
 * approved mockup direction.
 */
export function CategoryTile({
  slug,
  name,
  href,
  icon,
}: {
  slug: string;
  name: string;
  href: string;
  icon?: React.ReactNode;
}) {
  const imageUrl = licensedPhotosEnabled() ? (categoryImages[slug] ?? null) : null;
  return (
    <Link href={href} className="group relative block aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-card)]">
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={`${name} — dog products and guides`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex size-full items-center justify-center bg-soft-green">
          {icon ?? (
            <span className="text-4xl font-extrabold text-primary/20" aria-hidden>
              {name.charAt(0)}
            </span>
          )}
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
        <span className="text-base font-bold text-white drop-shadow-sm">{name}</span>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/90 text-primary transition-transform group-hover:translate-x-0.5">
          <ArrowRight className="size-4" aria-hidden />
        </span>
      </div>
    </Link>
  );
}
