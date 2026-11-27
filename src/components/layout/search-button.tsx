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
        className="inline-flex size-12 items-center justify-center rounded-full bg-[#f3e8d7] text-[#124d2c] transition-colors hover:bg-[#ecd9bd]"
      >
        <Search className="size-5" aria-hidden />
      </button>
      <SearchDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
