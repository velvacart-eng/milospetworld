import Link from "next/link";
import { Container } from "@/components/ui/container";
import { PawIcon } from "@/components/ui/paw-icon";
import { NewsletterForm } from "./newsletter-form";
import { Truck, ShieldCheck, RotateCcw } from "lucide-react";

/** Branded store footer — replaces the affiliate site footer on shop.* hosts. */
export function StoreFooter({
  categories,
}: {
  categories: { slug: string; name: string }[];
}) {
  return (
    <footer className="mt-auto border-t border-border bg-charcoal text-white/80">
      {/* Newsletter band */}
      <div className="border-b border-white/10 bg-primary-dark">
        <Container className="flex flex-col items-center gap-4 py-10 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <h2 className="text-xl font-black text-white">
              Get 10% off your first order
            </h2>
            <p className="mt-1 text-sm text-white/70">
              Join the Milo&apos;s list — new drops, restocks and member-only deals.
            </p>
          </div>
          <div className="w-full max-w-sm">
            <NewsletterForm compact />
          </div>
        </Container>
      </div>

      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
              <PawIcon className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <p className="text-[15px] font-black text-white">Milo&apos;s Pet World</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-honey">
                Store
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-white/60">
            Research-backed dog products, curated by our editors and fulfilled
            fast. Every pick is tested before it makes the shelf.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Shop
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/store" className="hover:text-white">All products</Link></li>
            {categories.slice(0, 6).map((c) => (
              <li key={c.slug}>
                <Link href={`/store/category/${c.slug}`} className="capitalize hover:text-white">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Help
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/store/shipping-returns" className="hover:text-white">Shipping &amp; delivery</Link></li>
            <li><Link href="/store/shipping-returns" className="hover:text-white">Returns &amp; refunds</Link></li>
            <li><Link href="/store/track" className="hover:text-white">Track your order</Link></li>
            <li><Link href="/store/contact" className="hover:text-white">Contact us</Link></li>
            <li><Link href="/store/cart" className="hover:text-white">Your cart</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Why shop with us
          </h3>
          <ul className="mt-4 space-y-3 text-sm">
            {[
              { icon: Truck, text: "7–12 day worldwide shipping" },
              { icon: ShieldCheck, text: "Secure checkout & buyer protection" },
              { icon: RotateCcw, text: "30-day returns, no questions" },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0 text-honey" />
                <span className="text-white/70">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col items-center justify-between gap-3 py-6 text-xs text-white/50 sm:flex-row">
          <p>© {new Date().getFullYear()} Milo&apos;s Pet World. All rights reserved.</p>
          <p>
            Part of{" "}
            <a
              href="https://milospetworld.com"
              className="font-semibold text-white/70 underline-offset-2 hover:text-white hover:underline"
            >
              milospetworld.com
            </a>{" "}
            — independent dog product research &amp; reviews.
          </p>
        </Container>
      </div>
    </footer>
  );
}
