import "server-only";
import { createPublicDbClient, createPrivilegedClient } from "@/lib/db/client";
import { offerUrlAllowed, offerUrlHost } from "@/lib/admin/offer-url";

export interface ResolvedOutbound {
  offerId: string;
  productId: string | null;
  merchantId: string | null;
  marketId: string | null;
  merchantName: string | null;
  destination: string;
  destinationHost: string;
}

/**
 * Resolves an affiliate offer to its validated HTTPS destination.
 * Shared by /go/[offerId] (click tracking + redirect) and /out/[offerId]
 * (pre-click interstitial). Returns null for any inactive, expired,
 * unpublished or non-allowlisted offer — callers must not redirect.
 */
export async function resolveOutboundOffer(offerId: string): Promise<ResolvedOutbound | null> {
  const db = createPublicDbClient();
  if (!db) return null;

  const { data: offer } = await db
    .from("public_product_offers")
    .select("id,product_id,merchant_id,market_id,affiliate_url,merchant_name")
    .eq("id", offerId)
    .maybeSingle();

  const raw = offer?.affiliate_url;
  if (!offer || !raw) return null;

  let dest: URL;
  try {
    dest = new URL(raw);
  } catch {
    return null;
  }
  if (dest.protocol !== "https:") return null;

  const svc = createPrivilegedClient();
  if (!svc || !offer.merchant_id) return null;
  const { data: merchant } = await svc
    .from("merchants")
    .select("website_url")
    .eq("id", offer.merchant_id)
    .maybeSingle();
  const merchantHost = offerUrlHost(merchant?.website_url);
  const destHost = offerUrlHost(dest.toString());
  if (!destHost || !offerUrlAllowed(destHost, merchantHost)) return null;

  return {
    offerId,
    productId: offer.product_id,
    merchantId: offer.merchant_id,
    marketId: offer.market_id,
    merchantName: offer.merchant_name ?? null,
    destination: dest.toString(),
    destinationHost: destHost,
  };
}
