import Link from "next/link";
import { dogCategories, siteConfig } from "@/config/site";
import { Container } from "@/components/ui/container";
import { PawIcon } from "@/components/ui/paw-icon";
import { MobileNav } from "./mobile-nav";
import { DesktopNav } from "./desktop-nav";
import { SearchButton } from "./search-button";

export function Header() {
  return (
    <header className="sticky top-0 z-50 bg-[#faf5ed]">
      {/* Announcement bar — v3 reference: 45px, dark green */}
      <div className="bg-[#124d2c] text-white">
        <p className="flex h-[45px] items-center justify-center px-4 text-center text-xs font-semibold sm:text-base">
          <PawIcon className="mr-1 inline-block h-[1em] w-[1.1em] align-[-0.15em] text-[#e7a936]" />{" "}
          Discover Dog Products, Helpful Guides &amp; Care Tips
        </p>
      </div>

      {/* Nav row — logo is absolutely positioned, overlapping the bars */}
      <div className="relative mx-auto flex h-[60px] w-full max-w-[var(--container-content)] items-center gap-4 px-4 sm:px-6 lg:h-[60px] lg:gap-8 lg:px-8">
        {/* eslint-disable-next-line @next/next/no-img-element -- local brand asset */}
        <img
          src="/graphics/v3/header-logo-v3.webp"
          alt={siteConfig.name}
          width={200}
          height={90}
          className="relative z-[5] block h-[56px] w-[125px] shrink-0 object-contain min-[400px]:h-[63px] min-[400px]:w-[140px] lg:absolute lg:-top-[22px] lg:left-0 lg:h-[90px] lg:w-[200px]"
        />

        {/* Desktop nav with mega menu — offset right of the absolute logo */}
        <div className="hidden lg:ml-[32%] lg:block">
          <DesktopNav />
        </div>

        <div className="ml-auto flex items-center gap-3">
          <SearchButton />
          <MobileNav />
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto border-t border-border bg-charcoal text-white/80">
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-1">
          <p className="flex items-center gap-2.5">
            <span className="inline-flex items-center rounded-lg bg-cream px-3 py-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element -- local brand asset */}
              <img
                src="/graphics/v3/header-logo-v3.webp"
                alt={siteConfig.name}
                width={140}
                height={63}
                className="h-9 w-auto object-contain"
              />
            </span>
          </p>
          <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-honey">
            {siteConfig.tagline}
          </p>
          <p className="mt-4 text-sm leading-relaxed">
            Independent product discovery and buying guides for dogs. Evidence first, commissions
            disclosed.
          </p>
        </div>

        <nav aria-label="Explore">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Explore</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {[
              { label: "Product Catalogue", href: "/products" },
              { label: "Shop by Need", href: "/shop-by-need" },
              { label: "Brands", href: "/brands" },
              { label: "Dogs", href: "/dogs" },
            ].map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="font-semibold text-white/90 transition-colors hover:text-honey"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            {dogCategories.map((child) => (
              <li key={child.href} className="ml-3">
                <Link href={child.href} className="transition-colors hover:text-honey">
                  {child.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="About">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">About</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {[
              { label: "About Us", href: "/about" },
              { label: "Meet Milo", href: "/meet-milo" },
              { label: "How We Research", href: "/how-we-research" },
              { label: "Editorial Policy", href: "/editorial-policy" },
              { label: "Contact", href: "/contact" },
            ].map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition-colors hover:text-honey">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Transparency">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Transparency</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {[
              { label: "Affiliate Disclosure", href: "/affiliate-disclosure" },
              { label: "Photo Credits", href: "/photo-credits" },
              { label: "Privacy Policy", href: "/privacy-policy" },
              { label: "Terms", href: "/terms" },
              { label: "Cookie Policy", href: "/cookie-policy" },
            ].map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition-colors hover:text-honey">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs leading-relaxed text-white/50">
            Independent dog product research. We never accept payment for placement — commissions
            are always disclosed.
          </p>
        </nav>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col items-center justify-between gap-3 py-6 text-xs sm:flex-row">
          <p>
            © {year} {siteConfig.name}. All rights reserved.
          </p>
          <nav
            aria-label="Legal"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
          >
            {[
              { label: "Privacy Policy", href: "/privacy-policy" },
              { label: "Terms", href: "/terms" },
              { label: "Cookie Policy", href: "/cookie-policy" },
            ].map((link) => (
              <Link key={link.href} href={link.href} className="transition-colors hover:text-honey">
                {link.label}
              </Link>
            ))}
          </nav>
        </Container>
      </div>
    </footer>
  );
}
