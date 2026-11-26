import { describe, expect, it } from "vitest";
import { getEnv, isSupabaseConfigured, requireServiceRoleKey } from "@/lib/env";
import { features, isFeatureEnabled } from "@/config/features";

describe("env validation", () => {
  it("builds successfully with no credentials", () => {
    expect(() => getEnv()).not.toThrow();
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("all commerce/AI features default to disabled", () => {
    for (const flag of [
      features.affiliateMonetization,
      features.dropshipping,
      features.checkout,
      features.customerAccounts,
      features.ai,
      features.workers,
    ]) {
      expect(flag()).toBe(false);
    }
    expect(isFeatureEnabled("checkout")).toBe(false);
  });

  it("requireServiceRoleKey throws a clear error when unset", () => {
    expect(() => requireServiceRoleKey()).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
  });
});
