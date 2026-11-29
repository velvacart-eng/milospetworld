import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { DogFeedingCalculator } from "@/components/tools/dog-feeding-calculator";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Dog Feeding Calculator — Daily Calories & Portions",
  description:
    "Estimate your dog's daily calorie needs and food portion by weight, life stage and activity level — with body-condition guidance.",
  path: "/tools/dog-feeding-calculator",
});

export default function DogFeedingCalculatorPage() {
  return (
    <Section className="pt-10">
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Tools", href: "/tools" },
            { label: "Feeding Calculator" },
          ]}
          className="mb-8"
        />
        <header className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Free tool</p>
          <Heading level={1} className="mt-3">Dog feeding calculator</Heading>
          <p className="mt-4 text-lg text-muted-foreground">
            Estimate daily calories and portion size from your dog&apos;s weight, life stage,
            activity and neuter status — based on standard veterinary energy formulas.
          </p>
        </header>
        <div className="mt-8 max-w-3xl">
          <DogFeedingCalculator />
        </div>
        <div className="mt-8 max-w-3xl rounded-[var(--radius-card)] border border-border bg-cream/50 p-5 text-sm leading-relaxed text-muted-foreground">
          <strong className="text-charcoal">How to use this:</strong> the result is a starting
          point. Always check the kcal/kg figure on your specific food bag, split the total
          across meals, and adjust based on your dog&apos;s body condition — you should feel
          ribs easily with a visible waist. Our{" "}
          <a href="/tools/dog-body-condition" className="font-semibold text-primary hover:underline">
            body condition checker
          </a>{" "}
          helps you judge at home.
        </div>
      </Container>
    </Section>
  );
}
