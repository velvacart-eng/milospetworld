/**
 * Market configuration (SPEC-02 §23). The US is the launch market.
 * UK/CA/AU are prepared but inactive — no regional pricing, currency
 * conversion or merchant availability is shown until real offer data
 * exists in the database.
 */
export type Market = {
  code: "US" | "UK" | "CA" | "AU";
  name: string;
  currency: "USD" | "GBP" | "CAD" | "AUD";
  locale: string;
  /** False until the market has verified merchant/affiliate coverage. */
  active: boolean;
};

export const markets: readonly Market[] = [
  { code: "US", name: "United States", currency: "USD", locale: "en-US", active: true },
  { code: "UK", name: "United Kingdom", currency: "GBP", locale: "en-GB", active: false },
  { code: "CA", name: "Canada", currency: "CAD", locale: "en-CA", active: false },
  { code: "AU", name: "Australia", currency: "AUD", locale: "en-AU", active: false },
] as const;

export const defaultMarket: Market = markets[0]!;

export function getMarket(code: string | undefined): Market {
  return markets.find((m) => m.code === code) ?? defaultMarket;
}

/** Markets safe to display in a selector — active ones only. */
export function activeMarkets(): Market[] {
  return markets.filter((m) => m.active);
}
