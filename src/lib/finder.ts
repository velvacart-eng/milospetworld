/**
 * Deterministic product-finder matching engine (SPEC-07C.1).
 * Pure functions — no I/O — so the logic is unit-testable. Recommendations
 * only ever draw from the published catalogue passed in by the server page.
 */

export type DogSize = "small" | "medium" | "large" | "xlarge";
export type AgeGroup = "puppy" | "adult" | "senior";
export type ActivityLevel = "low" | "moderate" | "high";
export type FinderNeed =
  | "mental_stimulation"
  | "puppy_training"
  | "chewing"
  | "walking"
  | "feeding"
  | "grooming"
  | "comfort"
  | "travel";
export type BudgetTier = "under_25" | "25_75" | "75_150" | "over_150" | "unsure";

export interface FinderProduct {
  id: string;
  slug: string;
  name: string;
  productType: "digital" | "physical" | string;
  categorySlug: string | null;
  brandName: string | null;
  shortDescription: string | null;
  imageUrl?: string | null;
  imageAlt?: string | null;
  /** Verified offer price in minor units, or null when no live offer exists. */
  priceMinor: number | null;
  priceCurrency: string | null;
}

export interface FinderAnswers {
  size: DogSize | null;
  age: AgeGroup | null;
  activity: ActivityLevel | null;
  category: string | null; // dogCategories slug or null = any
  need: FinderNeed | null;
  budget: BudgetTier | null;
}

export interface FinderResult {
  product: FinderProduct;
  score: number;
  reasons: string[];
  caveats: string[];
}

/** Need → relevant category slugs + text signals in product copy. */
const NEED_MAP: Record<
  FinderNeed,
  { categories: string[]; keywords: string[]; label: string }
> = {
  mental_stimulation: {
    categories: ["toys-enrichment", "training"],
    keywords: ["puzzle", "enrichment", "mental", "brain", "treat", "dispenser", "interactive", "squirrel", "wobble", "toppl"],
    label: "mental stimulation",
  },
  puppy_training: {
    categories: ["training", "toys-enrichment"],
    keywords: ["puppy", "training", "obedience", "clicker", "academy", "program", "course", "house"],
    label: "puppy training",
  },
  chewing: {
    categories: ["toys-enrichment"],
    keywords: ["chew", "durable", "kong", "rubber", "indestructible", "heavy"],
    label: "chewing",
  },
  walking: {
    categories: ["walking-travel", "training"],
    keywords: ["harness", "leash", "walking", "no-pull", "pull", "collar", "lead"],
    label: "walking",
  },
  feeding: {
    categories: ["feeding"],
    keywords: ["bowl", "feeder", "slow", "gravity", "food", "lickimat", "lick", "hydration"],
    label: "feeding",
  },
  grooming: {
    categories: ["grooming"],
    keywords: ["brush", "slicker", "groom", "coat", "nail", "clippers", "shedding", "hygiene"],
    label: "grooming",
  },
  comfort: {
    categories: ["beds-comfort"],
    keywords: ["bed", "orthopedic", "bolster", "crate", "mat", "cooling", "comfort", "rest"],
    label: "comfort",
  },
  travel: {
    categories: ["walking-travel"],
    keywords: ["travel", "car", "carrier", "harness", "seat", "portable", "on-the-go", "collapsible"],
    label: "travel",
  },
};

const AGE_KEYWORDS: Record<AgeGroup, { boost: string[]; avoid?: string[] }> = {
  puppy: { boost: ["puppy", "training", "clicker", "academy", "toy", "puzzle"] },
  adult: { boost: ["harness", "bed", "feeder", "training", "puzzle"] },
  senior: { boost: ["orthopedic", "bed", "ramp", "comfort", "gentle", "slow"] },
};

const SIZE_KEYWORDS: Record<DogSize, string[]> = {
  small: ["small", "toy", "mini", "puppy"],
  medium: ["medium", "standard"],
  large: ["large", "xl", "extra large"],
  xlarge: ["large", "xl", "giant", "extra large"],
};

const ACTIVITY_KEYWORDS: Record<ActivityLevel, string[]> = {
  low: ["indoor", "slow", "gentle", "calming", "lick"],
  moderate: ["puzzle", "treat", "training", "fetch", "interactive"],
  high: ["fetch", "launcher", "ball", "durable", "high-energy", "agility"],
};

const BUDGET_RANGES: Record<Exclude<BudgetTier, "unsure">, [number, number]> = {
  under_25: [0, 2500],
  "25_75": [2500, 7500],
  "75_150": [7500, 15000],
  over_150: [15000, Number.MAX_SAFE_INTEGER],
};

function haystack(p: FinderProduct): string {
  return `${p.name} ${p.shortDescription ?? ""} ${p.brandName ?? ""}`.toLowerCase();
}

function keywordHits(text: string, keywords: string[]): number {
  let hits = 0;
  for (const k of keywords) if (text.includes(k)) hits++;
  return hits;
}

/**
 * Scores every product against the answers. Returns top matches with
 * human-readable reasons and honest caveats. Deterministic — same inputs,
 * same output.
 */
export function matchProducts(products: FinderProduct[], answers: FinderAnswers): FinderResult[] {
  const results: FinderResult[] = [];

  for (const p of products) {
    let score = 0;
    const reasons: string[] = [];
    const caveats: string[] = [];
    const text = haystack(p);

    // Hard filter: explicit category choice.
    if (answers.category && p.categorySlug !== answers.category) continue;

    // Need match — strongest signal.
    if (answers.need) {
      const need = NEED_MAP[answers.need];
      if (p.categorySlug && need.categories.includes(p.categorySlug)) {
        score += 40;
        reasons.push(`Matches your ${need.label} need (${need.label === "walking" ? "walking & travel" : p.categorySlug?.replace(/-/g, " ") ?? ""} category)`);
      }
      const hits = keywordHits(text, need.keywords);
      if (hits > 0) {
        score += Math.min(30, hits * 10);
        reasons.push(`Product details mention ${need.keywords.filter((k) => text.includes(k)).slice(0, 3).join(", ")}`);
      }
      if (hits === 0 && !(p.categorySlug && need.categories.includes(p.categorySlug))) {
        caveats.push(`Indirect match for ${need.label} — verify details on the product page`);
      }
    }

    // Digital programs score well for training-oriented needs.
    if (p.productType === "digital" && answers.need && ["mental_stimulation", "puppy_training", "walking"].includes(answers.need)) {
      score += 15;
      reasons.push("Online training program — structured curriculum rather than a physical product");
    }

    // Age.
    if (answers.age) {
      const hits = keywordHits(text, AGE_KEYWORDS[answers.age].boost);
      if (hits > 0) {
        score += Math.min(20, hits * 8);
        reasons.push(`Suited to ${answers.age === "puppy" ? "puppies and new dogs" : answers.age === "senior" ? "older dogs" : "adult dogs"} based on product details`);
      }
    }

    // Size — soft signal only (few products declare size suitability).
    if (answers.size) {
      const hits = keywordHits(text, SIZE_KEYWORDS[answers.size]);
      if (hits > 0) {
        score += 10;
        reasons.push("Size suitability hinted in product details");
      } else {
        caveats.push("Size suitability not specified — check the assessment for fit guidance");
      }
    }

    // Activity.
    if (answers.activity) {
      const hits = keywordHits(text, ACTIVITY_KEYWORDS[answers.activity]);
      if (hits > 0) {
        score += Math.min(15, hits * 7);
        reasons.push(`Matches ${answers.activity}-energy play based on product details`);
      }
    }

    // Editorial quality baseline — all published products passed review.
    score += 5;
    reasons.push("Passed our editorial review with cited sources");

    // Budget — only enforced when a verified price exists.
    if (answers.budget && answers.budget !== "unsure") {
      if (p.priceMinor !== null) {
        const [min, max] = BUDGET_RANGES[answers.budget];
        if (p.priceMinor < min || p.priceMinor > max) continue; // hard filter on known price
        reasons.push(`Verified price fits your budget preference`);
      } else {
        caveats.push("Price not yet listed — we don't filter on unknown prices");
      }
    }

    if (score <= 5) continue; // no meaningful match
    results.push({ product: p, score, reasons, caveats });
  }

  results.sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name));
  return results.slice(0, 6);
}

/** Fallback when filters are too strict — relax to need-only or all products. */
export function fallbackProducts(products: FinderProduct[], answers: FinderAnswers): FinderResult[] {
  const relaxed: FinderAnswers = { ...answers, size: null, activity: null, budget: null };
  const r = matchProducts(products, relaxed);
  if (r.length >= 3) return r;
  // Last resort: top published products overall, honestly labelled.
  return products
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, 4)
    .map((product) => ({
      product,
      score: 0,
      reasons: ["Popular starting points from our reviewed catalogue"],
      caveats: ["No strong match for your specific answers — browse the full assessment before buying"],
    }));
}
