import Link from "next/link";
import { User } from "lucide-react";
import { CartBadge } from "./cart-badge";
import { StoreDesktopNav } from "./store-desktop-nav";
import { StoreMobileMenu } from "./store-mobile-menu";
import { StoreSearchToggle } from "./store-search-toggle";
import { AnnouncementBar } from "./announcement-bar";

/**
 * Store header — mirrors the main site's Header exactly (announcement bar,
 * overlapping logo, centered desktop nav, icon buttons) but with store
 * menu items: categories on desktop, store links in the mobile drawer.
 */
export function StoreNav({ categories }: {
  categories: { slug: string; name: string }[];
}) {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-[#faf5ed]">
      {/* Announcement bar — rotating store messages */}
      <AnnouncementBar />

      {/* Nav row — logo overlaps the bars, same as the main site */}
      <div className="relative mx-auto flex h-[60px] w-full max-w-[var(--container-content)] items-center gap-4 px-4 sm:px-6 lg:h-[60px] lg:gap-8 lg:px-8">
        {/* eslint-disable-next-line @next/next/no-img-element -- local brand asset */}
        {/* Link stays static so the img's lg:absolute positions against the
            row (like the main site), not the link box. */}
        <Link href="/store" aria-label="Milo's Pet World Store — home" className="z-[5] shrink-0">
          <img
            src="/graphics/v3/header-logo-v3.webp"
            alt="Milo's Pet World"
            width={200}
            height={90}
            className="block h-[56px] w-[125px] object-contain min-[400px]:h-[63px] min-[400px]:w-[140px] lg:absolute lg:-top-[22px] lg:left-0 lg:h-[90px] lg:w-[200px]"
          />
        </Link>

        {/* Desktop store nav — centered */}
        <div className="hidden lg:absolute lg:left-1/2 lg:top-1/2 lg:block lg:-translate-x-1/2 lg:-translate-y-1/2">
          <StoreDesktopNav categories={categories} />
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <StoreSearchToggle />
          <Link
            href="/store/track"
            aria-label="My account — track your order"
            className="hidden h-10 items-center gap-1.5 rounded-full border border-border bg-white px-3 text-sm font-semibold text-charcoal transition hover:border-primary/40 md:inline-flex"
          >
            <User className="h-4 w-4" />
            My account
          </Link>
          <CartBadge />
          <div className="lg:hidden">
            <StoreMobileMenu categories={categories} />
          </div>
        </div>
      </div>
    </header>
  );
}
