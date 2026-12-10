import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { CheckoutForm } from "@/components/store/checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <Section>
      <Container>
        <Heading level={1} variant="title" className="mb-6">
          Checkout
        </Heading>
        <CheckoutForm />
      </Container>
    </Section>
  );
}
