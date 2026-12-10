import Link from "next/link";
import Image from "next/image";
import { brandAssets } from "@/config/assets";
import { cn } from "@/lib/utils";

/**
 * Store logo — same owner-supplied brand lockup and sizing as the main
 * site's Wordmark (h-14 mobile / lg:h-[90px]).
 */
export function StoreLogo({
  className,
  imgClassName,
}: {
  className?: string;
  imgClassName?: string;
}) {
  return (
    <Link
      href="/store"
      className={cn("inline-flex items-center", className)}
      aria-label="Milo's Pet World Store — home"
    >
      <Image
        src={brandAssets.headerLogoV3}
        alt="Milo's Pet World"
        width={304}
        height={136}
        className={cn("h-14 w-auto object-cover lg:h-[90px]", imgClassName)}
      />
    </Link>
  );
}
