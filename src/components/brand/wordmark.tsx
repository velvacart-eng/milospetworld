import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";
import { brandAssets } from "@/config/assets";

/**
 * Brand logo using the owner-supplied horizontal wordmark (milo-graphics kit).
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("inline-flex items-center gap-3", className)}
      aria-label={`${siteConfig.name} — home`}
    >
      <Image
        src={brandAssets.horizontalWordmark}
        alt={siteConfig.name}
        width={722}
        height={204}
        className="h-10 w-auto sm:h-11"
        priority={false}
      />
      <span className="hidden text-[10px] font-bold uppercase tracking-[0.18em] text-honey lg:block">
        {siteConfig.tagline}
      </span>
    </Link>
  );
}
