import Image from "next/image";
import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { brandAssets } from "@/config/assets";

/**
 * Homepage hero — full-width supplied banner artwork (milo-graphics
 * hero-dog.webp) with editable HTML content overlaid on the left,
 * per the approved mockup composition.
 */
export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div className="relative aspect-[4/3] w-full sm:aspect-[21/9] lg:aspect-[12/5]">
        <Image
          src={brandAssets.heroDog}
          alt="Milo, the Milo's Pet World golden retriever mascot"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        {/* Legibility gradient — dark on the left where copy sits */}
        <div className="absolute inset-0 bg-gradient-to-r from-charcoal/80 via-charcoal/35 to-transparent" />
        <Container className="absolute inset-0 flex items-center">
          <div className="max-w-xl pb-6 pt-16 sm:pb-10">
            <Badge variant="honey" className="mb-5">
              A world of happy tails
            </Badge>
            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-6xl">
              Good things for your <span className="text-honey">best friend</span>.
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/90">
              Discover thoughtfully researched dog products, helpful training resources and
              everyday essentials to make life with your best friend even better.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <ButtonLink href="/dogs" size="lg" className="bg-honey text-charcoal hover:bg-honey/90">
                Explore Dog Essentials
              </ButtonLink>
              <ButtonLink
                href="/how-we-research"
                variant="outline"
                size="lg"
                className="border-white/60 bg-white/10 text-white hover:bg-white/20"
              >
                How We Research
              </ButtonLink>
            </div>
            <p className="mt-6 text-sm text-white/75">
              Independent research · Human editorial review · Affiliate disclosure always visible
            </p>
          </div>
        </Container>
      </div>
    </section>
  );
}
