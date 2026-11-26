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
});

test.describe("dog category page", () => {
  test("loads a category page with honest empty state", async ({ page }) => {
    await page.goto("/dogs/training");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Training");
    await expect(page.getByRole("heading", { name: /researching/i })).toBeVisible();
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
