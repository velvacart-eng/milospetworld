import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { TrackOrderForm } from "@/components/store/track-order-form";

export const metadata: Metadata = {
  alternates: { canonical: 'https://shop.milospetworld.com/track' },
  title: "Track Your Order",
  description: "Check the status and tracking details of your Milo's Pet World order.",
};

export default function TrackPage() {
  return (
    <Section>
      <Container>
        <Heading level={1} variant="title" className="mb-2 text-center">
          Track your order
        </Heading>
        <p className="mb-8 text-center text-muted-foreground">
          Real-time status and carrier tracking for every Milo&apos;s order.
        </p>
        <TrackOrderForm />
      </Container>
    </Section>
  );
}
