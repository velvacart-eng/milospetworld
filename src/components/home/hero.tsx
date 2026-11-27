import Image from "next/image";
import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { brandAssets } from "@/config/assets";
import { licensedPhotosEnabled } from "@/lib/media";
import { siteConfig } from "@/config/site";

/**
 * Homepage hero — two-column desktop, stacked mobile.
 * Uses authorized hero photography when available; otherwise renders the
 * original brand fallback composition (SVG brand marks + paw pattern).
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

        {/* Visual: authorized photo when available, original fallback otherwise */}
        {brandAssets.heroImage && licensedPhotosEnabled() ? (
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-card)]">
            <Image
              src={brandAssets.heroImage}
              alt="A happy dog enjoying the outdoors"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        ) : (
          <HeroFallback />
        )}
      </Container>
    </section>
  );
}

/**
 * Original fallback composition — brand palette shapes + paw pattern.
 * Replaced automatically when `brandAssets.heroImage` is authorized.
 */
function HeroFallback() {
  return (
    <div
      className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-card)] border border-border bg-white shadow-[var(--shadow-card)]"
      role="img"
      aria-label="Milo's Pet World — better choices for your dog"
    >
      <svg
        viewBox="0 0 480 360"
        className="absolute inset-0 size-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
      >
        <rect width="480" height="360" fill="#F4F7F4" />
        {/* soft honey sun */}
        <circle cx="380" cy="80" r="90" fill="#FDF0D8" />
        <circle
          cx="380"
          cy="80"
          r="90"
          fill="none"
          stroke="#E7A936"
          strokeOpacity="0.35"
          strokeWidth="2"
        />
        {/* green hill */}
        <path d="M0 300 Q120 240 240 290 T480 270 V360 H0 Z" fill="#245C46" fillOpacity="0.12" />
        <path d="M0 330 Q140 290 280 320 T480 310 V360 H0 Z" fill="#245C46" fillOpacity="0.2" />
        {/* scattered paws */}
        {[
          [70, 90, 0.9],
          [120, 60, 0.6],
          [330, 200, 0.7],
          [420, 260, 0.55],
          [90, 240, 0.65],
        ].map(([x, y, s], i) => (
          <g
            key={i}
            transform={`translate(${x} ${y}) scale(${s})`}
            fill="#245C46"
            fillOpacity="0.14"
          >
            <ellipse cx="0" cy="6" rx="10" ry="8" />
            <ellipse cx="-9" cy="-2" rx="4" ry="5" />
            <ellipse cx="-3" cy="-6" rx="4" ry="5" />
            <ellipse cx="4" cy="-6" rx="4" ry="5" />
            <ellipse cx="9" cy="-2" rx="4" ry="5" />
          </g>
        ))}
      </svg>

      {/* Brand card overlay */}
      <div className="absolute inset-x-6 bottom-6 rounded-[var(--radius-card)] border border-border bg-white/95 p-5 shadow-[var(--shadow-popover)] backdrop-blur">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={brandAssets.logoHorizontal} alt="" className="h-9 w-auto" />
        </div>
        <p className="mt-3 text-sm font-semibold text-charcoal">{siteConfig.tagline}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Dog-first research, published only after human review.
        </p>
      </div>
    </div>
  );
}
