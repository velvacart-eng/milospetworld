import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Heading } from "@/components/ui/heading";
import { Mail, MessageCircle, PackageSearch, MapPin } from "lucide-react";
import Link from "next/link";
import { BUSINESS } from "@/config/business";

export const metadata: Metadata = {
  alternates: { canonical: 'https://shop.milospetworld.com/contact' },
  title: "Contact Us",
  description: "Get in touch with the Milo's Pet World store team.",
};

export default function ContactPage() {
  return (
    <Section>
      <Container className="max-w-2xl">
        <Heading level={1} variant="title" className="mb-2 text-center">
          Contact us
        </Heading>
        <p className="mb-10 text-center text-muted-foreground">
          Questions about an order, a product, or a return? We reply within one
          business day.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <a
            href="mailto:store@milospetworld.com"
            className="rounded-[var(--radius-card)] border border-border bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-popover)]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Mail className="h-5 w-5" />
            </span>
            <h2 className="mt-3 font-bold text-charcoal">Email us</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              store@milospetworld.com
            </p>
          </a>
          <Link
            href="/store/track"
            className="rounded-[var(--radius-card)] border border-border bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-popover)]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-primary">
              <PackageSearch className="h-5 w-5" />
            </span>
            <h2 className="mt-3 font-bold text-charcoal">Track an order</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Check status and carrier tracking instantly.
            </p>
          </Link>
        </div>
        {(BUSINESS.phone || BUSINESS.addressLines.length > 0) && (
          <div className="mt-6 rounded-[var(--radius-card)] border border-border bg-white p-6">
            <h2 className="flex items-center gap-2.5 font-bold text-charcoal">
              <MapPin className="h-5 w-5 text-primary" />
              Business details
            </h2>
            <address className="mt-3 space-y-1 text-sm not-italic text-muted-foreground">
              <p className="font-semibold text-charcoal">{BUSINESS.name}</p>
              {BUSINESS.addressLines.map((l) => (
                <p key={l}>{l}</p>
              ))}
              {BUSINESS.addressCountry && <p>{BUSINESS.addressCountry}</p>}
              {BUSINESS.phone && (
                <p>
                  Phone:{" "}
                  <a href={`tel:${BUSINESS.phone.replace(/\s/g, "")}`} className="text-primary hover:underline">
                    {BUSINESS.phone}
                  </a>
                </p>
              )}
            </address>
          </div>
        )}
        <div className="mt-6 rounded-[var(--radius-card)] border border-border bg-white p-6">
          <h2 className="flex items-center gap-2.5 font-bold text-charcoal">
            <MessageCircle className="h-5 w-5 text-primary" />
            Before you write
          </h2>
          <ul className="mt-3 list-inside list-disc space-y-2 text-sm text-muted-foreground">
            <li>
              <strong className="text-charcoal">Order status?</strong> Use{" "}
              <Link href="/store/track" className="text-primary hover:underline">
                Track your order
              </Link>{" "}
              — faster than email.
            </li>
            <li>
              <strong className="text-charcoal">Returns?</strong> See our{" "}
              <Link href="/store/shipping-returns" className="text-primary hover:underline">
                shipping &amp; returns policy
              </Link>{" "}
              first, then contact us to start one.
            </li>
            <li>
              <strong className="text-charcoal">Product questions?</strong> Every
              product page has specs, sizing info and FAQs — and our editorial
              team reviews every item we sell.
            </li>
          </ul>
        </div>
      </Container>
    </Section>
  );
}
