import { GUIDE_CONTEXT } from "@/config/guide-context";
import { categoryArtwork, editorialArt } from "@/config/editorial-art";

const illustratedGuides = new Set([
  "at-home-dental-care-for-dogs",
  "best-automatic-pet-feeders",
  "best-cooling-products-for-dogs",
  "best-dog-enrichment-products",
  "best-dog-first-aid-kit-essentials",
  "best-dog-puzzle-toys-for-mental-stimulation",
  "best-fetch-toys-for-dogs",
  "best-harnesses-for-large-dogs",
  "best-harnesses-for-puppies",
  "best-online-puppy-training-programs",
  "best-portable-dog-bowls-and-bottles",
  "best-toys-for-heavy-chewers",
  "best-travel-gear-for-dogs",
  "car-safety-for-dogs",
  "crate-training-your-dog",
  "dog-anxiety-signs-owners-miss",
  "dog-nail-care-essentials",
  "dog-walking-essentials",
  "essential-dog-grooming-tools-for-home-use",
  "essential-puppy-supplies-new-dog-owners",
  "first-week-with-a-rescue-dog",
  "grooming-tools-for-long-haired-dogs",
  "helping-dogs-cope-with-fireworks",
  "holiday-food-hazards-for-dogs",
  "house-training-a-puppy-guide",
  "how-much-exercise-does-my-dog-need",
  "how-to-choose-a-comfortable-dog-bed",
  "how-to-choose-a-no-pull-dog-harness",
  "how-to-choose-an-online-dog-training-program",
  "how-to-choose-safe-dog-toys",
  "how-to-choose-the-right-dog-harness",
  "how-to-keep-your-dog-mentally-stimulated",
  "how-to-read-dog-food-labels",
  "how-to-stop-leash-pulling",
  "introducing-two-dogs-safely",
  "keeping-dogs-cool-in-summer-heat",
  "online-vs-in-person-dog-training",
  "positive-reinforcement-vs-dominance-training",
  "reactive-dog-training-online",
  "reading-dog-body-language",
  "safe-chews-for-aggressive-chewers",
  "senior-dog-care-basics",
  "senior-dog-cognitive-decline-signs",
  "separation-anxiety-in-dogs",
  "signs-your-dog-is-in-pain",
  "winter-walk-safety-for-dogs",
  "your-dogs-first-vet-visit-what-to-expect",
]);

/** Published articles can use original covers independently of the licensed stock photo gate. */
export function guideCover(slug: string, section: "guides" | "journal" = "guides"): string {
  if (illustratedGuides.has(slug)) return `/graphics/guides/${slug}.webp`;
  const category = GUIDE_CONTEXT[slug]?.categorySlug;
  return category ? categoryArtwork(category) : editorialArt[section === "journal" ? "journal" : "training"];
}
