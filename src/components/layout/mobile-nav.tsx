"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu } from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { navSections } from "@/config/site";
import { cn } from "@/lib/utils";
import { Wordmark } from "@/components/brand/wordmark";

export function MobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>
        <button
          type="button"
          aria-label="Open menu"
          className="inline-flex size-10 items-center justify-center rounded-md text-[#101614] hover:bg-[#faead5] lg:hidden"
        >
          <Menu className="size-6" />
        </button>
      </DialogPrimitive.Trigger>

      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-charcoal/50 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-label="Site navigation"
          className={cn(
            "fixed inset-y-0 right-0 z-50 flex w-[min(24rem,88vw)] flex-col bg-cream shadow-[var(--shadow-popover)]",
            "focus:outline-none",
            "data-[state=open]:animate-in data-[state=open]:slide-in-from-right",
          )}
        >
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <Wordmark />
            <DialogPrimitive.Close
              aria-label="Close menu"
              className="inline-flex size-10 items-center justify-center rounded-md text-charcoal hover:bg-soft-green"
            >
              <svg
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </DialogPrimitive.Close>
          </div>

          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-3 py-4">
            <ul className="flex flex-col gap-1">
              {navSections.map((section) => (
                <li key={section.label}>
                  {section.children ? (
                    <MobileGroup
                      label={section.label}
                      href={section.href}
                      children_={section.children}
                      onNavigate={() => setOpen(false)}
                    />
                  ) : (
                    <Link
                      href={section.href}
                      onClick={() => setOpen(false)}
                      className="block rounded-md px-3 py-3 text-base font-semibold text-charcoal hover:bg-soft-green"
                    >
                      {section.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="border-t border-border px-5 py-4">
            <p className="text-xs text-muted-foreground">Better Choices. Happier Pets.</p>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function MobileGroup({
  label,
  href,
  children_,
  onNavigate,
}: {
  label: string;
  href: string;
  children_: readonly { label: string; href: string; description?: string }[];
  onNavigate: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div>
      <div className="flex items-center">
        <Link
          href={href}
          onClick={onNavigate}
          className="flex-1 rounded-md px-3 py-3 text-base font-semibold text-charcoal hover:bg-soft-green"
        >
          {label}
        </Link>
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={`${expanded ? "Collapse" : "Expand"} ${label}`}
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex size-10 items-center justify-center rounded-md text-muted-foreground hover:bg-soft-green"
        >
          <ChevronDown className={cn("size-5 transition-transform", expanded && "rotate-180")} />
        </button>
      </div>
      {expanded && (
        <ul className="ml-3 mt-1 flex flex-col gap-0.5 border-l border-border pl-3">
          {children_.map((child) => (
            <li key={child.href}>
              <Link
                href={child.href}
                onClick={onNavigate}
                className="block rounded-md px-3 py-2.5 text-sm text-muted-foreground hover:bg-soft-green hover:text-primary"
              >
                {child.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
