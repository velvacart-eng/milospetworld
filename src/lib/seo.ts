import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

/**
 * Indexing is environment-aware: preview/staging deployments are never
 * indexable. Only production (VERCEL_ENV=production or local default) indexes.
 */
export function isIndexable(): boolean {
  const vercelEnv = process.env.VERCEL_ENV;
  if (vercelEnv === "preview" || vercelEnv === "development") return false;
  return true;
}

/** SERP budgets: ~60 visible chars for titles, ~160 for descriptions.
 *  Clamp at a word boundary; the layout adds " | <site name>" to titles. */
export function clampTitle(title: string, max = 50): string {
  const t = title.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max).replace(/\s+\S*$/, "").replace(/[\s,:;|&–—-]+$/, "")}`;
}

export function clampDesc(desc: string, max = 160): string {
  const d = desc.replace(/\s+/g, " ").trim();
  if (d.length <= max) return d;
  return `${d.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

/** Builds page metadata with title template, canonical, OG and Twitter cards. */
export function pageMetadata({
  title,
  description,
  path,
  noIndex = false,
}: {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
}): Metadata {
  const indexable = isIndexable() && !noIndex;
  title = clampTitle(title);
  description = clampDesc(description);
  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(path) },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: {
      title: `${title} | ${siteConfig.name}`,
      description,
      url: absoluteUrl(path),
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${siteConfig.name}`,
      description,
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function absoluteUrl(path: string): string {
  return `${siteConfig.url}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Organization structured data — ONLY confirmed business details.
 * No invented addresses, phone numbers or legal entity names.
 */
export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    url: siteConfig.url,
    slogan: siteConfig.tagline,
    logo: `${siteConfig.url}/brand/favicon.svg`,
    // public contact — matches the /contact page so the entity resolves
    // consistently across citations (sameAs stays empty until real socials exist)
    contactPoint: {
      "@type": "ContactPoint",
      email: "hello@milospetworld.com",
      contactType: "customer service",
    },
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteConfig.url}/products?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}
