import { describe, expect, it } from "vitest";
import { absoluteUrl, isIndexable, organizationJsonLd, pageMetadata } from "@/lib/seo";
import { siteConfig } from "@/config/site";

describe("seo helpers", () => {
  it("absoluteUrl builds canonical URLs", () => {
    expect(absoluteUrl("/dogs")).toBe(`${siteConfig.url}/dogs`);
    expect(absoluteUrl("dogs")).toBe(`${siteConfig.url}/dogs`);
  });

  it("pageMetadata includes canonical, OG and twitter", () => {
    const md = pageMetadata({
      title: "Test",
      description: "Desc",
      path: "/test",
    });
    expect(md.alternates?.canonical).toBe(`${siteConfig.url}/test`);
    expect(md.openGraph?.url).toBe(`${siteConfig.url}/test`);
    expect(md.twitter?.title).toBe("Test | Milo's Pet World");
  });

  it("noIndex forces robots noindex", () => {
    const md = pageMetadata({ title: "T", description: "D", path: "/x", noIndex: true });
    expect(md.robots).toEqual({ index: false, follow: true });
  });

  it("isIndexable is true outside Vercel preview/dev", () => {
    // VERCEL_ENV unset in test env → indexable
    expect(isIndexable()).toBe(true);
  });

  it("organizationJsonLd contains only confirmed details", () => {
    const ld = organizationJsonLd();
    expect(ld["@type"]).toBe("Organization");
    expect(ld.name).toBe(siteConfig.name);
    expect(ld.url).toBe(siteConfig.url);
    // No invented details
    expect(ld).not.toHaveProperty("address");
    expect(ld).not.toHaveProperty("telephone");
  });
});
