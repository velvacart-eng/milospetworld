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
