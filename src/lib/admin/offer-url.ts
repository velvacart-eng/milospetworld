/**
 * Offer URL validation — affiliate/deep-link URLs must be HTTPS and resolve
 * to the merchant's own domain or a recognised affiliate-network tracking
 * host. Blocks typos, placeholder strings, and off-domain redirects before
 * they reach the database.
 */

// Recognised affiliate-network tracking hosts (ClickBank hoplinks, Impact/
// Sovrn/Partnerize-style redirect domains, etc.). Keep conservative — add a
// suffix only when a real program issues links on that host.
const AFFILIATE_HOST_SUFFIXES = [
  "hop.clickbank.net",
  "clickbank.net",
  "sjv.io",
  "anrdoezrs.net",
  "dpbolvw.net",
  "jdoqocy.com",
  "kqzyfj.com",
  "tkqlhce.com",
  "7eer.net",
  "evyy.net",
  "impact.com",
  "partnerize.com",
  "awin1.com",
  "cj.com",
];

export function offerUrlHost(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return null;
    // Normalise away a leading www. so amazon.com and www.amazon.com match.
    return u.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function offerUrlAllowed(host: string, merchantHost: string | null): boolean {
  if (merchantHost && (host === merchantHost || host.endsWith(`.${merchantHost}`))) {
    return true;
  }
  return AFFILIATE_HOST_SUFFIXES.some((s) => host === s || host.endsWith(`.${s}`));
}
