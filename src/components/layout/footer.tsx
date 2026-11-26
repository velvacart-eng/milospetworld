import Link from "next/link";
import { navSections, siteConfig } from "@/config/site";
import { Container } from "@/components/ui/container";
import { Wordmark } from "@/components/brand/wordmark";
import { MobileNav } from "./mobile-nav";

const trustLinks = [
  { label: "Editorial Policy", href: "/editorial-policy" },
  { label: "How We Research", href: "/how-we-research" },
  { label: "Affiliate Disclosure", href: "/affiliate-disclosure" },
] as const;

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-cream/95 backdrop-blur">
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

      <Container className="flex h-16 items-center justify-between gap-4">
        <Wordmark />

        {/* Desktop nav */}
        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {navSections.map((section) => (
              <li key={section.label} className="group relative">
                <Link
                  href={section.href}
                  className="inline-flex items-center rounded-md px-3 py-2 text-sm font-semibold text-charcoal transition-colors hover:bg-soft-green hover:text-primary"
                >
                  {section.label}
                </Link>
                {"children" in section && section.children && (
                  <div className="invisible absolute left-0 top-full z-50 w-64 pt-2 opacity-0 transition-all group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                    <ul className="rounded-[var(--radius-card)] border border-border bg-white p-2 shadow-[var(--shadow-popover)]">
                      {section.children.map((child) => (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            className="block rounded-md px-3 py-2 text-sm text-charcoal transition-colors hover:bg-soft-green hover:text-primary"
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          {/* Search foundation — navigates to discovery once search ships */}
          <Link
            href="/products"
            className="hidden h-10 items-center rounded-[var(--radius-control)] border border-border bg-white px-4 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-charcoal sm:inline-flex"
            aria-label="Search products"
          >
            Search products…
          </Link>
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
          <p className="font-heading text-lg font-extrabold text-white">Milo&apos;s Pet World</p>
          <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-honey">
            {siteConfig.tagline}
          </p>
          <p className="mt-4 text-sm leading-relaxed">
            Independent product discovery and buying guides for dogs. Evidence first, commissions
            disclosed.
          </p>
        </div>

        <nav aria-label="Dogs">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Dogs</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {navSections[0]?.children?.slice(1).map((child) => (
              <li key={child.href}>
                <Link href={child.href} className="transition-colors hover:text-honey">
                  {child.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Discover">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Discover</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {[
              { label: "Product Discovery", href: "/products" },
              { label: "Shop by Need", href: "/shop-by-need" },
              { label: "Buying Guides", href: "/guides" },
              { label: "Comparisons", href: "/compare" },
              { label: "Pet Tools", href: "/tools" },
              { label: "Happy Pet Journal", href: "/journal" },
            ].map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition-colors hover:text-honey">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Trust">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Trust</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {trustLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition-colors hover:text-honey">
                  {link.label}
                </Link>
              </li>
            ))}
            {[
              { label: "Meet Milo", href: "/meet-milo" },
              { label: "About Us", href: "/about" },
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
