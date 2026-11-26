import { describe, expect, it } from "vitest";
import { paginationSchema, safeRedirectPath, slugSchema } from "@/lib/validation/schemas";

describe("slugSchema", () => {
  it("accepts kebab-case slugs", () => {
    expect(slugSchema.safeParse("dog-harnesses").success).toBe(true);
  });
  it("rejects invalid slugs", () => {
    for (const bad of ["", "UPPER", "has space", "-lead", "trail-", "under_score"]) {
      expect(slugSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe("paginationSchema", () => {
  it("coerces and defaults", () => {
    expect(paginationSchema.parse({})).toEqual({ page: 1, perPage: 24 });
    expect(paginationSchema.parse({ page: "3", perPage: "10" })).toEqual({
      page: 3,
      perPage: 10,
    });
  });
  it("rejects out-of-range values", () => {
    expect(paginationSchema.safeParse({ page: 0 }).success).toBe(false);
    expect(paginationSchema.safeParse({ perPage: 500 }).success).toBe(false);
  });
});

describe("safeRedirectPath", () => {
  it("allows same-site paths", () => {
    expect(safeRedirectPath("/products/harness")).toBe("/products/harness");
    expect(safeRedirectPath("/auth/callback?next=/dogs")).toBe("/auth/callback?next=/dogs");
  });
  it("rejects open redirects", () => {
    for (const bad of [
      "https://evil.com",
      "//evil.com",
      "javascript:alert(1)",
      "\\\\evil.com",
      "relative/path",
      "",
      null,
      undefined,
    ]) {
      expect(safeRedirectPath(bad)).toBe("/");
    }
  });
  it("supports custom fallback", () => {
    expect(safeRedirectPath("https://evil.com", "/login")).toBe("/login");
  });
});
