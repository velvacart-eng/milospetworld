import Link from "next/link";

/**
 * Right-hand rail for content pages — shop CTAs and content discovery.
 * Rendered inside a grid next to the article body; sticky on desktop.
 */
export function ContentSidebar() {
  return (
    <aside className="lg:col-span-1">
      <div className="sticky top-24 space-y-8">
        <div className="rounded-[var(--radius-card)] border border-primary/25 bg-primary-soft/50 p-6">
          <h2 className="text-lg font-bold text-charcoal">Shop trusted picks</h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal/80">
            Every product we recommend is researched against what actually works for real dogs — no pay-to-play placements.
          </p>
          <div className="mt-4 space-y-2">
            <Link
              href="/shop-by-need"
              className="block rounded-lg bg-primary px-4 py-2.5 text-center text-sm font-bold text-white transition-opacity hover:opacity-90"
            >
              Shop by your dog&apos;s need
            </Link>
            <Link
              href="/products"
              className="block rounded-lg border border-primary/40 px-4 py-2.5 text-center text-sm font-bold text-primary transition-colors hover:bg-primary/10"
            >
              Browse all products
            </Link>
          </div>
        </div>

        <div className="rounded-[var(--radius-card)] border border-charcoal/10 bg-cream/60 p-6">
          <h2 className="text-lg font-bold text-charcoal">Explore more</h2>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li>
              <Link href="/guides" className="font-semibold text-charcoal/85 transition-colors hover:text-primary">
                Dog care guides
              </Link>
              <p className="text-xs text-charcoal/60">Feeding, grooming, health, training</p>
            </li>
            <li>
              <Link href="/journal" className="font-semibold text-charcoal/85 transition-colors hover:text-primary">
                The Happy Pet Journal
              </Link>
              <p className="text-xs text-charcoal/60">Stories and practical lessons</p>
            </li>
            <li>
              <Link href="/compare" className="font-semibold text-charcoal/85 transition-colors hover:text-primary">
                Head-to-head comparisons
              </Link>
              <p className="text-xs text-charcoal/60">Products tested against each other</p>
            </li>
            <li>
              <Link href="/tools" className="font-semibold text-charcoal/85 transition-colors hover:text-primary">
                Free tools
              </Link>
              <p className="text-xs text-charcoal/60">Calculators and checklists</p>
            </li>
            <li>
              <Link href="/training" className="font-semibold text-charcoal/85 transition-colors hover:text-primary">
                Training programs
              </Link>
              <p className="text-xs text-charcoal/60">Courses reviewed honestly</p>
            </li>
          </ul>
        </div>

        <div className="rounded-[var(--radius-card)] border border-charcoal/10 p-6">
          <h2 className="text-lg font-bold text-charcoal">Why trust Milo&apos;s?</h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal/80">
            We research every recommendation against veterinary guidance and real owner experience — and we say so when the cheaper option is the right one.
          </p>
          <Link
            href="/how-we-research"
            className="mt-3 inline-block text-sm font-bold text-primary hover:underline"
          >
            How we research &rarr;
          </Link>
        </div>
      </div>
    </aside>
  );
}
