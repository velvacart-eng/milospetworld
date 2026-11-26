import { getEnv } from "@/lib/env";

/**
 * Central feature flags. Every monetization/commerce capability ships disabled
 * and must be explicitly enabled per environment — never auto-enabled.
 */
export const features = {
  affiliateMonetization: () => getEnv().ENABLE_AFFILIATE_MONETIZATION ?? false,
  dropshipping: () => getEnv().ENABLE_DROPSHIPPING ?? false,
  checkout: () => getEnv().ENABLE_CHECKOUT ?? false,
  customerAccounts: () => getEnv().ENABLE_CUSTOMER_ACCOUNTS ?? false,
  ai: () => getEnv().AI_ENABLED ?? false,
  workers: () => getEnv().WORKER_ENABLED ?? false,
} as const;

export function isFeatureEnabled(name: keyof typeof features): boolean {
  return features[name]();
}
