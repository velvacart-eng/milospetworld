"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

export type GalleryImage = {
  id: string;
  url: string;
  alt: string;
};

/**
 * Shopify-style product gallery: large image on top, clickable thumbnail
 * strip below. Falls back to a branded placeholder node when no approved
 * product media exists.
 */
export function ProductGallery({
  images,
  name,
  fallback,
}: {
  images: GalleryImage[];
  name: string;
  fallback?: ReactNode;
}) {
  const [active, setActive] = useState(0);

  if (images.length === 0) {
    return <>{fallback ?? null}</>;
  }

  const current = images[Math.min(active, images.length - 1)]!;

  return (
    <div>
      <div className="relative aspect-[5/4] w-full overflow-hidden rounded-[var(--radius-card)] border border-border bg-soft-green">
        <Image
          src={current.url}
          alt={current.alt}
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />
      </div>
      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6">
          {images.map((img, i) => {
            const selected = i === Math.min(active, images.length - 1);
            return (
              <button
                key={img.id}
                type="button"
                onClick={() => setActive(i)}
                aria-label={`View image ${i + 1} of ${images.length}`}
                aria-pressed={selected}
                className={`relative aspect-square overflow-hidden rounded-lg border bg-soft-green transition-all ${
                  selected
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <Image
                  src={img.url}
                  alt=""
                  fill
                  sizes="12vw"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
      <span className="sr-only">{name}</span>
    </div>
  );
}
