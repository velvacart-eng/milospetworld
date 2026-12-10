import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { siteConfig } from "@/config/site";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = (((await headers()).get("host") ?? "").split(":")[0] ?? "").toLowerCase();
  const base = /^(shop|store)\./.test(host) ? `https://${host}` : siteConfig.url;
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/auth", "/cart", "/checkout", "/account", "/orders"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
