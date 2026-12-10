"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Category pill rail with active-state highlighting. */
export function CategoryRail({
  categories,
}: {
  categories: { slug: string; name: string }[];
}) {
  const pathname = usePathname();

  const pill = (href: string, label: string, active: boolean, capitalize = false) => (
    <Link
      key={href}
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold transition",
        capitalize && "capitalize",
        active
          ? "bg-primary text-white shadow-sm"
          : "text-charcoal hover:bg-soft-green",
      )}
    >
      {label}
    </Link>
  );

  return (
    <nav className="flex items-center gap-1 overflow-x-auto py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {pill("/store", "All products", pathname === "/store" || pathname === "/store/")}
      {categories.map((c) =>
        pill(
          `/store/category/${c.slug}`,
          c.name,
          pathname === `/store/category/${c.slug}`,
          true,
        ),
      )}
    </nav>
  );
}
