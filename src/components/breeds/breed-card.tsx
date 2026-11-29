import Link from "next/link";
import Image from "next/image";
import { breedIllustration } from "@/config/illustration-index";
import type { BreedProfile } from "@/config/breeds";

/** Deterministic hue per breed for the editorial card art. */
function hueFor(slug: string) {
  let h = 0;
  for (const c of slug) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

/**
 * Original editorial breed card — branded SVG illustration, NOT a photograph.
 * Clearly decorative; real breed photography requires licensed imagery.
 */
export function BreedArt({ slug, name, sizes = "(max-width: 640px) 100vw, 40vw", className = "" }: { slug: string; name: string; sizes?: string; className?: string }) {
  const src = breedIllustration(slug);
  if (src) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <Image
          src={src}
          alt={`${name} illustration`}
          fill
          sizes={sizes}
          className="object-cover"
        />
      </div>
    );
  }
  const h = hueFor(slug);
  const initial = name.replace(/^The /, "").charAt(0).toUpperCase();
  return (
    <svg
      viewBox="0 0 400 240"
      className={className}
      role="img"
      aria-label={`${name} — editorial illustration`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`bg-${slug}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={`hsl(${h} 32% 30%)`} />
          <stop offset="100%" stopColor={`hsl(${h} 38% 18%)`} />
        </linearGradient>
      </defs>
      <rect width="400" height="240" fill={`url(#bg-${slug})`} />
      {/* decorative paw pattern */}
      {[
        [60, 60, 1], [340, 50, 0.7], [330, 190, 0.55], [70, 185, 0.8],
      ].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x},${y}) scale(${s})`} opacity="0.14" fill="#FFF8EC">
          <ellipse cx="0" cy="6" rx="10" ry="8" />
          <circle cx="-9" cy="-4" r="4.5" />
          <circle cx="0" cy="-8" r="4.5" />
          <circle cx="9" cy="-4" r="4.5" />
        </g>
      ))}
      <circle cx="200" cy="105" r="58" fill="#E7A936" opacity="0.95" />
      <text
        x="200" y="128" textAnchor="middle"
        fontSize="72" fontWeight="800" fill="#245C46"
        fontFamily="Georgia, serif"
      >
        {initial}
      </text>
      <text
        x="200" y="205" textAnchor="middle"
        fontSize="15" fontWeight="700" letterSpacing="3"
        fill="#FFF8EC" opacity="0.85"
      >
        BREED PROFILE
      </text>
    </svg>
  );
}

const sizeLabel: Record<BreedProfile["size"], string> = {
  small: "Small", medium: "Medium", large: "Large", giant: "Giant",
};

export function breedMeta(b: BreedProfile): string[] {
  return [
    sizeLabel[b.size],
    `${b.weightRange}`,
    `Energy ${"●".repeat(b.energy)}${"○".repeat(5 - b.energy)}`,
    `Shedding ${"●".repeat(b.shedding)}${"○".repeat(5 - b.shedding)}`,
  ];
}

export function BreedCard({ breed }: { breed: BreedProfile }) {
  return (
    <Link
      href={`/dog-breeds/${breed.slug}`}
      className="group flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-white shadow-[var(--shadow-card)] transition-transform hover:-translate-y-0.5"
    >
      <BreedArt slug={breed.slug} name={breed.name} className="aspect-[5/3] w-full" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-charcoal group-hover:text-primary">
            {breed.name}
          </h3>
          <span className="rounded-full bg-soft-green px-2.5 py-0.5 text-xs font-semibold text-primary">
            {breed.group}
          </span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {breed.weightRange} · {breed.lifeExpectancy}
        </p>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {breed.overview}
        </p>
        <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-semibold">
          <span className="rounded-full bg-cream px-2 py-1 text-charcoal">
            {sizeLabel[breed.size]}
          </span>
          <span className="rounded-full bg-cream px-2 py-1 text-charcoal">
            {breed.grooming} grooming
          </span>
          <span className="rounded-full bg-cream px-2 py-1 text-charcoal">
            {breed.trainability} training
          </span>
        </div>
      </div>
    </Link>
  );
}
