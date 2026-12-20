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
  const productArt = productIllustration(product.slug);
  const illustration =
    productArt ??
    (product.productType === "digital" ? editorialArt.course : categoryArtwork(product.categorySlug));

  if (!visiblePhoto && productArt && !preload) {
    const thumbnail = productArt.replace("/products/", "/products/thumbnails/");
    return (
      // eslint-disable-next-line @next/next/no-img-element -- static sizes also work without an image optimization service
      <img
        src={productArt}
        srcSet={`${thumbnail} 640w, ${productArt} 2508w`}
        sizes={sizes}
        alt={product.name ? `${product.name} — artwork` : ""}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 size-full object-cover"
      />
    );
  }

  return (
    <Image
      src={visiblePhoto ?? illustration}
      alt={visiblePhoto ? (product.imageAlt ?? product.name ?? "Product image") : ""}
      onError={visiblePhoto ? () => setFailedPhoto(visiblePhoto) : undefined}
      fill
      preload={preload}
      sizes={sizes}
      className="object-cover"
    />
  );
}
