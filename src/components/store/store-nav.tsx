import Link from "next/link";
import { Container } from "@/components/ui/container";
import { CartBadge } from "./cart-badge";
import { StoreSearch } from "./store-search";
import { StoreLogo } from "./store-logo";
import { StoreMobileMenu } from "./store-mobile-menu";

/** Branded store header: logo, search, categories, cart + mobile menu. */
export function StoreNav({ categories }: {
  categories: { slug: string; name: string }[];
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-cream/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-3">
        <StoreLogo />

        <div className="hidden flex-1 justify-center sm:flex">
          <StoreSearch />
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/store"
            className="hidden rounded-full px-3 py-2 text-sm font-semibold text-charcoal transition hover:bg-soft-green md:block"
          >
            Shop
          </Link>
          <CartBadge />
          <div className="sm:hidden">
            <StoreMobileMenu categories={categories} />
          </div>
        </div>
      </Container>

      {/* Category rail — horizontally scrollable on all sizes */}
      <div className="border-t border-border/60 bg-white/60">
        <Container>
          <nav className="flex items-center gap-1 overflow-x-auto py-1.5 text-[13px] font-semibold text-charcoal [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Link
              href="/store"
              className="whitespace-nowrap rounded-full px-3 py-1.5 transition hover:bg-soft-green"
            >
              All products
            </Link>
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/store/category/${c.slug}`}
                className="whitespace-nowrap rounded-full px-3 py-1.5 capitalize transition hover:bg-soft-green"
              >
                {c.name}
              </Link>
            ))}
          </nav>
        </Container>
      </div>
    </header>
  );
}
