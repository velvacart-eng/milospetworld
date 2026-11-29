import type { MetadataRoute } from "next";
import { dogCategories, siteConfig } from "@/config/site";
import { breedSlugs } from "@/config/breeds";
import { createPublicDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { contentHref } from "@/lib/db/catalogue";
import { LEAD_MAGNETS } from "@/config/lead-magnets";

// Re-render on a schedule so newly published products/content enter the
// sitemap without a redeploy (publication happens between deploys).
export const revalidate = 300;

const staticRoutes = [
  "",
  "/dogs",
  "/products",
  "/training",
  "/compare",
  "/shop-by-need",
  "/brands",
  "/about",
  "/meet-milo",
  "/editorial-policy",
  "/how-we-research",
  "/affiliate-disclosure",
  "/contact",
  "/tools",
  "/tools/dog-product-finder",
  "/tools/dog-age-calculator",
  "/tools/dog-feeding-calculator",
  "/tools/dog-body-condition",
  "/free",
  "/privacy-policy",
  "/terms",
  "/cookie-policy",
] as const;

/**
 * Dynamic sitemap (SPEC-04): static routes plus every publicly visible
 * product, need, brand and published content item — all read through the
 * public projection views so unpublished/blocked records never appear.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes: string[] = [
    ...staticRoutes,
    ...dogCategories.map((c) => c.href),
    "/dog-breeds",
    ...breedSlugs().map((s) => `/dog-breeds/${s}`),
    ...LEAD_MAGNETS.map((m) => `/free/${m.slug}`),
  ];

  if (isSupabaseConfigured()) {
    try {
      const db = await createPublicDbClient();
      if (db) {
        const [products, needs, brands, content, comparisons] = await Promise.all([
          db.from("public_product_catalog").select("slug").not("slug", "is", null),
          db.from("customer_needs").select("slug").eq("is_active", true),
          db.from("public_brands").select("slug").not("slug", "is", null),
          db.from("public_content").select("kind,slug"),
          db.from("public_comparisons").select("slug").not("slug", "is", null),
        ]);
        for (const p of products.data ?? []) {
          if (p.slug) routes.push(`/products/${p.slug}`);
        }
        for (const n of needs.data ?? []) {
          if (n.slug) routes.push(`/shop-by-need/${n.slug}`);
        }
        for (const b of brands.data ?? []) {
          if (b.slug) routes.push(`/brands/${b.slug}`);
        }
        for (const c of content.data ?? []) {
          const href = contentHref(c.kind, c.slug);
          if (href) routes.push(href);
        }
        for (const c of comparisons.data ?? []) {
          if (c.slug) routes.push(`/compare/${c.slug}`);
        }
      }
    } catch {
      // Sitemap must never fail the build/deploy — static routes still emit.
    }
  }

  const now = new Date();
  return [...new Set(routes)].map((path) => ({
    url: `${siteConfig.url}${path}`,
    lastModified: now,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path.startsWith("/products/") ? 0.8 : 0.6,
  }));
}
