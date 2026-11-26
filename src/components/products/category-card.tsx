import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight } from "lucide-react";

export function CategoryCard({
  name,
  description,
  href,
  icon,
}: {
  name: string;
  description: string;
  href: string;
  icon?: React.ReactNode;
}) {
  return (
    <Link href={href} className="group block h-full">
      <Card className="h-full transition-shadow group-hover:shadow-[var(--shadow-popover)]">
        <CardHeader className="flex-row items-center gap-3 pb-2">
          {icon && (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-soft-green text-primary">
              {icon}
            </span>
          )}
          <CardTitle className="group-hover:text-primary">{name}</CardTitle>
        </CardHeader>
        <CardContent className="flex items-end justify-between gap-3 pt-0">
          <p className="text-sm text-muted-foreground">{description}</p>
          <ArrowRight className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
        </CardContent>
      </Card>
    </Link>
  );
}
