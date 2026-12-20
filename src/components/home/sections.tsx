import Link from "next/link";
import Image from "next/image";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PawIcon } from "@/components/ui/paw-icon";
import { CategoryTile } from "@/components/products/category-card";
import { dogCategories, shopByNeeds, siteConfig } from "@/config/site";
import { categoryTilesV3 } from "@/config/assets";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  BedDouble,
  BookOpen,
  Footprints,
  PawPrint,
  Scissors,
  Search,
  Utensils,
  ClipboardCheck,
  GraduationCap,
  HeartHandshake,
  Map,
  Puzzle,
  Scale,
  ShieldCheck,
  Sparkles,
  Bone,
  Home,
  Gift,
  type LucideIcon,
} from "lucide-react";

/* ── Editorial principles strip ─────────────────────────────────── */

const principles = [
  {
    icon: ClipboardCheck,
    title: "Thoughtful Research",
    text: "Every recommendation is built on documented evidence — not hunches or commission rates.",
    href: "/how-we-research",
    linkLabel: "Our methodology",
  },
  {
    icon: HeartHandshake,
    title: "Pet-First Approach",
    text: "Your dog's wellbeing drives every assessment. Products serve the pet, not the other way around.",
    href: "/about",
    linkLabel: "Why we exist",
  },
  {
    icon: Scale,
    title: "Transparent Comparisons",
    text: "Side-by-side verdicts show trade-offs honestly — including where cheaper wins.",
    href: "/compare",
    linkLabel: "How we compare",
  },
  {
    icon: ShieldCheck,
    title: "Honest Recommendations",
    text: "If a product doesn't earn a spot, we say so — and we disclose exactly how we earn.",
    href: "/affiliate-disclosure",
    linkLabel: "How we earn",
  },
] as const;

export function PrinciplesStrip() {
  return (
    <section className="border-b border-border bg-white">
      <Container className="grid gap-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
        {principles.map((p) => (
          <Link
            key={p.title}
            href={p.href}
            className="group flex gap-3 rounded-[var(--radius-card)] p-2 transition-colors hover:bg-soft-green"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-soft-green text-primary">
              <p.icon className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className="text-sm font-bold text-charcoal group-hover:text-primary">
                {p.title}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
              <span className="mt-1.5 inline-block text-xs font-semibold text-primary">
                {p.linkLabel} →
              </span>
            </div>
          </Link>
        ))}
      </Container>
    </section>
  );
}

/** Original icon fallback per category until authorized photography ships. */
function CategoryIcon({ slug }: { slug: string }) {
  const icons: Record<string, LucideIcon> = {
    training: GraduationCap,
    "toys-enrichment": Puzzle,
    grooming: Sparkles,
    feeding: BookOpen,
    "walking-travel": Map,
    "smart-tech": ClipboardCheck,
    "beds-comfort": Home,
  };
  const Icon = icons[slug] ?? ArrowRight;
  return <Icon className="size-9 text-primary/50" aria-hidden />;
}

/* ── Explore by category ────────────────────────────────────────── */

export function ExploreByCategory() {
  return (
    <Section>
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <Badge variant="soft" className="mb-3">
              Explore by category
            </Badge>
            <Heading level={2}>Everything your dog needs, organized by need</Heading>
            <p className="mt-3 text-muted-foreground">
              Seven researched categories — each maintained to the same standard of evidence and
              editorial review.
            </p>
          </div>
          <ButtonLink href="/dogs" variant="ghost">
            View all categories <ArrowRight className="size-4" />
          </ButtonLink>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-4">
          {dogCategories.map((cat) => (
            <CategoryTile key={cat.slug} {...cat} icon={<CategoryIcon slug={cat.slug} />} />
          ))}
        </div>
      </Container>
    </Section>
  );
}

/* ── Discover by need ───────────────────────────────────────────── */

/**
 * Icons for each need, keyed by slug — purely decorative mapping.
 */
const needIcons: Record<string, LucideIcon> = {
  "keep-my-dog-entertained": Puzzle,
  "train-my-new-puppy": GraduationCap,
  "manage-shedding": Sparkles,
  "keep-paws-clean": ShieldCheck,
  "improve-feeding-routines": BookOpen,
  "monitor-my-dog": ClipboardCheck,
  "travel-with-my-dog": Map,
  "comfortable-space": Home,
  "improve-leash-manners": Bone,
  "affordable-essentials": Scale,
  "prepare-for-a-new-puppy": HeartHandshake,
  "gifts-for-dog-lovers": Gift,
};

export function DiscoverByNeed() {
  return (
    <Section className="bg-white">
      <Container>
        <div className="max-w-2xl">
          <Badge variant="honey" className="mb-3">
            Discover by need
          </Badge>
          <Heading level={2}>Start with the problem, not the product</Heading>
          <p className="mt-3 text-muted-foreground">
            The best dog products solve real problems. Pick what you&apos;re working on — we&apos;ll
            point you to the right researched category.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {shopByNeeds.map((need) => {
            const Icon = needIcons[need.slug] ?? ArrowRight;
            return (
              <Link
                key={need.slug}
                href={need.href}
                className="group rounded-[var(--radius-card)] border border-border bg-cream p-5 transition-shadow hover:shadow-[var(--shadow-popover)]"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-soft-green text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-3 font-bold text-charcoal group-hover:text-primary">
                  {need.name}
                </h3>
              </Link>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}

/* ── Dog training resources ─────────────────────────────────────── */

const trainingTopics = [
  {
    title: "Puppy training",
    description: "First weeks and months — socialization, potty basics and early manners.",
  },
  {
    title: "Basic obedience",
    description: "Sit, stay, down and leave-it — the foundation everything else builds on.",
  },
  {
    title: "Reward-based training",
    description: "Why positive reinforcement outperforms corrections — and how to use it well.",
  },
  {
    title: "Recall",
    description: "Coming-when-called that actually works around distractions.",
  },
  {
    title: "Leash manners",
    description: "Loose-leash walking without the pulling battles.",
  },
  {
    title: "Enrichment activities",
    description: "Mental exercise that tires a dog out better than another walk.",
  },
] as const;

export function TrainingResources() {
  return (
    <Section>
      <Container>
        <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <Badge variant="soft" className="mb-3">
              Learn
            </Badge>
            <Heading level={2}>Better training starts with better resources</Heading>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Good training is built on humane, reward-based methods and the right tools. We cover
              the fundamentals dog owners actually need — and only recommend gear that survives
              real-world use. Future training programs will pass our editorial and humane-training
              assessment before we ever mention them.
            </p>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Every recommendation links back to the underlying research — specifications,
              independent studies and honest limitations — so you can see exactly why something made
              our list, and when it probably shouldn&apos;t have.
            </p>
            <ButtonLink href="/dogs/training" className="mt-6" variant="outline">
              Explore training gear <ArrowRight className="size-4" />
            </ButtonLink>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {trainingTopics.map((topic) => (
              <Link
                key={topic.title}
                href="/dogs/training"
                className="group rounded-[var(--radius-card)] border border-border bg-white p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-popover)]"
              >
                <h3 className="font-bold text-charcoal group-hover:text-primary">{topic.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {topic.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/* ── About strip ────────────────────────────────────────────────── */

export function AboutStrip() {
  const trustPoints = [
    {
      title: "What we do",
      text: "Independent product discovery for dogs — assessments, comparisons and guides you can actually use.",
    },
    {
      title: "How we research",
      text: "Evidence first: specs, studies, owner feedback and safety data — clearly labeled by claim type. Genuine hands-on testing is always identified as such.",
    },
    {
      title: "How we earn",
      text: "Disclosed affiliate partnerships fund the research. Commissions never touch scores or rankings.",
    },
    {
      title: "Why it matters",
      text: "Pet wellbeing comes before commissions — always. If a product doesn't earn its spot, it doesn't get one.",
    },
  ] as const;

  const trustLinks = [
    { label: "About us", href: "/about" },
    { label: "Editorial policy", href: "/editorial-policy" },
    { label: "How we research", href: "/how-we-research" },
    { label: "Affiliate disclosure", href: "/affiliate-disclosure" },
  ] as const;

  return (
    <Section className="relative overflow-hidden bg-[linear-gradient(120deg,#0e3d25_0%,#124d2c_45%,#1b4634_100%)] text-white">
      {/* subtle paw-pattern accent */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-honey/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-20 left-1/4 size-56 rounded-full bg-white/5 blur-3xl"
      />
      <Container className="relative">
        <div className="max-w-2xl">
          <Badge variant="honey" className="mb-4">
            Why {siteConfig.name}
          </Badge>
          <Heading level={2} className="text-[#e7a936]">
            Pet wellbeing comes before commissions
          </Heading>
          <p className="mt-4 leading-relaxed text-white/80">
            {siteConfig.name} is an independent research publication for dog owners. We evaluate
            products against evidence — not affiliate payouts — and every assessment states plainly
            what we tested ourselves versus what we sourced.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {trustPoints.map((point) => (
            <div
              key={point.title}
              className="rounded-[var(--radius-card)] border border-white/15 bg-white/10 p-5 backdrop-blur-sm transition-colors hover:bg-white/15"
            >
              <h3 className="font-bold text-[#e7a936]">{point.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/75">{point.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
          {trustLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-semibold text-honey hover:text-white hover:underline"
            >
              {link.label} →
            </Link>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/* ── V3 trust strip ─────────────────────────────────────────────── */

const trustBarItems = [
  { icon: Search, title: "Research-Led Picks", text: "Thoughtfully researched products" },
  { icon: ShieldCheck, title: "Recall Research", text: "Safety information considered" },
  { icon: BookOpen, title: "Helpful Dog Guides", text: "Practical, easy-to-follow advice" },
  { icon: HeartHandshake, title: "Transparent Approach", text: "Affiliate relationships disclosed" },
] as const;

export function TrustBar() {
  return (
    <section className="bg-[#fbf7f1]">
      <div className="mx-auto grid min-h-[71px] w-full max-w-[var(--container-content)] grid-cols-2 items-center px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
        {trustBarItems.map((t, i) => (
          <div
            key={t.title}
            className={cn(
              "flex items-center gap-3.5 px-5",
              i < trustBarItems.length - 1 && "border-r border-[#e6d7c2] max-lg:border-r-0",
              i % 2 === 0 && "max-lg:border-r max-lg:border-[#e6d7c2]",
            )}
          >
            <t.icon className="size-8 shrink-0 text-[#245c46]" strokeWidth={1.75} aria-hidden />
            <span>
              <strong className="block text-[15px] font-extrabold text-[#171b17]">{t.title}</strong>
              <small className="mt-1 block text-[13px] text-[#6b655c]">{t.text}</small>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Shop-by-need tile slug → lucide icon (green on the cream label bar). */
const tileIcons: Record<string, LucideIcon> = {
  "beds-comfort": BedDouble,
  "toys-enrichment": Puzzle,
  "walking-travel": Footprints,
  grooming: Scissors,
  feeding: Utensils,
  training: GraduationCap,
};

/* ── V3 shop by need — photo tiles ───────────────────────────────── */

export function ShopByNeedTiles() {
  return (
    <Section className="bg-[#fbf7f1]">
      <Container>
        <Heading level={2} className="text-center text-[30px] font-black tracking-[-0.6px] text-[#101614]">
          <PawIcon className="mr-2 inline-block h-[26px] w-[28px] align-[-4px] text-[#e7a936]" /> Shop by
          Need <PawIcon className="ml-2 inline-block h-[26px] w-[28px] align-[-4px] text-[#e7a936]" />
        </Heading>
        <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {categoryTilesV3.map((tile) => {
            const TileIcon = tileIcons[tile.slug] ?? PawPrint;
            return (
            <Link
              key={tile.slug}
              href={tile.href}
              className="group overflow-hidden rounded-2xl border border-[#e4d5c2] bg-[#fbf5eb] shadow-[0_2px_3px_rgba(67,43,20,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative h-[110px] w-full">
                <Image
                  src={tile.image}
                  alt={tile.name}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                  className="object-cover"
                />
              </div>
              <div className="flex h-[43px] items-center justify-between px-3 text-sm font-extrabold text-[#101614]">
                <span className="flex items-center gap-1.5">
                  <TileIcon className="size-4 shrink-0 text-[#124d2c]" aria-hidden />
                  {tile.name}
                </span>
                <ArrowRight className="size-4 text-[#124d2c] transition-transform group-hover:translate-x-0.5" aria-hidden />
              </div>
            </Link>
            );
          })}
        </div>
        <p className="mt-2 text-right text-[13px]">
          <Link href="/dogs" className="font-semibold text-[#124d2c] hover:underline">
            Explore all seven categories, including smart tech →
          </Link>
        </p>
      </Container>
    </Section>
  );
}
