import { ogImage, OG_SIZE } from "@/lib/og-image";
import { getBreed } from "@/config/breeds";

export const alt = "Dog breed profile";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function BreedOgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const breed = getBreed(slug);
  return ogImage({
    eyebrow: breed ? `${breed.group} · ${breed.size} breed` : "Dog breed guide",
    title: breed ? breed.name : "Dog breed profile",
    subtitle: breed
      ? `${breed.weightRange} · ${breed.lifeExpectancy} · Breed guide & product picks`
      : "Breed guide & product picks",
  });
}
