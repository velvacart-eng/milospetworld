import Link from "next/link";
import { Container } from "@/components/ui/container";
import { CartBadge } from "./cart-badge";
import { StoreSearch } from "./store-search";
import { PawIcon } from "@/components/ui/paw-icon";

/** Branded store header: announcement + logo, search, categories, cart. */
export function StoreNav({ categories }: {
  categories: { slug: string; name: string }[];
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-cream/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link
          href="/store"
          className="flex shrink-0 items-center gap-2"
          aria-label="Milo's Pet World Store — home"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
            <PawIcon className="h-5 w-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-[15px] font-black tracking-tight text-charcoal">
              Milo&apos;s Pet World
            </span>
            <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
              Store
            </span>
          </span>
        </Link>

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
        </div>
      </Container>

      {/* Category rail */}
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

      {/* Mobile search */}
      <Container className="pb-3 sm:hidden">
        <StoreSearch />
      </Container>
    </header>
  );
}
