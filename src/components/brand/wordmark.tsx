import Link from "next/link";
import { PawPrint } from "lucide-react";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

/**
 * Temporary text-based brand logo. Replace with approved logo assets when supplied.
 * Mascot: friendly Golden Retriever "Milo" with forest-green bandana (illustrated in brand assets).
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-center gap-2.5 font-heading font-extrabold tracking-tight text-primary",
        className,
      )}
      aria-label={`${siteConfig.name} — home`}
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-white">
        <PawPrint className="size-5" aria-hidden />
      </span>
      <span className="leading-none">
        Milo&apos;s Pet World
        <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[0.18em] text-honey">
          {siteConfig.tagline}
        </span>
      </span>
    </Link>
  );
}
