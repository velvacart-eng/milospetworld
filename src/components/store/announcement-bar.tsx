"use client";

import { useEffect, useState } from "react";
import { PawIcon } from "@/components/ui/paw-icon";

const ITEMS = [
  "Free shipping on orders over $75",
  "Secure checkout — cards, Apple Pay & PayPal",
  "30-day hassle-free returns",
];

/** Announcement bar styled like the main site's dark-green bar. */
export function AnnouncementBar() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % ITEMS.length), 4000);
    return () => clearInterval(t);
  }, []);

  const text = ITEMS[i] ?? ITEMS[0];
  if (!text) return null;

  return (
    <div className="bg-[#124d2c] text-white">
      <p className="flex h-[45px] items-center justify-center gap-1.5 px-4 text-center text-sm font-semibold">
        <PawIcon className="h-[1em] w-[1.1em] shrink-0 text-[#e7a936]" />
        <span key={text} className="animate-in fade-in duration-500">
          {text}
        </span>
      </p>
    </div>
  );
}
