import { Truck, ShieldCheck, RotateCcw } from "lucide-react";

const ITEMS = [
  { icon: Truck, text: "Free shipping on orders over $75" },
  { icon: ShieldCheck, text: "Secure checkout — cards, Apple Pay & PayPal" },
  { icon: RotateCcw, text: "30-day hassle-free returns" },
];

export function AnnouncementBar() {
  return (
    <div className="bg-primary text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-6 overflow-x-auto px-4 py-2 text-xs font-semibold sm:gap-10 sm:text-sm">
        {ITEMS.map(({ icon: Icon, text }) => (
          <span key={text} className="flex shrink-0 items-center gap-1.5">
            <Icon className="h-3.5 w-3.5 text-honey" />
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}
