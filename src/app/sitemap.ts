import type { MetadataRoute } from "next";
import { dogCategories, siteConfig } from "@/config/site";

const staticRoutes = [
  "",
  "/dogs",
  "/about",
  "/meet-milo",
  "/editorial-policy",
  "/how-we-research",
  "/affiliate-disclosure",
  "/contact",
  "/privacy-policy",
  "/terms",
  "/cookie-policy",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [...staticRoutes, ...dogCategories.map((c) => c.href)];
  return routes.map((path) => ({
    url: `${siteConfig.url}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.6,
  }));
}
