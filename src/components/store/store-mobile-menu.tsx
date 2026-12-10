"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X, Search, PackageSearch, Truck, Mail, ExternalLink } from "lucide-react";
import { StoreLogo } from "./store-logo";

const HELP_LINKS = [
  { href: "/store/track", label: "Track your order", icon: PackageSearch },
  { href: "/store/shipping-returns", label: "Shipping & returns", icon: Truck },
  { href: "/store/contact", label: "Contact us", icon: Mail },
];

/** Mobile hamburger menu — categories, search, and help links. */
export function StoreMobileMenu({
  categories,
}: {
  categories: { slug: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  function close() {
    setOpen(false);
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    close();
    router.push(query ? `/store?q=${encodeURIComponent(query)}` : "/store");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-white text-charcoal transition hover:border-primary/40"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Store menu">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-charcoal/50 backdrop-blur-[2px]"
            onClick={close}
          />
          <aside className="absolute right-0 top-0 flex h-full w-[min(22rem,88vw)] flex-col bg-cream shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <StoreLogo />
              <button
                type="button"
                onClick={close}
                aria-label="Close menu"
                className="rounded-full p-1.5 text-charcoal transition hover:bg-soft-green"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              <form onSubmit={submitSearch} className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search dog products…"
                  className="h-11 w-full rounded-[var(--radius-control)] border border-border bg-white pl-9 pr-3 text-sm outline-none focus:border-primary"
                />
              </form>

              <p className="mt-6 px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Categories
              </p>
              <nav className="mt-2 flex flex-col">
                <Link
                  href="/store"
                  onClick={close}
                  className="rounded-lg px-3 py-2.5 text-sm font-semibold text-charcoal transition hover:bg-soft-green"
                >
                  All products
                </Link>
                {categories.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/store/category/${c.slug}`}
                    onClick={close}
                    className="rounded-lg px-3 py-2.5 text-sm font-semibold capitalize text-charcoal transition hover:bg-soft-green"
                  >
                    {c.name}
                  </Link>
                ))}
              </nav>

              <p className="mt-6 px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Help
              </p>
              <nav className="mt-2 flex flex-col">
                {HELP_LINKS.map(({ href, label, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={close}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-charcoal transition hover:bg-soft-green"
                  >
                    <Icon className="h-4 w-4 text-primary" />
                    {label}
                  </Link>
                ))}
              </nav>
            </div>

            <div className="border-t border-border px-5 py-4">
              <a
                href="https://milospetworld.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
              >
                Visit milospetworld.com guides
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
