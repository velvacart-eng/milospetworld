import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CategoryCard } from "@/components/products/category-card";
import { dogCategories, siteConfig } from "@/config/site";
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Map,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

/* ── Editorial principles strip ─────────────────────────────────── */

const principles = [
  {
    icon: ClipboardCheck,
    title: "Researched, not guessed",
    text: "Every recommendation is backed by documented evidence and real-world evaluation.",
  },
  {
    icon: GraduationCap,
    title: "Humane training first",
    text: "Reward-based, force-free methods are the standard for every training pick.",
  },
  {
    icon: ShieldCheck,
    title: "Safety flagged early",
    text: "Recalls, hazards and breed risks are disclosed before you ever reach a buy link.",
  },
  {
    icon: Sparkles,
    title: "Human-approved always",
    text: "AI assists our research — a human editor approves everything we publish.",
  },
] as const;

export function PrinciplesStrip() {
  return (
    <section className="border-b border-border bg-white">
      <Container className="grid gap-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
        {principles.map((p) => (
          <div key={p.title} className="flex gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-soft-green text-primary">
              <p.icon className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className="text-sm font-bold text-charcoal">{p.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
            </div>
          </div>
        ))}
      </Container>
    </section>
  );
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
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {dogCategories.map((cat) => (
            <CategoryCard key={cat.slug} {...cat} />
          ))}
        </div>
      </Container>
    </Section>
  );
}

/* ── Discover by need ───────────────────────────────────────────── */

type NeedCard = {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
};

/**
 * Problem-oriented entry points. Every card links to a real implemented
 * category page — no dead ends, no fabricated collections.
 */
const needCards: NeedCard[] = [
  {
    title: "Raising a puppy",
    description: "Foundations for training, chewing and settling in — start here.",
    href: "/dogs/training",
    icon: GraduationCap,
  },
  {
    title: "Heavy-duty play",
    description: "Toys and enrichment built for determined chewers.",
    href: "/dogs/toys-enrichment",
    icon: Sparkles,
  },
  {
    title: "Coat & skin care",
    description: "Grooming routines and products for a healthy coat.",
    href: "/dogs/grooming",
    icon: ShieldCheck,
  },
  {
    title: "Better mealtimes",
    description: "Bowls, slow feeders and hydration for happier eating.",
    href: "/dogs/feeding",
    icon: BookOpen,
  },
  {
    title: "Adventures outside",
    description: "Harnesses, leashes and travel gear for every outing.",
    href: "/dogs/walking-travel",
    icon: Map,
  },
  {
    title: "Stay connected",
    description: "Trackers and smart tech for peace of mind.",
    href: "/dogs/smart-tech",
    icon: ClipboardCheck,
  },
  {
    title: "Senior comfort",
    description: "Supportive beds and cozy rest for older dogs.",
    href: "/dogs/beds-comfort",
    icon: ShieldCheck,
  },
  {
    title: "All dog categories",
    description: "Browse the full researched catalogue by category.",
    href: "/dogs",
    icon: ArrowRight,
  },
];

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
            The best dog products solve real problems. Pick where you are — we&apos;ll point you to
            the right researched category.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {needCards.map((need) => (
            <Link
              key={need.title}
              href={need.href}
              className="group rounded-[var(--radius-card)] border border-border bg-cream p-5 transition-shadow hover:shadow-[var(--shadow-popover)]"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-soft-green text-primary">
                <need.icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-3 font-bold text-charcoal group-hover:text-primary">
                {need.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {need.description}
              </p>
            </Link>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/* ── Dog training resources ─────────────────────────────────────── */

const trainingLinks = [
  {
    title: "Training products",
    description: "Clickers, treat pouches and reward gear — researched for real-world use.",
    href: "/dogs/training",
  },
  {
    title: "How we research",
    description: "Our evidence methodology, from candidate selection to publication.",
    href: "/how-we-research",
  },
  {
    title: "Buying guides",
    description: "Step-by-step guides to choosing the right gear for your dog.",
    href: "/guides",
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
              Good training is built on humane, reward-based methods and the right tools. Our
              training coverage focuses on what actually works — for you and your dog.
            </p>
            <ButtonLink href="/dogs/training" className="mt-6" variant="outline">
              Explore training gear <ArrowRight className="size-4" />
            </ButtonLink>
          </div>
          <div className="grid gap-4 sm:grid-cols-1">
            {trainingLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group flex items-center justify-between gap-4 rounded-[var(--radius-card)] border border-border bg-white p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-popover)]"
              >
                <div>
                  <h3 className="font-bold text-charcoal group-hover:text-primary">{link.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{link.description}</p>
                </div>
                <ArrowRight className="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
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
  return (
    <Section className="bg-charcoal text-white">
      <Container className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
        <div className="max-w-2xl">
          <Badge variant="honey" className="mb-4">
            About {siteConfig.name}
          </Badge>
          <Heading level={2} className="text-white">
            An independent research publication that happens to recommend products
          </Heading>
          <p className="mt-4 leading-relaxed text-white/75">
            We&apos;re dog people who got tired of guessing. {siteConfig.name} researches, compares
            and explains dog products — funded by disclosed affiliate partnerships, governed by a
            strict editorial policy, and always honest about how we earn.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/about" variant="honey">
              Our story
            </ButtonLink>
            <ButtonLink
              href="/meet-milo"
              variant="outline"
              className="border-white/25 bg-transparent text-white hover:bg-white/10"
            >
              Meet Milo
            </ButtonLink>
          </div>
        </div>
      </Container>
    </Section>
  );
}
