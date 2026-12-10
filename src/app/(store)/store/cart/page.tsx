import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { CartView } from "@/components/store/cart-view";

export const metadata: Metadata = { title: "Your Cart", robots: { index: false } };

export default function CartPage() {
  return (
    <Section>
      <Container>
        <Heading level={1} variant="title" className="mb-6">
          Your cart
        </Heading>
        <CartView />
      </Container>
    </Section>
  );
}
