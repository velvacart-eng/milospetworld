import { describe, it, expect } from "vitest";
import { offerUrlHost, offerUrlAllowed } from "@/lib/admin/offer-url";

describe("offer URL host extraction", () => {
  it("accepts https URLs and returns lowercase hostname", () => {
    expect(offerUrlHost("https://BrainTraining4Dogs.com/checkout")).toBe("braintraining4dogs.com");
    expect(offerUrlHost("https://secure.example.com/path?q=1")).toBe("secure.example.com");
  });

  it("rejects non-https schemes", () => {
    expect(offerUrlHost("http://example.com")).toBeNull();
    expect(offerUrlHost("javascript:alert(1)")).toBeNull();
    expect(offerUrlHost("ftp://example.com")).toBeNull();
  });

  it("rejects malformed or empty values", () => {
    expect(offerUrlHost("not a url")).toBeNull();
    expect(offerUrlHost("")).toBeNull();
    expect(offerUrlHost(null)).toBeNull();
    expect(offerUrlHost("   ")).toBeNull();
  });
});

describe("offer URL allowlist", () => {
  it("allows the merchant's own domain and subdomains", () => {
    expect(offerUrlAllowed("braintraining4dogs.com", "braintraining4dogs.com")).toBe(true);
    expect(offerUrlAllowed("secure.braintraining4dogs.com", "braintraining4dogs.com")).toBe(true);
    expect(offerUrlAllowed("shop.kongcompany.com", "kongcompany.com")).toBe(true);
  });

  it("allows recognised affiliate-network hosts", () => {
    expect(offerUrlAllowed("vendor.hop.clickbank.net", "braintraining4dogs.com")).toBe(true);
    expect(offerUrlAllowed("pub.searchiq.co", "example.com")).toBe(false); // not listed
    expect(offerUrlAllowed("tracking.impact.com", null)).toBe(true);
    expect(offerUrlAllowed("go.sjv.io", null)).toBe(true);
  });

  it("rejects unrelated hosts", () => {
    expect(offerUrlAllowed("evil-example.com", "braintraining4dogs.com")).toBe(false);
    expect(offerUrlAllowed("braintraining4dogs.com.evil.com", "braintraining4dogs.com")).toBe(false);
    expect(offerUrlAllowed("random-shop.net", null)).toBe(false);
  });

  it("handles missing merchant host — only affiliate hosts pass", () => {
    expect(offerUrlAllowed("hop.clickbank.net", null)).toBe(true);
    expect(offerUrlAllowed("merchant.com", null)).toBe(false);
  });
});
