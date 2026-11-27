import Image from "next/image";
import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { brandAssets } from "@/config/assets";

/**
 * Homepage hero — editable HTML left, owner-supplied hero artwork right
 * (milo-graphics banner crop, used intentionally per handoff README).
 */
export function Hero() {
  return (
    <section className="border-b border-border bg-gradient-to-b from-soft-green to-cream">
      <Container className="grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
        <div>
          <Badge variant="honey" className="mb-6">
            A world of happy tails
          </Badge>
          <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-charcoal sm:text-5xl lg:text-6xl">
            Good things for your <span className="text-primary">best friend</span>.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            Discover thoughtfully researched dog products, helpful training resources and everyday
            essentials to make life with your best friend even better.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink href="/dogs" size="lg">
              Explore Dog Essentials
            </ButtonLink>
            <ButtonLink href="/how-we-research" variant="outline" size="lg">
              How We Research
            </ButtonLink>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Independent research · Human editorial review · Affiliate disclosure always visible
          </p>
        </div>

        {/* Visual: owner-supplied hero artwork (milo-graphics banner crop) */}
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-card)] lg:aspect-[2/1]">
          <Image
            src={brandAssets.heroDog}
            alt="Milo, the Milo's Pet World golden retriever mascot"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover object-center"
          />
        </div>
      </Container>
    </section>
  );
}
