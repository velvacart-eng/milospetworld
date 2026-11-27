"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { SearchDialog } from "./search-dialog";

export function SearchButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search the site"
        className="hidden h-10 items-center gap-2 rounded-[var(--radius-control)] border border-white/25 bg-white/10 px-4 text-sm font-medium text-white transition-colors hover:bg-white/20 sm:inline-flex"
      >
        <Search className="size-4" aria-hidden />
        Search…
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search the site"
        className="inline-flex size-10 items-center justify-center rounded-[var(--radius-control)] text-white transition-colors hover:bg-white/10 sm:hidden"
      >
        <Search className="size-5" aria-hidden />
      </button>
      <SearchDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
