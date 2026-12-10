import Link from "next/link";
import { Container } from "@/components/ui/container";
import { CartBadge } from "./cart-badge";
import { StoreSearch } from "./store-search";
import { StoreLogo } from "./store-logo";
import { StoreMobileMenu } from "./store-mobile-menu";
import { CategoryRail } from "./category-rail";

/** Branded store header: logo, search, categories, cart + mobile menu. */
export function StoreNav({ categories }: {
  categories: { slug: string; name: string }[];
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-cream/95 backdrop-blur">
      <Container className="flex items-center justify-between gap-3 py-2 lg:py-3">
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

      {/* Category rail — active state aware, scrollable on all sizes */}
      <div className="border-t border-border/60 bg-white/60">
        <Container>
          <CategoryRail categories={categories} />
        </Container>
      </div>
    </header>
  );
}
