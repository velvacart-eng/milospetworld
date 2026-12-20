import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";

/**
 * Homepage FAQ — real questions buyers ask, marked up as FAQPage so answer
 * engines (Google + LLM citation surfaces) can quote question→answer pairs.
 * Keep every answer factual — this is the site's public self-description.
 */
export const HOME_FAQ = [
  {
    q: "How does Milo's Pet World choose which products to recommend?",
    a: "Every pick is researched before it's published — ingredient and materials checks, safety recall history, brand reputation, and real-world durability notes. Products we wouldn't give to Milo don't get listed, whatever the commission.",
  },
  {
    q: "Does Milo's Pet World earn commissions on products?",
    a: "Yes — some links are affiliate links, and purchases through them may earn us a commission at no extra cost to you. Rankings are decided by research before affiliate terms are ever considered, and our full policy is on the affiliate disclosure page.",
  },
  {
    q: "What does 'evidence-based' mean for a pet product site?",
    a: "Recommendations cite their basis — materials data, veterinary guidance, safety databases and hands-on testing where possible. If a claim can't be backed, it doesn't make the page.",
  },
  {
    q: "Is the Dog Product Finder tool free to use?",
    a: "Completely free, no account needed. Answer a few questions about your dog and it matches products with an explanation of why each one fits.",
  },
  {
    q: "Can I suggest a product or ask a question about a review?",
    a: "Yes — email hello@milospetworld.com. Suggestions go into the research queue and we answer questions about anything we've published.",
  },
] as const;

export function HomeFaq() {
  return (
    <Section className="pt-0">
      <Container className="max-w-3xl">
        <Heading level={2} className="text-charcoal">
          Common questions
        </Heading>
        <div className="mt-4 space-y-3">
          {HOME_FAQ.map((f) => (
            <details
              key={f.q}
              className="group rounded-[var(--radius-card)] border border-border bg-cream px-5 py-3.5"
            >
              <summary className="cursor-pointer list-none font-semibold text-charcoal marker:hidden [&::-webkit-details-marker]:hidden">
                {f.q}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </Container>
    </Section>
  );
}
