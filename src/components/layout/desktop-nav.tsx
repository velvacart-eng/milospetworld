"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { navSections, type NavItem } from "@/config/site";
import { cn } from "@/lib/utils";

function MegaMenu({ item }: { item: NavItem }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLLIElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closedByEscape = useRef(false);

  // Click-outside dismissal
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        closedByEscape.current = true;
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <li
      ref={rootRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
        onFocus={() => {
          if (closedByEscape.current) {
            closedByEscape.current = false;
            return;
          }
          setOpen(true);
        }}
        onBlur={() => {
          closedByEscape.current = false;
        }}
        className={cn(
          "inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1 py-2 text-sm font-bold text-[#101614] transition-colors hover:bg-[#faead5] hover:text-[#101614] xl:px-1.5",
          open && "bg-[#faead5] text-[#101614]",
        )}
      >
        {item.label}
        <ChevronDown
          className={cn("size-3.5 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>

      {open && item.children && (
        <div className="absolute left-1/2 top-full z-50 w-[min(42rem,calc(100vw-2rem))] -translate-x-1/2 pt-3">
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-white shadow-[var(--shadow-popover)]">
            <div className="grid gap-1 p-3 sm:grid-cols-2">
              {item.children.map((child) => (
                <Link
                  key={child.href}
                  href={child.href}
                  onClick={() => setOpen(false)}
                  className="group rounded-lg px-4 py-3 transition-colors hover:bg-soft-green"
                >
                  <span className="block text-sm font-bold text-charcoal group-hover:text-primary">
                    {child.label}
                  </span>
                  {child.description && (
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                      {child.description}
                    </span>
                  )}
                </Link>
              ))}
            </div>
            <div className="border-t border-border bg-soft-green/60 px-5 py-3">
              <Link
                href={item.href}
                onClick={() => setOpen(false)}
                className="text-sm font-semibold text-primary hover:underline"
              >
                View all dog categories →
              </Link>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

export function DesktopNav() {
  return (
    <nav aria-label="Primary" className="hidden lg:block">
      <ul className="flex items-center gap-1.5 xl:gap-3">
        {navSections.map((item) =>
          item.megaMenu ? (
            <MegaMenu key={item.label} item={item} />
          ) : (
            <li key={item.label}>
              <Link
                href={item.href}
                className="inline-flex items-center whitespace-nowrap rounded-md px-1 py-2 text-sm font-bold text-[#101614] transition-colors hover:bg-[#faead5] hover:text-[#101614] xl:px-1.5"
              >
                {item.label}
              </Link>
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}
