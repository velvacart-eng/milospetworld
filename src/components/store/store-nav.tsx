import Link from "next/link";
import { Container } from "@/components/ui/container";
import { CartBadge } from "./cart-badge";
import { PawIcon } from "@/components/ui/paw-icon";

/** Secondary nav bar shown on store pages (site header/footer stay global). */
export function StoreNav({ categories }: {
  categories: { slug: string; name: string }[];
}) {
  return (
    <div className="border-b border-border bg-white">
      <Container>
        <div className="flex h-12 items-center justify-between gap-4">
          <nav className="flex items-center gap-1 overflow-x-auto text-sm font-medium text-charcoal">
            <Link
              href="/store"
              className="mr-2 flex items-center gap-1.5 font-bold text-primary"
            >
              <PawIcon className="h-4 w-4" />
              Milo&apos;s Store
            </Link>
            <Link href="/store" className="rounded px-2 py-1 hover:bg-soft-green">
              All products
            </Link>
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/store/category/${c.slug}`}
                className="whitespace-nowrap rounded px-2 py-1 capitalize hover:bg-soft-green"
              >
                {c.name}
              </Link>
            ))}
          </nav>
          <CartBadge />
        </div>
      </Container>
    </div>
  );
}
