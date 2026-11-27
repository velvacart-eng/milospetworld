import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";
import { brandAssets } from "@/config/assets";

/**
 * Brand logo using the owner-supplied header lockup (milo-graphics kit).
 * The artwork is full-bleed inside its canvas, so rendered height maps
 * directly to visible artwork: ~56px mobile, ~90px desktop per mockup.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("inline-flex items-center", className)}
      aria-label={`${siteConfig.name} — home`}
    >
      <Image
        src={brandAssets.headerLogo}
        alt={siteConfig.name}
        width={304}
        height={136}
        className="h-14 w-auto rounded-xl object-cover lg:h-[90px]"
        priority={false}
      />
    </Link>
  );
}
