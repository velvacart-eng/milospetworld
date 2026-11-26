"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { navSections } from "@/config/site";

export function MobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-10 items-center justify-center rounded-md text-charcoal hover:bg-soft-green"
      >
        {open ? <X className="size-6" /> : <Menu className="size-6" />}
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full z-40 border-b border-border bg-cream shadow-[var(--shadow-popover)]">
          <nav aria-label="Mobile" className="mx-auto max-w-[var(--container-content)] px-4 py-4">
            <ul className="flex flex-col gap-1">
              {navSections.map((section) => (
                <li key={section.label}>
                  <Link
                    href={section.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-md px-3 py-2.5 text-base font-semibold text-charcoal hover:bg-soft-green"
                  >
                    {section.label}
                  </Link>
                  {"children" in section && section.children && (
                    <ul className="ml-4 mt-1 flex flex-col gap-1 border-l border-border pl-3">
                      {section.children.map((child) => (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            onClick={() => setOpen(false)}
                            className="block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-soft-green hover:text-primary"
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
}
