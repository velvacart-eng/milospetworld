import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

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
  return staticRoutes.map((path) => ({
    url: `${siteConfig.url}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.6,
  }));
}
