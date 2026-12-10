import type { MetadataRoute } from "next";
import { headers } from "next/headers";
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
  // Shop subdomain gets its own sitemap: store home, categories, products.
  const host = (await headers()).get("host") ?? "";
  if (/^(shop|store)\./.test(host)) {
    const base = `https://${host.split(":")[0]}`;
    const storeRoutes: string[] = ["", "/track", "/contact", "/shipping-returns"];
    const lastmod = new Map<string, Date>();
    try {
      const { createStoreAnonClient } = await import("@/lib/store/db");
      const db = createStoreAnonClient();
      if (db) {
        const { data: products } = await db
          .from("store_products")
          .select("slug, category_slug, updated_at")
          .eq("status", "active");
        const cats = new Set<string>();
        for (const p of products ?? []) {
          storeRoutes.push(`/product/${p.slug}`);
          if (p.updated_at) lastmod.set(`/product/${p.slug}`, new Date(p.updated_at));
          if (p.category_slug) cats.add(p.category_slug);
        }
        for (const c of cats) storeRoutes.push(`/category/${c}`);
      }
    } catch {
      // fall through with static routes only
    }
    const now = new Date();
    return [...new Set(storeRoutes)].map((path) => ({
      url: `${base}${path === "" ? "/" : path}`,
      lastModified: lastmod.get(path) ?? now,
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : path.startsWith("/product/") ? 0.8 : 0.5,
    }));
  }

  const routes: string[] = [
    ...staticRoutes,
    ...dogCategories.map((c) => c.href),
    "/dog-breeds",
    ...breedSlugs().map((s) => `/dog-breeds/${s}`),
    ...LEAD_MAGNETS.map((m) => `/free/${m.slug}`),
  ];
  const lastmod = new Map<string, Date>();

  if (isSupabaseConfigured()) {
    try {
      const db = await createPublicDbClient();
      if (db) {
        const [products, needs, brands, content, comparisons] = await Promise.all([
          db.from("public_product_catalog").select("slug,last_reviewed_at").not("slug", "is", null),
          db.from("customer_needs").select("slug").eq("is_active", true),
          db.from("public_brands").select("slug").not("slug", "is", null),
          db.from("public_content").select("kind,slug,last_substantive_update_at"),
          db.from("public_comparisons").select("slug").not("slug", "is", null),
        ]);
        for (const p of products.data ?? []) {
          if (p.slug) {
            routes.push(`/products/${p.slug}`);
            if (p.last_reviewed_at) {
              lastmod.set(`/products/${p.slug}`, new Date(p.last_reviewed_at));
            }
          }
        }
        for (const n of needs.data ?? []) {
          if (n.slug) routes.push(`/shop-by-need/${n.slug}`);
        }
        for (const b of brands.data ?? []) {
          if (b.slug) routes.push(`/brands/${b.slug}`);
        }
        for (const c of content.data ?? []) {
          const href = contentHref(c.kind, c.slug);
          if (href) {
            routes.push(href);
            if (c.last_substantive_update_at) {
              lastmod.set(href, new Date(c.last_substantive_update_at));
            }
          }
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
    lastModified: lastmod.get(path) ?? now,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path.startsWith("/products/") ? 0.8 : 0.6,
  }));
}
