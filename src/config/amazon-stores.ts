/**
 * Amazon Associates store-level links for brand pages.
 *
 * Only brands whose physical products are actually sold on Amazon are
 * listed — digital/education brands and direct-to-consumer brands (ALZOO,
 * Fi) are excluded. Values are optional query overrides; by default we link
 * a tagged Amazon search for the brand name, which covers every product,
 * size and variant the brand sells. Swap an entry for a real storefront
 * URL (https://www.amazon.com/stores/...) when available.
 */
export const AMAZON_ASSOCIATES_TAG = "milospetworld-20";

const AMAZON_BRAND_QUERIES: Record<string, string | null> = {
  "two-hounds-design": "2 Hounds Design dog",
  "big-barker": "Big Barker dog bed",
  chuckit: "Chuckit dog toys",
  "four-paws": "Four Paws pet",
  furhaven: "Furhaven pet bed",
  goughnuts: "Goughnuts dog toy",
  hertzko: "Hertzko pet grooming",
  "k-and-h": "K&H Pet Products",
  "k9-ballistics": "K9 Ballistics dog bed",
  kong: "KONG dog toys",
  kurgo: "Kurgo dog harness",
  lickimat: "LickiMat",
  "mim-pet-carrier": "MIM Pet Carrier",
  "nina-ottosson": "Nina Ottosson dog puzzle",
  "outward-hound": "Outward Hound dog toys",
  petmate: "Petmate pet supplies",
  petsafe: "PetSafe pet products",
  rabbitgoo: "rabbitgoo dog harness",
  ruffwear: "Ruffwear dog gear",
  sleepypod: "Sleepypod pet carrier",
  trixie: "Trixie pet",
  "tuffy-toys": "Tuffy Toys dog",
  "west-paw": "West Paw pet",
};

export function amazonBrandUrl(slug: string, name: string | null): string | null {
  if (!(slug in AMAZON_BRAND_QUERIES)) return null;
  const query = AMAZON_BRAND_QUERIES[slug] ?? name ?? slug;
  return `https://www.amazon.com/s?k=${encodeURIComponent(query)}&tag=${AMAZON_ASSOCIATES_TAG}`;
}
