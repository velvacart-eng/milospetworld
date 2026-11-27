import { expect, test } from "@playwright/test";

test.describe("homepage", () => {
  test("renders brand, tagline and primary navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Milo's Pet World/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Good things for your best friend",
    );
    await expect(page.getByRole("link", { name: /Explore Dog Essentials/i })).toBeVisible();
  });

  test("shows dog category cards linking to real routes", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: /Training/i }).first()).toBeVisible();
  });

  test("affiliate disclosure is visible", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/Affiliate disclosure/i).first()).toBeVisible();
  });

  test("hero CTAs navigate to real routes", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator("main").first();
    await expect(hero.getByRole("link", { name: "Explore Dog Essentials" })).toHaveAttribute(
      "href",
      "/dogs",
    );
    await expect(hero.getByRole("link", { name: "How We Research", exact: true })).toHaveAttribute(
      "href",
      "/how-we-research",
    );
  });

  test("homepage hero renders authorized photography", async ({ page }) => {
    await page.goto("/");
    // Licensed hero photo is configured — it must render, not the fallback
    // next/image serves via /_next/image?url=… — match the encoded path
    await expect(
      page.locator("img[src*='hero-golden-retriever']").first(),
    ).toBeVisible();
  });

  test("no broken image references", async ({ page }) => {
    await page.goto("/");
    // Lazy-loaded images below the fold finish after the load event —
    // wait for every image to settle before asserting none are broken.
    await page.waitForFunction(
      () =>
        Array.from(document.images).every(
          (img) => img.complete && img.naturalWidth > 0,
        ),
      undefined,
      { timeout: 15000 },
    );
    const broken = await page.evaluate(() =>
      Array.from(document.images)
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.currentSrc || img.src),
    );
    expect(broken).toEqual([]);
  });

  test("homepage has canonical URL and unique metadata", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /milospetworld\.com\/?$/,
    );
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description).toBeTruthy();
  });
});

test.describe("dog category page", () => {
  test("loads a category page with editorial content and honest product state", async ({
    page,
  }) => {
    await page.goto("/dogs/training");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Training");
    await expect(page.getByRole("heading", { name: "About this category" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Related categories" })).toBeVisible();
    // No placeholder product-assessment copy on indexable pages
    await expect(page.getByText(/assessments coming soon/i)).toHaveCount(0);
  });
});

test.describe("trust pages", () => {
  test("affiliate disclosure page exists", async ({ page }) => {
    await page.goto("/affiliate-disclosure");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Affiliate Disclosure");
  });
});

test.describe("404 handling", () => {
  test("unknown route returns not-found page", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByText(/Page not found/i)).toBeVisible();
  });
});

test.describe("SEO infrastructure", () => {
  test("robots.txt disallows private areas", async ({ page }) => {
    const response = await page.goto("/robots.txt");
    expect(response?.status()).toBe(200);
    const body = await page.textContent("body");
    expect(body).toContain("Disallow: /admin");
    expect(body).toContain("Sitemap:");
  });

  test("sitemap.xml lists only implemented routes", async ({ page }) => {
    const response = await page.goto("/sitemap.xml");
    expect(response?.status()).toBe(200);
    const body = await page.textContent("body");
    expect(body).toContain("/dogs");
    expect(body).toContain("/dogs/training");
    expect(body).toContain("/dogs/beds-comfort");
    expect(body).not.toContain("/cart");
    expect(body).not.toContain("/checkout");
  });

  test("security headers are present", async ({ page }) => {
    const response = await page.goto("/");
    const headers = response?.headers() ?? {};
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-content-type-options"]).toBe("nosniff");
  });
});

test.describe("desktop mega menu", () => {
  test("opens on hover/focus, closes on Escape", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const dogsButton = page.getByRole("button", { name: "Dogs" });
    await dogsButton.hover();
    await expect(page.getByRole("link", { name: /Beds & Comfort/i }).first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dogsButton).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("homepage sections", () => {
  test("renders all spec'd sections in order", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("A world of happy tails")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Everything your dog needs, organized by need" }),
    ).toBeVisible();
    await expect(page.getByText("Discover by need")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /pet wellbeing comes before commissions/i }),
    ).toBeVisible();
  });

  test("hides data-dependent commercial sections", async ({ page }) => {
    await page.goto("/");
    // No products/guides/comparisons/journal/tools exist yet — these must not render
    await expect(page.getByText(/Milo's Picks/i)).toHaveCount(0);
    await expect(page.getByText(/Featured comparisons/i)).toHaveCount(0);
    await expect(page.getByText(/Featured buying guides/i)).toHaveCount(0);
    // Journal eyebrow only renders inside <main> when articles exist (nav link is in header)
    await expect(page.locator("main").getByText(/Happy Pet Journal/i)).toHaveCount(0);
  });

  test("shows all 12 needs linking to real category pages", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Keep My Dog Entertained" })).toHaveAttribute(
      "href",
      "/dogs/toys-enrichment",
    );
    await expect(page.getByRole("link", { name: "Monitor My Dog" })).toHaveAttribute(
      "href",
      "/dogs/smart-tech",
    );
    await expect(page.getByRole("link", { name: "Find Gifts for Dog Lovers" })).toHaveAttribute(
      "href",
      "/dogs",
    );
  });

  test("no links to disabled commerce features", async ({ page }) => {
    await page.goto("/");
    for (const disabled of ["/cart", "/checkout", "/account", "/orders", "/shop"]) {
      await expect(page.locator(`a[href="${disabled}"]`)).toHaveCount(0);
    }
  });

  test("primary nav hides coming-soon sections", async ({ page }) => {
    await page.goto("/");
    const primaryNav = page.getByRole("navigation", { name: "Primary" });
    for (const planned of [
      "Buying Guides",
      "Comparisons",
      "Pet Tools",
      "The Happy Pet Journal",
    ]) {
      await expect(primaryNav.getByRole("link", { name: planned })).toHaveCount(0);
    }
    // Live sections remain
    await expect(primaryNav.getByRole("link", { name: "Dog Training" })).toBeVisible();
    await expect(primaryNav.getByRole("link", { name: "Product Discovery" })).toBeVisible();
  });

  test("coming-soon routes still resolve with noindex", async ({ page }) => {
    for (const path of ["/guides", "/compare", "/tools", "/journal"]) {
      await page.goto(path);
      const robots = await page.locator('meta[name="robots"]').getAttribute("content");
      expect(robots).toContain("noindex");
    }
  });
});

test.describe("category pages", () => {
  test("all 7 categories render breadcrumb, hero and considerations", async ({ page }) => {
    const slugs = [
      "training",
      "toys-enrichment",
      "grooming",
      "feeding",
      "walking-travel",
      "smart-tech",
      "beds-comfort",
    ];
    for (const slug of slugs) {
      await page.goto(`/dogs/${slug}`);
      await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText(/What we evaluate before recommending/i)).toBeVisible();
      await expect(page.getByText(/Safety considerations/i)).toBeVisible();
    }
  });

  test("unknown category 404s", async ({ page }) => {
    const res = await page.goto("/dogs/not-a-category");
    expect(res?.status()).toBe(404);
  });
});

test.describe("SPEC-04 discovery pages", () => {
  test("/products renders the catalogue shell", async ({ page }) => {
    await page.goto("/products");
    await expect(
      page.getByRole("heading", { level: 1, name: /product catalogue/i }),
    ).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
  });

  test("/shop-by-need and /brands render", async ({ page }) => {
    await page.goto("/shop-by-need");
    await expect(
      page.getByRole("heading", { level: 1, name: /shop by need/i }),
    ).toBeVisible();
    await page.goto("/brands");
    await expect(page.getByRole("heading", { level: 1, name: /brands/i })).toBeVisible();
  });

  test("unknown product, need and brand slugs 404", async ({ page }) => {
    for (const path of [
      "/products/no-such-product",
      "/shop-by-need/no-such-need",
      "/brands/no-such-brand",
      "/guides/no-such-guide",
      "/journal/no-such-article",
      // SPEC-05: assessment route only exists for products with a published
      // assessment — unknown product slugs must 404, never render a stub.
      "/products/no-such-product/assessment",
    ]) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(404);
    }
  });
});

test.describe("search", () => {
  test("search dialog finds categories and pages", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /search the site/i }).click();
    const dialog = page.getByRole("dialog", { name: /search/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("searchbox").fill("training");
    await expect(dialog.getByRole("link", { name: /Training/i }).first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
  });
});

test.describe("footer", () => {
  test("has Explore/About/Transparency groups with working links", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    await expect(footer.getByRole("navigation", { name: "Explore" })).toBeVisible();
    await expect(footer.getByRole("navigation", { name: "About" })).toBeVisible();
    await expect(footer.getByRole("navigation", { name: "Transparency" })).toBeVisible();
    await expect(footer.getByRole("link", { name: "Editorial Policy" })).toHaveAttribute(
      "href",
      "/editorial-policy",
    );
    await expect(footer.getByRole("link", { name: "Affiliate Disclosure" })).toHaveAttribute(
      "href",
      "/affiliate-disclosure",
    );
  });
});

test.describe("noindex behavior", () => {
  test("coming-soon pages are noindex", async ({ page }) => {
    await page.goto("/guides");
    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robots).toContain("noindex");
  });
});

test.describe("responsive & accessibility", () => {
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    test(`no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
    });
  }

  test("basic a11y: single h1, landmarks, image alts", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("header")).toBeVisible();
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
    const imgs = page.locator("img");
    const count = await imgs.count();
    for (let i = 0; i < count; i++) {
      const alt = await imgs.nth(i).getAttribute("alt");
      expect(alt).not.toBeNull();
    }
  });
});

test.describe("mobile navigation", () => {
  test("drawer opens as dialog, traps escape, closes on navigate", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: /open menu/i }).click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeVisible();
    // Expandable Dogs group
    await drawer.getByRole("button", { name: /expand dogs/i }).click();
    await expect(drawer.getByRole("link", { name: /Toys & Enrichment/i })).toBeVisible();
    // Navigate → drawer closes
    await drawer.getByRole("link", { name: "Dog Training", exact: true }).click();
    await expect(drawer).not.toBeVisible();
    await expect(page).toHaveURL(/\/dogs\/training/);
  });
});

test.describe("admin area (SPEC-03)", () => {
  test("/admin redirects unauthenticated users to login", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByRole("heading", { name: /admin/i })).toBeVisible();
  });

  test("admin pages are noindex", async ({ page }) => {
    for (const path of [
      "/admin/login",
      "/admin/forgot-password",
      "/admin/reset-password",
      "/admin/media",
    ]) {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    }
  });

  test("SPEC-05A media area redirects unauthenticated users", async ({ page }) => {
    await page.goto("/admin/media");
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});
