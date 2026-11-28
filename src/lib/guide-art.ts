import { existsSync } from "node:fs";
import { join } from "node:path";
import { GUIDE_CONTEXT } from "@/config/guide-context";
import { categoryImages } from "@/config/assets";
import { licensedPhotosEnabled } from "@/lib/media";

/**
 * Cover art for a guide/journal slug (SPEC 07D §G).
 * Priority:
 *  1. Unique editorial artwork at /graphics/guides/<slug>.webp (GRAPHICS_MANIFEST)
 *  2. Category photo via GUIDE_CONTEXT (licensed stock gate applies)
 * Returns null when nothing is approved — callers render no cover.
 */
export function guideCover(slug: string): string | null {
  if (!licensedPhotosEnabled()) return null;
  for (const ext of ["webp", "svg"] as const) {
    const unique = `/graphics/guides/${slug}.${ext}`;
    if (existsSync(join(process.cwd(), "public", unique))) return unique;
  }
  const ctx = GUIDE_CONTEXT[slug];
  return ctx ? (categoryImages[ctx.categorySlug] ?? null) : null;
}
