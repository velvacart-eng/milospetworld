"use client";

import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { PawIcon as Paw } from "@/components/ui/paw-icon";

type Media = { type: "image" | "video"; src: string };

export function ProductGallery({
  images,
  videos = [],
  name,
}: {
  images: string[];
  videos?: string[];
  name: string;
}) {
  const [active, setActive] = useState(0);
  // Variant-specific image pushed by the buy box when options change.
  const [variantImage, setVariantImage] = useState<string | null>(null);

  useEffect(() => {
    const onVariant = (e: Event) => {
      const src = (e as CustomEvent<string | null>).detail;
      setVariantImage(src || null);
      if (src) {
        const idx = [...images, ...videos].indexOf(src);
        setActive(idx >= 0 ? idx : 0);
      }
    };
    window.addEventListener("mpw-variant-image", onVariant);
    return () => window.removeEventListener("mpw-variant-image", onVariant);
    // images/videos identity is stable per page render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const baseSlides: Media[] = [
    ...images.map((src) => ({ type: "image" as const, src })),
    ...videos.map((src) => ({ type: "video" as const, src })),
  ];
  const slides: Media[] =
    variantImage && !images.includes(variantImage)
      ? [{ type: "image", src: variantImage }, ...baseSlides]
      : baseSlides;
  const current = slides[active] ?? slides[0];
  const poster = images[0];

  if (slides.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-[var(--radius-card)] border border-border bg-soft-green">
        <Paw className="h-16 w-16 text-primary/30" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-[var(--radius-card)] border border-border bg-white">
        {current?.type === "video" ? (
          <video
            key={current.src}
            src={current.src}
            poster={poster}
            controls
            playsInline
            className="h-full w-full object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current?.src}
            alt={name}
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover"
          />
        )}
      </div>
      {slides.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {slides.map((m, i) => (
            <button
              key={m.src + i}
              type="button"
              onClick={() => setActive(i)}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${
                i === active ? "border-primary" : "border-border"
              }`}
              aria-label={m.type === "video" ? `Play video ${i + 1}` : `View image ${i + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={m.type === "video" ? poster ?? "" : m.src}
                alt={`${name} thumbnail ${i + 1}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              {m.type === "video" && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                  <Play className="h-5 w-5 fill-white text-white" />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
