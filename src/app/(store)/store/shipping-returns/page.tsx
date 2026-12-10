import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Truck, RotateCcw, ShieldCheck, PackageCheck } from "lucide-react";

export const metadata: Metadata = {
  alternates: { canonical: 'https://shop.milospetworld.com/shipping-returns' },
  title: "Shipping & Returns",
  description:
    "Milo's Pet World store shipping times, rates, and 30-day return policy.",
};

const SECTIONS = [
  {
    icon: Truck,
    title: "Shipping",
    points: [
      "Orders are dispatched within 24–48 hours, Monday–Saturday.",
      "Standard delivery typically takes 7–12 business days worldwide.",
      "Free standard shipping on orders over $75 — otherwise a flat $5.99.",
      "You'll receive a tracking email as soon as your order ships.",
      "We ship to the US, Canada, UK, EU, Australia, Mexico, and Brazil.",
    ],
  },
  {
    icon: RotateCcw,
    title: "Returns & refunds",
    points: [
      "30-day returns on unused items in original packaging.",
      "Contact us before returning — we make it easy and fast.",
      "Defective or damaged items are replaced free of charge.",
      "Refunds are issued to your original payment method within 5–7 business days of receipt.",
    ],
  },
  {
    icon: PackageCheck,
    title: "Order tracking",
    points: [
      "Every order gets a tracking number once it ships.",
      "Use the Track Your Order page with your order number and email.",
      "Tracking updates can take 24–48 hours to appear after dispatch.",
    ],
  },
  {
    icon: ShieldCheck,
    title: "Buyer protection",
    points: [
      "Every product is vetted by our editorial team before listing.",
      "Secure checkout — your payment details are never stored by us.",
      "Questions about an order? Reach us any time via the contact page.",
    ],
  },
];

export default function ShippingReturnsPage() {
  return (
    <Section>
      <Container className="max-w-3xl">
        <Heading level={1} variant="title" className="mb-2 text-center">
          Shipping & returns
        </Heading>
        <p className="mb-10 text-center text-muted-foreground">
          Everything you need to know about delivery and getting your money
          back if something goes wrong.
        </p>
        <div className="space-y-4">
          {SECTIONS.map(({ icon: Icon, title, points }) => (
            <div
              key={title}
              className="rounded-[var(--radius-card)] border border-border bg-white p-6"
            >
              <h2 className="flex items-center gap-2.5 text-lg font-bold text-charcoal">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                {title}
              </h2>
              <ul className="mt-4 list-inside list-disc space-y-2 text-sm leading-relaxed text-muted-foreground">
                {points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-sm text-muted-foreground">
          Still have questions?{" "}
          <Link href="/store/contact" className="font-semibold text-primary hover:underline">
            Contact us
          </Link>{" "}
          or{" "}
          <Link href="/store/track" className="font-semibold text-primary hover:underline">
            track an existing order
          </Link>
          .
        </p>
      </Container>
    </Section>
  );
}
