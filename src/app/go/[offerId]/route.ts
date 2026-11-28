import { NextRequest, NextResponse } from "next/server";
import { createPublicDbClient, createPrivilegedClient } from "@/lib/db/client";
import { offerUrlAllowed, offerUrlHost } from "@/lib/admin/offer-url";

export const dynamic = "force-dynamic";

/**
 * Affiliate outbound redirect (SPEC 07C.2).
 * GET /go/<offer_id>?src=<internal path>&cta=<placement>
 *
 * - Destination URL is resolved server-side from public_product_offers —
 *   the only public projection of eligible offers. Callers can NEVER supply
 *   a destination, so this route cannot become an open redirect.
 * - Only http(s) destinations are followed.
 * - Every click is recorded in affiliate_click_events via the service role
 *   (RLS intentionally has no client insert policy).
 * - No personal data collected: source page, CTA placement, campaign tag,
 *   country header and timestamp only.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ offerId: string }> },
) {
  const { offerId } = await params;
  const fallback = NextResponse.redirect(new URL("/products", req.url), 302);

  const db = createPublicDbClient();
  if (!db) return fallback;

  const { data: offer } = await db
    .from("public_product_offers")
    .select("id,product_id,merchant_id,market_id,affiliate_url")
    .eq("id", offerId)
    .maybeSingle();

  const raw = offer?.affiliate_url;
  if (!offer || !raw) return fallback;

  let dest: URL;
  try {
    dest = new URL(raw);
  } catch {
    return fallback;
  }
  // Active affiliate destinations must be HTTPS — no plaintext redirects.
  if (dest.protocol !== "https:") return fallback;

  // Host allowlist at resolution time: the destination must live on the
  // merchant's own domain or a recognised affiliate-network host. The
  // merchant website is not in the public projection, so this one field is
  // read via the service role (read-only; never exposed to the client).
  const svc = createPrivilegedClient();
  if (!svc || !offer.merchant_id) return fallback;
  const { data: merchant } = await svc
    .from("merchants")
    .select("website_url")
    .eq("id", offer.merchant_id)
    .maybeSingle();
  const merchantHost = offerUrlHost(merchant?.website_url);
  const destHost = offerUrlHost(dest.toString());
  if (!destHost || !offerUrlAllowed(destHost, merchantHost)) return fallback;

  // Sanitized attribution params — internal paths only, no arbitrary text.
  const srcParam = req.nextUrl.searchParams.get("src");
  const sourcePage =
    srcParam && srcParam.startsWith("/") && !srcParam.startsWith("//") && srcParam.length < 200
      ? srcParam
      : null;
  const cta = req.nextUrl.searchParams.get("cta");
  const campaign = cta && /^[a-z0-9_-]{1,40}$/i.test(cta) ? cta : null;
  const country = req.headers.get("x-vercel-ip-country")?.slice(0, 2) ?? null;

  try {
    await svc.from("affiliate_click_events").insert({
      offer_id: offer.id,
      product_id: offer.product_id,
      merchant_id: offer.merchant_id,
      market_id: offer.market_id,
      source_page: sourcePage,
      campaign,
      country,
    });
  } catch {
    // Analytics must never block the outbound click.
  }

  return NextResponse.redirect(dest.toString(), 302);
}
