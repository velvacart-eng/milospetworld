import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CategoryCard } from "@/components/products/category-card";
import { AffiliateDisclosure } from "@/components/layout/affiliate-disclosure";
import { dogCategories, siteConfig } from "@/config/site";
import { GraduationCap, Search, Scale, BookOpen, ShieldCheck, HeartHandshake } from "lucide-react";

const principles = [
  {
    icon: Search,
    title: "We research before we recommend",
    text: "Every product assessment is built from hands-on evaluation, verified owner feedback and published evidence — not commission rates.",
  },
  {
    icon: GraduationCap,
    title: "Human editorial judgment",
    text: "AI assists our research and drafting. A human editor reviews, verifies and approves every published assessment and guide.",
  },
  {
    icon: Scale,
    title: "Honest comparisons",
    text: "Side-by-side comparisons show trade-offs plainly — including where a cheaper product is genuinely the better choice.",
  },
] as const;

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="border-b border-border bg-gradient-to-b from-soft-green to-cream">
        <Container className="py-16 sm:py-24 lg:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="honey" className="mb-6">
              Dog-first · United States · Independent
            </Badge>
            <Heading level={1}>
              Better choices for your dog,
              <span className="text-primary"> backed by evidence</span>
            </Heading>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              {siteConfig.name} is an independent product discovery platform. We research, compare
              and explain dog products — from training gear to beds — so you can buy with
              confidence, not guesswork.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <ButtonLink href="/dogs" size="lg">
                Explore dog categories
              </ButtonLink>
              <ButtonLink href="/how-we-research" variant="outline" size="lg">
                How we research
              </ButtonLink>
            </div>
          </div>
        </Container>
      </section>

      {/* Approach */}
      <Section>
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <Heading level={2}>How {siteConfig.name} works</Heading>
            <p className="mt-4 text-muted-foreground">
              Most pet affiliate sites are catalogs with opinions. We&apos;re a research publication
              that happens to link to products. Here&apos;s the difference.
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {principles.map((p) => (
              <div
                key={p.title}
                className="rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)]"
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-soft-green text-primary">
                  <p.icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 text-lg font-bold text-charcoal">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Dog categories */}
      <Section className="bg-white">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge variant="soft" className="mb-3">
                Currently focused on dogs
              </Badge>
              <Heading level={2}>Shop by dog need</Heading>
              <p className="mt-3 max-w-xl text-muted-foreground">
                Every category is researched with the same rigor — suitability, durability, safety
                and value — before a single product is recommended.
              </p>
            </div>
            <ButtonLink href="/dogs" variant="ghost">
              View all categories
            </ButtonLink>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {dogCategories.map((cat) => (
              <CategoryCard key={cat.slug} {...cat} />
            ))}
          </div>
        </Container>
      </Section>

      {/* Transparency */}
      <Section>
        <Container>
          <div className="grid items-start gap-10 lg:grid-cols-2">
            <div>
              <Heading level={2}>Radical transparency, by design</Heading>
              <p className="mt-4 leading-relaxed text-muted-foreground">
                We&apos;re building {siteConfig.name} as a business, which means affiliate
                commissions fund the research. We think you deserve to know exactly how that works —
                before you read a single recommendation.
              </p>
              <ul className="mt-6 space-y-4">
                {[
                  {
                    icon: ShieldCheck,
                    title: "Editorial independence",
                    text: "Commissions never determine rankings. Products that don't earn are still covered when they're the right pick.",
                  },
                  {
                    icon: HeartHandshake,
                    title: "Safety first",
                    text: "We flag recalls, safety concerns and breed-specific risks in every assessment.",
                  },
                  {
                    icon: BookOpen,
                    title: "Cited sources",
                    text: "Guides and assessments link to the studies, standards and expert sources behind our claims.",
                  },
                ].map((item) => (
                  <li key={item.title} className="flex gap-3">
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-honey-light text-honey">
                      <item.icon className="size-4.5" aria-hidden />
                    </span>
                    <div>
                      <h3 className="font-bold text-charcoal">{item.title}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-6">
              <AffiliateDisclosure />
              <div className="rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)]">
                <h3 className="text-lg font-bold text-charcoal">Read our promises</h3>
                <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                  <li>
                    <a
                      href="/editorial-policy"
                      className="font-semibold text-primary hover:underline"
                    >
                      Editorial policy
                    </a>{" "}
                    — how content is created and approved
                  </li>
                  <li>
                    <a
                      href="/how-we-research"
                      className="font-semibold text-primary hover:underline"
                    >
                      How we research
                    </a>{" "}
                    — our methodology, in detail
                  </li>
                  <li>
                    <a
                      href="/affiliate-disclosure"
                      className="font-semibold text-primary hover:underline"
                    >
                      Affiliate disclosure
                    </a>{" "}
                    — exactly how we earn
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
