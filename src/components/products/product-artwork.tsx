"use client";

import Image from "next/image";
import { useState } from "react";
import { categoryArtwork, editorialArt } from "@/config/editorial-art";
import { productIllustration } from "@/config/illustration-index";

export function ProductArtwork({
  product,
  sizes,
  preload,
}: {
  product: {
    slug?: string | null;
    categorySlug?: string | null;
    productType?: string | null;
    name?: string | null;
    imageUrl?: string | null;
    imageAlt?: string | null;
  };
  sizes: string;
  preload?: boolean;
}) {
  const photo = product.imageUrl?.includes("/editorial/covers/") ? null : product.imageUrl;
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const visiblePhoto = photo && photo !== failedPhoto ? photo : null;
  const illustration =
    productIllustration(product.slug) ??
    (product.productType === "digital" ? editorialArt.course : categoryArtwork(product.categorySlug));

  return (
    <>
      <Image
        src={visiblePhoto ?? illustration}
        alt={visiblePhoto ? (product.imageAlt ?? product.name ?? "Product image") : ""}
        onError={visiblePhoto ? () => setFailedPhoto(visiblePhoto) : undefined}
        fill
        preload={preload}
        sizes={sizes}
        className="object-cover"
      />
      {!visiblePhoto && (
        <span className="absolute bottom-2 left-2 rounded bg-white px-2 py-1 text-xs font-semibold text-charcoal shadow-sm">
          Editorial illustration
        </span>
      )}
    </>
  );
}
