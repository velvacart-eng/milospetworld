const products = new Set([
  "big-barker-pillow-top",
  "brain-training-for-dogs",
  "chuckit-indoor-roller",
  "chuckit-ultra-ball",
  "chuckit-ultra-ball-launcher",
  "doggy-dan-online-trainer",
  "dogmantics-academy",
  "dunbar-academy",
  "fenzi-dog-sports-academy",
  "fi-series-3-gps-collar",
  "four-paws-nail-clippers",
  "furhaven-orthopedic-bed",
  "goughnuts-maxx",
  "hertzko-self-cleaning-slicker-brush",
  "k-and-h-cooling-pet-bed",
  "k-and-h-orthopedic-bolster-bed",
  "k9-ballistics-chew-proof-bed",
  "k9-of-mine-30-things",
  "k9-training-institute",
  "karen-pryor-clicker-training",
  "kong-classic-dog-toy",
  "kong-flyer",
  "kong-wobbler",
  "kong-wubba",
  "kurgo-tru-fit-smart-harness",
  "lickimat",
  "mim-vari-kennel",
  "nina-ottosson-dog-brick",
  "outward-hound-fun-feeder-slo-bowl",
  "outward-hound-hide-a-squirrel",
  "petmate-replendish-gravity-feeder",
  "petmate-sky-kennel",
  "petsafe-clik-r-clicker",
  "petsafe-drinkwell-fountain",
  "petsafe-easy-walk-harness",
  "petsafe-gentle-leader-headcollar",
  "petsafe-healthy-pet-simply-feed",
  "pupford-academy",
  "puppy-culture",
  "rabbitgoo-no-pull-harness",
  "ruffwear-front-range-harness",
  "sleepypod-clickit-sport",
  "spiritdog-training",
  "the-dog-gurus",
  "three-lost-dogs-academy",
  "trixie-activity-flip-board",
  "tuffy-sea-creatures",
  "two-hounds-freedom-harness",
  "west-paw-toppl",
  "west-paw-zogoflex-tux",
  "woofz",
  "zak-george-dog-training",
]);

const breeds = new Set([
  "beagle",
  "border-collie",
  "dachshund",
  "french-bulldog",
  "german-shepherd",
  "golden-retriever",
  "labrador-retriever",
  "poodle",
  "shih-tzu",
  "siberian-husky",
]);

const comparisons = new Set([
  "best-dog-beds-compared",
  "best-dog-grooming-tools-compared",
  "best-dog-harnesses-compared",
  "best-fetch-toys-compared",
  "best-puzzle-toys-for-dogs-compared",
  "best-slow-feeder-bowls-compared",
  "durable-fetch-and-enrichment-toys",
  "kong-classic-vs-west-paw-toppl",
  "online-dog-training-programs-compared",
  "positive-reinforcement-dog-academies",
]);

export function productIllustration(slug?: string | null) {
  return slug && products.has(slug) ? `/graphics/products/${slug}.webp` : null;
}

export function comparisonIllustration(slug: string) {
  return comparisons.has(slug) ? `/graphics/comparisons/${slug}.webp` : null;
}

export function breedIllustration(slug: string) {
  return breeds.has(slug) ? `/graphics/breeds/${slug}.webp` : null;
}
