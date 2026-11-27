import Image from "next/image";
import Link from "next/link";
import { brandAssets } from "@/config/assets";

/**
 * Homepage hero — rebuilt to the approved reference composition:
 * cream field blending into a photograph filling the right ~60%,
 * editable HTML copy on the left, honey doodles + green wave.
 * Clean licensed photo (no baked annotations).
 */
export function Hero() {
  return (
    <section className="px-3 pb-3 pt-0 sm:px-4" aria-label="Welcome">
      <div className="relative mx-auto flex max-w-[1500px] flex-col overflow-hidden rounded-xl bg-cream sm:block">
        {/* Photograph — right ~62% desktop; stacked below copy on mobile */}
        <div className="absolute inset-y-0 right-0 w-[62%] max-sm:static max-sm:order-2 max-sm:aspect-[4/3] max-sm:w-full">
          <Image
            src={brandAssets.heroImage}
            alt="A happy dog outdoors"
            fill
            priority
            sizes="(max-width: 640px) 100vw, 62vw"
            className="object-cover object-[68%_center]"
          />
        </div>
        {/* Cream → transparent blend over the photo's left edge */}
        <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-cream via-cream/85 to-transparent sm:block sm:via-cream/60 lg:via-cream/40" />
        <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-cream/70 via-transparent to-transparent sm:block" />

        {/* Copy — left column */}
        <div className="relative z-10 order-1 flex min-h-[280px] flex-col justify-center px-6 py-10 pb-16 sm:min-h-[340px] sm:px-10 sm:pb-10 lg:min-h-[372px] lg:justify-start lg:px-[92px] lg:pb-8 lg:pt-13">
          <h1 className="font-heading text-[34px] font-extrabold leading-[1.05] tracking-tight text-charcoal sm:text-5xl lg:text-[57px]">
            Find the Best
            <br />
            for Your Best Friend
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-charcoal/75 sm:max-w-xl sm:text-lg lg:text-[22px]">
            Thoughtfully researched dog products, honest advice and helpful care guides — all in
            one place.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/dogs"
              className="inline-flex h-[52px] items-center rounded-full bg-primary px-8 text-base font-bold text-white transition-colors hover:bg-primary-dark"
            >
              Explore Dog Products
            </Link>
            <Link
              href="/guides"
              className="inline-flex h-[52px] items-center rounded-full border-2 border-primary px-8 text-base font-bold text-primary transition-colors hover:bg-primary-soft"
            >
              Read Care Guides
            </Link>
          </div>
        </div>

        {/* Honey doodles — decorative */}
        <svg
          className="pointer-events-none absolute right-[30%] top-8 hidden h-16 w-16 text-honey/70 lg:block"
          viewBox="0 0 64 64"
          fill="currentColor"
          aria-hidden
        >
          <path d="M32 56s-20-12.4-20-28a11 11 0 0 1 20-6.6A11 11 0 0 1 52 28c0 15.6-20 28-20 28z" />
        </svg>
        <svg
          className="pointer-events-none absolute bottom-16 left-[46%] hidden h-10 w-10 text-honey/60 lg:block"
          viewBox="0 0 48 48"
          fill="currentColor"
          aria-hidden
        >
          <ellipse cx="24" cy="30" rx="9" ry="7" />
          <ellipse cx="10" cy="20" rx="4" ry="5" />
          <ellipse cx="19" cy="14" rx="4" ry="5" />
          <ellipse cx="29" cy="14" rx="4" ry="5" />
          <ellipse cx="38" cy="20" rx="4" ry="5" />
        </svg>

        {/* Green wave — bottom-left accent */}
        <svg
          className="pointer-events-none absolute -bottom-px left-0 h-16 w-64 text-primary/90"
          viewBox="0 0 256 64"
          preserveAspectRatio="none"
          aria-hidden
        >
          <path
            d="M0 64 C60 20 120 8 256 30 L256 64 Z"
            fill="currentColor"
            opacity="0.9"
          />
        </svg>
      </div>
    </section>
  );
}
