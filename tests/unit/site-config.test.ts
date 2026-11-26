import { describe, expect, it } from "vitest";
import { dogCategories, navSections, siteConfig } from "@/config/site";

describe("site config", () => {
  it("has the correct brand identity", () => {
    expect(siteConfig.name).toBe("Milo's Pet World");
    expect(siteConfig.tagline).toBe("Better Choices. Happier Pets.");
    expect(siteConfig.url).toMatch(/^https?:\/\//);
  });

  it("dog categories have unique slugs and valid hrefs", () => {
    const slugs = dogCategories.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const cat of dogCategories) {
      expect(cat.href).toBe(`/dogs/${cat.slug}`);
      expect(cat.name.length).toBeGreaterThan(0);
    }
  });

  it("nav contains no coming-soon routes", () => {
    const comingSoon = [
      "/products",
      "/shop-by-need",
      "/best",
      "/compare",
      "/guides",
      "/journal",
      "/tools",
    ];
    const hrefs = navSections.flatMap((s) => [
      s.href,
      ...(("children" in s ? s.children?.map((c) => c.href) : []) ?? []),
    ]);
    for (const href of hrefs) {
      expect(comingSoon).not.toContain(href);
    }
  });

  it("nav children point to real dog category routes", () => {
    const dogsNav = navSections.find((s) => s.label === "Dogs");
    expect(dogsNav).toBeDefined();
    const childHrefs = "children" in dogsNav! ? dogsNav.children!.map((c) => c.href) : [];
    for (const cat of dogCategories) {
      expect(childHrefs).toContain(cat.href);
    }
  });
});
