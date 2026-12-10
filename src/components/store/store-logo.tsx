import Link from "next/link";
import Image from "next/image";
import { brandAssets } from "@/config/assets";
import { cn } from "@/lib/utils";

/** Store logo — same owner-supplied brand lockup as the main site. */
export function StoreLogo({ className }: { className?: string }) {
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
        className="h-10 w-auto object-cover sm:h-12"
      />
    </Link>
  );
}
