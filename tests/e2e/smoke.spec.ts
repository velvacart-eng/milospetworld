import { expect, test } from "@playwright/test";

test.describe("homepage", () => {
  test("renders brand, tagline and primary navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Milo's Pet World/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Better choices for your dog",
    );
    await expect(page.getByRole("link", { name: /Explore dog categories/i })).toBeVisible();
  });

  test("shows dog category cards linking to real routes", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: /Training/i }).first()).toBeVisible();
  });

  test("affiliate disclosure is visible", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/Affiliate disclosure/i).first()).toBeVisible();
  });
});

test.describe("dog category page", () => {
  test("loads a category page with honest empty state", async ({ page }) => {
    await page.goto("/dogs/training");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Training");
    await expect(
      page.getByRole("heading", { name: /researching/i }),
    ).toBeVisible();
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

test.describe("mobile navigation", () => {
  test("mobile menu opens and shows categories", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: /open menu/i }).click();
    const mobileNav = page.getByRole("navigation", { name: "Mobile" });
    await expect(mobileNav).toBeVisible();
    await expect(
      mobileNav.getByRole("link", { name: /Toys & Enrichment/i }),
    ).toBeVisible();
  });
});
