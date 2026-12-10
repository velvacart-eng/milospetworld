import Image from "next/image";
import Link from "next/link";
import { brandAssets } from "@/config/assets";

/**
 * Homepage hero — v3 reference composition: continuous cream-to-photo
 * blend, masked dog photo on the right, editable HTML copy with
 * honey heart/rays/paw accents and green wave.
 */
export function Hero() {
  return (
    <section className="px-3 pb-3 pt-0 sm:px-4" aria-label="Welcome">
      <div className="relative mx-auto flex max-w-[var(--container-content)] flex-col overflow-hidden rounded-[13px] bg-[#faefdf] lg:block lg:h-[clamp(372px,32vw,440px)] lg:bg-[linear-gradient(105deg,#fbe0c1_0%,#faefdf_35%,#faefdf_65%)]">
        {/* Wave accent — bottom-left, desktop only */}
        <svg
          className="pointer-events-none absolute bottom-0 left-0 z-0 hidden h-[115px] w-[165px] lg:block"
          viewBox="0 0 165 115"
          aria-hidden
        >
          <path d="M0 0Q70 70 165 115H0Z" fill="#648c5e" />
          <path d="M0 25Q65 42 130 115H0Z" fill="#245c46" />
        </svg>

        {/* Dog photo — right 60%, left edge masked for a seamless blend */}
        <div className="relative order-2 aspect-[16/9] sm:aspect-[2/1] w-full lg:absolute lg:inset-y-0 lg:right-0 lg:order-none lg:aspect-auto lg:w-[60%]">
          <Image
            src={brandAssets.heroV3}
            alt="Milo, a golden retriever wearing a green bandana"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 60vw"
            className="object-cover object-right [mask-image:linear-gradient(to_bottom,transparent,#000_16%)] lg:translate-x-[7%] lg:object-[right_center] lg:[mask-image:linear-gradient(to_right,transparent_0%,#000_23%,#000_100%)]"
          />
        </div>

        {/* Cream overlay gradient — desktop only */}
        <div className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(90deg,#fbe2c5_0%,#faefdf_24%,#faefdf_32%,rgba(250,239,223,.85)_37%,rgba(250,239,223,.4)_43%,rgba(250,239,223,0)_50%)] lg:block" />

        {/* Copy */}
        <div className="relative z-10 order-1 mx-auto w-full max-w-[var(--container-content)] px-5 pb-6 pt-7 sm:px-8 lg:px-12 lg:pb-0 lg:pt-16">
          {/* Rays accent — desktop only */}
          <svg
            className="pointer-events-none absolute -left-[53px] top-[35px] hidden h-[60px] w-[55px] lg:block"
            fill="none"
            stroke="#e7a30b"
            strokeLinecap="round"
            strokeWidth="8"
            viewBox="0 0 60 65"
            aria-hidden
          >
            <path d="M8 53l20 2M15 22l21 16M43 7l6 21" />
          </svg>

          <h1 className="text-[36px] font-black leading-[1.08] tracking-[-0.6px] text-[#103421] sm:text-[42px] lg:text-[56px] lg:leading-[1.04] lg:tracking-[-1.1px]">
            Find the Best
            <br />
            for Your Best Friend{" "}
            <svg
              className="mb-[-4px] ml-[7px] inline-block h-[30px] w-[30px] rotate-[17deg] text-[#e7a30b] lg:h-[50px] lg:w-[50px]"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.5"
              viewBox="0 0 24 24"
              aria-hidden
            >
              <path d="M12 21S2 13 2 6.8C2 1 9 1 12 7c3-6 10-6 10-.2C22 13 12 21 12 21Z" />
            </svg>
          </h1>
          <p className="mt-4 text-[17px] leading-[1.3] text-[#101714] sm:text-[19px] lg:mt-3 lg:text-[23px]">
            Trusted dog products, honest advice{" "}
            <br className="hidden sm:inline" />
            and helpful care guides — all in one place.
          </p>
          <p className="mt-3 max-w-md text-[15px] leading-snug text-[#101714]/80 sm:text-base lg:mt-2">
            Independent research, verified prices and honest recommendations — so you can choose
            with confidence.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 lg:mt-7 lg:gap-[18px]">
            <Link
              href="/dogs"
              className="inline-flex h-[46px] min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#0d4628] bg-[linear-gradient(112deg,#10532f,#0c4829_65%,#10552f)] px-[18px] text-sm font-extrabold text-white transition-colors hover:bg-[#0a3c23] lg:h-[54px] lg:min-h-[54px] lg:w-[307px] lg:gap-3 lg:px-7 lg:text-lg"
            >
              <svg
                className="h-[18px] w-[18px] flex-none text-[#ffc000] lg:h-[23px] lg:w-[23px]"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                aria-hidden
              >
                <path d="M3 3h9l9 9-9 9-9-9z" />
                <circle cx="7.5" cy="7.5" r="1" />
              </svg>
              <span>Explore Dog Products</span>
              <svg
                className="h-[18px] w-[18px] flex-none lg:h-[23px] lg:w-[23px]"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                aria-hidden
              >
                <path d="M4 12h15m-6-6 6 6-6 6" />
              </svg>
            </Link>
            <Link
              href="/guides"
              className="inline-flex h-[46px] min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-full border-[1.3px] border-[#104d2d] bg-[linear-gradient(110deg,#fff5e7d9,#f9ecd9b8)] px-[18px] text-sm font-extrabold text-[#103d26] transition-colors hover:bg-[#fff5e7] lg:h-[54px] lg:min-h-[54px] lg:w-[243px] lg:gap-3 lg:px-7 lg:text-lg"
            >
              <svg
                className="h-[18px] w-[18px] flex-none lg:h-[23px] lg:w-[23px]"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                aria-hidden
              >
                <path d="M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-1-6-2-10 1zm0 0v16" />
              </svg>
              <span>Read Care Guides</span>
            </Link>
          </div>
        </div>

        {/* Paw accent — desktop only */}
        <svg
          className="pointer-events-none absolute left-[27px] top-[208px] z-0 hidden h-[42px] w-[47px] fill-[#dca24c] opacity-55 lg:block"
          viewBox="0 0 48 44"
          aria-hidden
        >
          <ellipse cx="8" cy="17" rx="5" ry="7" transform="rotate(-25 8 17)" />
          <ellipse cx="19" cy="9" rx="5" ry="7" />
          <ellipse cx="31" cy="9" rx="5" ry="7" />
          <ellipse cx="41" cy="18" rx="5" ry="7" transform="rotate(25 41 18)" />
          <path d="M12 33Q12 26 24 20Q36 26 36 33Q36 43 24 39Q12 43 12 33Z" />
        </svg>
      </div>
    </section>
  );
}
