import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";
import { brandAssets } from "@/config/assets";

/**
 * Brand logo — supplied horizontal wordmark lockup, rendered at the
 * reference size (~300px desktop / ~175px mobile) with no frame.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("inline-flex items-center", className)}
      aria-label={`${siteConfig.name} — home`}
    >
      <Image
        src={brandAssets.horizontalWordmark}
        alt={siteConfig.name}
        width={722}
        height={204}
        className="h-auto w-[175px] lg:w-[300px]"
        priority={false}
      />
    </Link>
  );
}
