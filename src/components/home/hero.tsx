import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { brandAssets } from "@/config/assets";

/**
 * Homepage hero — cream (#fff8ec) editorial panel on the left blending
 * via gradient into dog photography on the right.
 */
export function Hero() {
  return (
    <section className="px-3 pb-3 pt-0 sm:px-4" aria-label="Welcome">
      <div className="relative mx-auto flex max-w-[1500px] flex-col overflow-hidden rounded-xl bg-cream sm:block">
        {/* Dog photography — right ~55% desktop; stacked below copy on mobile */}
        <div className="relative order-2 aspect-[4/3] w-full sm:absolute sm:inset-y-0 sm:right-0 sm:order-none sm:aspect-auto sm:w-[55%]">
          <Image
            src={brandAssets.heroDog}
            alt="Milo, the Milo's Pet World golden retriever mascot"
            fill
            priority
            sizes="(max-width: 640px) 100vw, 55vw"
            className="object-cover object-[70%_center]"
          />
        </div>

        {/* Cream → transparent gradient blending into the photo */}
        <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-cream via-cream/80 to-transparent sm:block lg:via-cream/60" />
        <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-cream/60 via-transparent to-transparent sm:block" />

        {/* Copy — left editorial panel */}
        <div className="relative z-10 order-1 flex min-h-[300px] flex-col justify-center px-6 py-10 sm:min-h-[380px] sm:px-10 lg:min-h-[430px] lg:px-16">
          <Badge variant="honey" className="mb-5 w-fit">
            A world of happy tails
          </Badge>
          <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-charcoal sm:text-5xl lg:text-6xl">
            Good things for your <span className="text-primary">best friend</span>.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-charcoal/70">
            Discover thoughtfully researched dog products, helpful training resources and
            everyday essentials to make life with your best friend even better.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <ButtonLink href="/dogs" size="lg">
              Explore Dog Essentials
            </ButtonLink>
            <ButtonLink href="/how-we-research" variant="outline" size="lg">
              How We Research
            </ButtonLink>
          </div>
          <p className="mt-6 text-sm text-charcoal/60">
            Independent research · Human editorial review · Affiliate disclosure always visible
          </p>
        </div>
      </div>
    </section>
  );
}
