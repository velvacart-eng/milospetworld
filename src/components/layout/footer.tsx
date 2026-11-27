import Link from "next/link";
import { dogCategories, siteConfig } from "@/config/site";
import { Container } from "@/components/ui/container";
import { Wordmark } from "@/components/brand/wordmark";
import { MobileNav } from "./mobile-nav";
import { DesktopNav } from "./desktop-nav";
import { SearchButton } from "./search-button";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-primary/95 text-white backdrop-blur">
      {/* Announcement bar */}
      <div className="bg-primary text-white">
        <Container className="flex h-9 items-center justify-center">
          <p className="text-center text-xs font-medium sm:text-sm">
            Dog-first product research — independent, evidence-based, and always disclosed.{" "}
            <Link
              href="/affiliate-disclosure"
              className="underline underline-offset-2 hover:no-underline"
            >
              How we make money
            </Link>
          </p>
        </Container>
      </div>

      <Container className="flex min-h-16 items-center justify-between gap-4 py-2 pl-36 sm:pl-40 lg:min-h-[50px] lg:pl-56">
        <Wordmark className="absolute left-4 top-[13px] z-[999] text-transparent sm:left-6 lg:left-8" />

        {/* Desktop nav with mega menu */}
        <DesktopNav />

        <div className="ml-auto flex items-center gap-2">
          <SearchButton />
          <MobileNav />
        </div>
      </Container>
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
            {/* eslint-disable-next-line @next/next/no-img-element -- local brand asset */}
            <img
              src="/graphics/branding/paw-mark.webp"
              alt=""
              width={32}
              height={33}
              className="size-8 rounded-lg object-cover"
            />
            <span className="font-heading text-lg font-extrabold text-white">
              Milo&apos;s Pet World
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
