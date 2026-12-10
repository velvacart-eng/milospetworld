"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Store desktop nav — same visual language as the main site's DesktopNav. */
export function StoreDesktopNav({
  categories,
}: {
  categories: { slug: string; name: string }[];
}) {
  const pathname = usePathname();

  const linkCls = (active: boolean) =>
    cn(
      "inline-flex items-center rounded-md px-2.5 py-2 text-sm font-bold text-[#101614] transition-colors hover:bg-[#faead5]",
      active && "bg-[#faead5]",
    );

  return (
    <nav aria-label="Store">
      <ul className="flex items-center gap-3 lg:gap-5">
        <li>
          <Link href="/store" className={linkCls(pathname === "/store")}>
            Shop
          </Link>
        </li>
        {categories.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/store/category/${c.slug}`}
              className={cn(linkCls(pathname === `/store/category/${c.slug}`), "capitalize")}
            >
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
