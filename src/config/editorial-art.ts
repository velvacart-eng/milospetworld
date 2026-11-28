const art = "/graphics/editorial";

export const editorialArt = {
  training: `${art}/training.webp`,
  "toys-enrichment": `${art}/play.webp`,
  "beds-comfort": `${art}/rest.webp`,
  feeding: `${art}/feeding.webp`,
  grooming: `${art}/grooming.webp`,
  "walking-travel": `${art}/walking.webp`,
  "smart-tech": `${art}/smart-tech.webp`,
  dogs: `${art}/outdoors.webp`,
  research: `${art}/research.webp`,
  journal: `${art}/journal.webp`,
  travel: `${art}/travel.webp`,
  course: `${art}/course.webp`,
} as const;

export function categoryArtwork(slug?: string | null) {
  return registeredCategoryArtwork(slug) ?? editorialArt.dogs;
}

export function registeredCategoryArtwork(slug?: string | null) {
  if (slug && Object.hasOwn(editorialArt, slug)) {
    return editorialArt[slug as keyof typeof editorialArt];
  }
  return null;
}

const pages = "/graphics/pages";

export const pageArtwork = {
  about: `${pages}/about.webp`,
  contact: `${pages}/contact.webp`,
  research: `${pages}/research.webp`,
  brands: `${pages}/brands.webp`,
  products: `${pages}/products.webp`,
  guides: `${pages}/guides.webp`,
  journal: `${pages}/journal.webp`,
  compare: `${pages}/compare.webp`,
  breeds: `${pages}/breeds.webp`,
  needs: `${pages}/needs.webp`,
  tools: `${pages}/tools.webp`,
  finder: `${pages}/finder.webp`,
  training: `${pages}/training.webp`,
  best: `${pages}/best.webp`,
  photoCredits: `${pages}/photo-credits.webp`,
} as const;

const needs = new Set([
  "affordable-essentials",
  "comfortable-space",
  "gifts-for-dog-lovers",
  "improve-feeding-routines",
  "improve-leash-manners",
  "keep-my-dog-entertained",
  "keep-paws-clean",
  "manage-shedding",
  "monitor-my-dog",
  "prepare-for-a-new-puppy",
  "train-my-new-puppy",
  "travel-with-my-dog",
]);

export function needArtwork(slug: string) {
  return needs.has(slug) ? `/graphics/needs/${slug}.webp` : pageArtwork.needs;
}
