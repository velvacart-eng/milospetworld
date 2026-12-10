"use client";

import { useEffect, useState } from "react";
import { Truck, ShieldCheck, RotateCcw } from "lucide-react";

const ITEMS = [
  { icon: Truck, text: "Free shipping on orders over $75" },
  { icon: ShieldCheck, text: "Secure checkout — cards, Apple Pay & PayPal" },
  { icon: RotateCcw, text: "30-day hassle-free returns" },
];

/** Rotating single-line announcement — fits mobile without horizontal scroll. */
export function AnnouncementBar() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % ITEMS.length), 4000);
    return () => clearInterval(t);
  }, []);

  const item = ITEMS[i] ?? ITEMS[0];
  if (!item) return null;
  const { icon: Icon, text } = item;

  return (
    <div className="bg-primary text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-6 px-4 py-2 text-xs font-semibold sm:text-sm">
        <span key={text} className="flex items-center gap-1.5 animate-in fade-in duration-500 lg:hidden">
          <Icon className="h-3.5 w-3.5 shrink-0 text-honey" />
          <span className="truncate">{text}</span>
        </span>
        {/* Desktop: show all three statically */}
        <span className="hidden items-center gap-6 lg:flex">
          {ITEMS.map(({ icon: I2, text: t2 }) => (
            <span key={t2} className="flex items-center gap-1.5">
              <I2 className="h-3.5 w-3.5 text-honey" />
              {t2}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
