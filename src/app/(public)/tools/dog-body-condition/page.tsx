import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { DogBodyCondition } from "@/components/tools/dog-body-condition";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Dog Body Condition Score Checker",
  description:
    "Check your dog's body condition score at home — answer 3 questions to estimate the 1–9 vet scale and get weight guidance.",
  path: "/tools/dog-body-condition",
});

export default function DogBodyConditionPage() {
  return (
    <Section className="pt-10">
      <Container>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Tools", href: "/tools" },
            { label: "Body Condition Checker" },
          ]}
          className="mb-8"
        />
        <header className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Free tool</p>
          <Heading level={1} className="mt-3">Dog body condition checker</Heading>
          <p className="mt-4 text-lg text-muted-foreground">
            Answer three quick questions to estimate your dog&apos;s Body Condition Score —
            the same 1–9 scale your vet uses — and get practical weight guidance.
          </p>
        </header>
        <div className="mt-8 max-w-3xl">
          <DogBodyCondition />
        </div>
      </Container>
    </Section>
  );
}
