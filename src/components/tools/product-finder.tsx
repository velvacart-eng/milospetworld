"use client";

import { ProductArtwork } from "@/components/products/product-artwork";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, RotateCcw, Sparkles } from "lucide-react";
import { dogCategories } from "@/config/site";
import { matchProducts, fallbackProducts, type FinderAnswers, type FinderProduct, type FinderResult } from "@/lib/finder";

const SIZES = [
  { value: "small", label: "Small", hint: "Under 20 lbs" },
  { value: "medium", label: "Medium", hint: "20–50 lbs" },
  { value: "large", label: "Large", hint: "50–90 lbs" },
  { value: "xlarge", label: "Extra Large", hint: "Over 90 lbs" },
] as const;

const AGES = [
  { value: "puppy", label: "Puppy", hint: "Under 1 year" },
  { value: "adult", label: "Adult", hint: "1–7 years" },
  { value: "senior", label: "Senior", hint: "7+ years" },
] as const;

const ACTIVITIES = [
  { value: "low", label: "Low", hint: "Short walks, couch time" },
  { value: "moderate", label: "Moderate", hint: "Daily walks + play" },
  { value: "high", label: "High", hint: "Runs, sports, jobs" },
] as const;

const NEEDS = [
  { value: "mental_stimulation", label: "Mental stimulation", hint: "Puzzle toys, brain games, training" },
  { value: "puppy_training", label: "Puppy training", hint: "Programs, clickers, early learning" },
  { value: "chewing", label: "Chewing", hint: "Durable toys for heavy chewers" },
  { value: "walking", label: "Walking", hint: "Harnesses, leashes, no-pull gear" },
  { value: "feeding", label: "Feeding", hint: "Bowls, slow feeders, mealtime" },
  { value: "grooming", label: "Grooming", hint: "Brushes, nail care, coat care" },
  { value: "comfort", label: "Comfort", hint: "Beds, mats, cozy spaces" },
  { value: "travel", label: "Travel", hint: "Car gear, carriers, portable" },
] as const;

const BUDGETS = [
  { value: "under_25", label: "Under $25" },
  { value: "25_75", label: "$25–$75" },
  { value: "75_150", label: "$75–$150" },
  { value: "over_150", label: "$150+" },
  { value: "unsure", label: "Not sure yet" },
] as const;

/** Need → genuinely relevant published guides (verified slugs). */
const NEED_GUIDES: Record<string, { title: string; href: string }[]> = {
  mental_stimulation: [
    { title: "How to keep your dog mentally stimulated", href: "/guides/how-to-keep-your-dog-mentally-stimulated" },
    { title: "Best dog enrichment products", href: "/guides/best-dog-enrichment-products" },
  ],
  puppy_training: [
    { title: "House training a puppy", href: "/guides/house-training-a-puppy-a-complete-guide" },
    { title: "Best online puppy training programs", href: "/guides/best-online-puppy-training-programs" },
    { title: "Essential puppy supplies", href: "/guides/essential-puppy-supplies-new-dog-owners" },
  ],
  chewing: [
    { title: "Best toys for heavy chewers", href: "/guides/best-toys-for-heavy-chewers" },
    { title: "How to choose safe dog toys", href: "/guides/how-to-choose-safe-dog-toys" },
  ],
  walking: [
    { title: "How to stop leash pulling", href: "/guides/how-to-stop-leash-pulling-a-reward-based-approach" },
    { title: "Dog walking essentials", href: "/guides/dog-walking-essentials" },
    { title: "How to choose a no-pull harness", href: "/guides/how-to-choose-a-no-pull-dog-harness" },
  ],
  feeding: [
    { title: "Best portable dog bowls & bottles", href: "/guides/best-portable-dog-bowls-and-bottles" },
    { title: "Best slow feeder bowls", href: "/compare/best-slow-feeder-bowls-compared" },
  ],
  grooming: [
    { title: "Essential dog grooming tools", href: "/guides/essential-dog-grooming-tools-for-home-use" },
    { title: "Grooming tools for long-haired dogs", href: "/guides/grooming-tools-for-long-haired-dogs" },
  ],
  comfort: [
    { title: "How to choose a comfortable dog bed", href: "/guides/how-to-choose-a-comfortable-dog-bed" },
    { title: "Best dog beds compared", href: "/compare/best-dog-beds-compared" },
  ],
  travel: [
    { title: "Dog travel essentials", href: "/guides/best-travel-gear-for-dogs" },
    { title: "Car safety for dogs", href: "/journal/car-safety-for-dogs" },
  ],
};

const STEPS = [
  { key: "size", title: "What size is your dog?", hint: "Approximate adult weight" },
  { key: "age", title: "How old is your dog?", hint: "Life stage helps match products" },
  { key: "activity", title: "Activity level?", hint: "Daily exercise and play" },
  { key: "category", title: "What are you shopping for?", hint: "Pick a category or skip" },
  { key: "need", title: "Primary need?", hint: "What problem are you solving?" },
  { key: "budget", title: "Budget preference?", hint: "Only filters products with verified prices" },
] as const;

type StepKey = (typeof STEPS)[number]["key"];

function OptionButton({
  selected,
  onClick,
  label,
  hint,
}: {
  selected: boolean;
  onClick: () => void;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`rounded-[var(--radius-card)] border px-5 py-4 text-left transition-all ${
        selected
          ? "border-primary bg-primary-soft shadow-sm ring-2 ring-primary/30"
          : "border-border bg-white hover:border-primary/40 hover:bg-soft-green/50"
      }`}
    >
      <span className="block font-bold text-charcoal">{label}</span>
      {hint && <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>}
    </button>
  );
}

function priceLabel(p: FinderProduct): string | null {
  if (p.priceMinor === null || !p.priceCurrency) return null;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: p.priceCurrency,
  }).format(p.priceMinor / 100);
}

function ResultCard({ result }: { result: FinderResult }) {
  const p = result.product;
  const price = priceLabel(p);
  return (
    <div className="flex flex-col rounded-[var(--radius-card)] border border-border bg-white p-5 shadow-[var(--shadow-card)]">
      <div className="relative mb-4 aspect-[4/3] w-full overflow-hidden rounded-lg bg-soft-green">
        <ProductArtwork product={p} sizes="(max-width: 640px) 100vw, 33vw" />
      </div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            {p.productType === "digital" ? "Online program" : (p.categorySlug ?? "Product").replace(/-/g, " ")}
          </p>
          <h3 className="mt-1 font-bold text-charcoal">
            <Link href={`/products/${p.slug}`} className="hover:text-primary hover:underline">
              {p.name}
            </Link>
          </h3>
          {p.brandName && <p className="mt-0.5 text-sm text-muted-foreground">{p.brandName}</p>}
        </div>
        {price && <span className="shrink-0 rounded-full bg-soft-green px-3 py-1 text-sm font-bold text-primary">{price}</span>}
      </div>
      {p.shortDescription && (
        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{p.shortDescription}</p>
      )}
      <ul className="mt-3 space-y-1.5">
        {result.reasons.slice(0, 3).map((r) => (
          <li key={r} className="flex items-start gap-2 text-sm text-charcoal">
            <Sparkles className="mt-0.5 size-3.5 shrink-0 text-honey" aria-hidden />
            {r}
          </li>
        ))}
      </ul>
      {result.caveats.length > 0 && (
        <p className="mt-3 rounded-lg bg-cream px-3 py-2 text-xs text-muted-foreground">
          {result.caveats[0]}
        </p>
      )}
      <div className="mt-4 flex gap-3 text-sm font-semibold">
        <Link href={`/products/${p.slug}`} className="text-primary hover:underline">
          Full review →
        </Link>
        <Link href={`/products/${p.slug}/assessment`} className="text-muted-foreground hover:text-primary hover:underline">
          Assessment
        </Link>
      </div>
    </div>
  );
}

export function ProductFinder({ products }: { products: FinderProduct[] }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<FinderAnswers>({
    size: null, age: null, activity: null, category: null, need: null, budget: null,
  });
  const [results, setResults] = useState<FinderResult[] | null>(null);

  const current = STEPS[step]!;
  const isLast = step === STEPS.length - 1;

  const canContinue = useMemo(() => {
    const key = current.key;
    if (key === "category") return true; // skippable
    return answers[key as keyof FinderAnswers] !== null;
  }, [current.key, answers]);

  function set<K extends keyof FinderAnswers>(key: K, value: FinderAnswers[K]) {
    setAnswers((a) => ({ ...a, [key]: value }));
  }

  function next() {
    if (isLast) {
      const matched = matchProducts(products, answers);
      setResults(matched.length >= 3 ? matched : fallbackProducts(products, answers));
    } else {
      setStep((s) => s + 1);
    }
  }

  function skip() {
    if (current.key === "category") {
      set("category", null);
      next();
    }
  }

  function restart() {
    setStep(0);
    setAnswers({ size: null, age: null, activity: null, category: null, need: null, budget: null });
    setResults(null);
  }

  function modify() {
    // Keep every answer, jump back to the last step so selections can be tweaked.
    setResults(null);
    setStep(STEPS.length - 1);
  }

  if (results) {
    const needGuides = answers.need ? NEED_GUIDES[answers.need] ?? [] : [];
    const topMatches = results.slice(0, 3);
    const alternatives = results.slice(3);
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-black text-charcoal">Your matches</h2>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={modify}
              className="text-sm font-semibold text-primary hover:underline"
            >
              Change answers
            </button>
            <button
              type="button"
              onClick={restart}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <RotateCcw className="size-4" aria-hidden /> Start over
            </button>
          </div>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Matched from {products.length} reviewed products using your answers. Every pick links
          to a full editorial assessment.
        </p>
        <h3 className="mt-6 text-sm font-bold uppercase tracking-wider text-charcoal/60">Best matches</h3>
        <div className="mt-3 grid gap-5 lg:grid-cols-2">
          {topMatches.map((r) => (
            <ResultCard key={r.product.id} result={r} />
          ))}
        </div>
        {alternatives.length > 0 && (
          <>
            <h3 className="mt-8 text-sm font-bold uppercase tracking-wider text-charcoal/60">Also consider</h3>
            <div className="mt-3 grid gap-5 lg:grid-cols-2">
              {alternatives.map((r) => (
                <ResultCard key={r.product.id} result={r} />
              ))}
            </div>
          </>
        )}
        {needGuides.length > 0 && (
          <div className="mt-8 rounded-[var(--radius-card)] border border-border bg-white p-5">
            <h3 className="font-bold text-charcoal">Keep reading</h3>
            <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold">
              {needGuides.map((g) => (
                <Link key={g.href} href={g.href} className="text-primary hover:underline">
                  {g.title} →
                </Link>
              ))}
            </div>
          </div>
        )}
        <div className="mt-8 rounded-[var(--radius-card)] border border-border bg-white p-5">
          <h3 className="font-bold text-charcoal">Want to browse differently?</h3>
          <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold">
            <Link href="/products" className="text-primary hover:underline">Full catalogue →</Link>
            <Link href="/guides" className="text-primary hover:underline">Buying guides →</Link>
            <Link href="/compare" className="text-primary hover:underline">Comparisons →</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      {/* Progress */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <span>Step {step + 1} of {STEPS.length}</span>
          <span>{Math.round(((step + 1) / STEPS.length) * 100)}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-soft-green">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-[var(--shadow-card)] sm:p-8">
        <h2 className="text-xl font-black text-charcoal">{current.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{current.hint}</p>

        <div className="mt-6 space-y-3">
          {current.key === "size" &&
            SIZES.map((o) => (
              <OptionButton
                key={o.value}
                label={o.label}
                hint={o.hint}
                selected={answers.size === o.value}
                onClick={() => set("size", o.value)}
              />
            ))}
          {current.key === "age" &&
            AGES.map((o) => (
              <OptionButton
                key={o.value}
                label={o.label}
                hint={o.hint}
                selected={answers.age === o.value}
                onClick={() => set("age", o.value)}
              />
            ))}
          {current.key === "activity" &&
            ACTIVITIES.map((o) => (
              <OptionButton
                key={o.value}
                label={o.label}
                hint={o.hint}
                selected={answers.activity === o.value}
                onClick={() => set("activity", o.value)}
              />
            ))}
          {current.key === "category" && (
            <>
              <OptionButton
                label="Any category"
                hint="Let the need decide"
                selected={answers.category === null}
                onClick={() => set("category", null)}
              />
              {dogCategories.map((c) => (
                <OptionButton
                  key={c.slug}
                  label={c.name}
                  hint={c.description}
                  selected={answers.category === c.slug}
                  onClick={() => set("category", c.slug)}
                />
              ))}
            </>
          )}
          {current.key === "need" &&
            NEEDS.map((o) => (
              <OptionButton
                key={o.value}
                label={o.label}
                hint={o.hint}
                selected={answers.need === o.value}
                onClick={() => set("need", o.value)}
              />
            ))}
          {current.key === "budget" &&
            BUDGETS.map((o) => (
              <OptionButton
                key={o.value}
                label={o.label}
                selected={answers.budget === o.value}
                onClick={() => set("budget", o.value)}
              />
            ))}
        </div>

        <div className="mt-8 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary disabled:opacity-40"
          >
            <ArrowLeft className="size-4" aria-hidden /> Back
          </button>
          <div className="flex items-center gap-3">
            {current.key === "category" && (
              <button
                type="button"
                onClick={skip}
                className="text-sm font-semibold text-muted-foreground hover:text-primary"
              >
                Skip
              </button>
            )}
            <button
              type="button"
              onClick={next}
              disabled={!canContinue}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary-dark disabled:opacity-50"
            >
              {isLast ? "See my matches" : "Continue"}
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        Recommendations are deterministic matches against our reviewed catalogue — not
        sponsored placements. Always read the full assessment before buying.
      </p>
    </div>
  );
}
