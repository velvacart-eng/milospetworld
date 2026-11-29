import { NextRequest, NextResponse } from "next/server";
import { createPrivilegedClient } from "@/lib/db/client";
import { resolveOutboundOffer } from "@/lib/affiliates/outbound";

export const dynamic = "force-dynamic";

/**
 * Affiliate outbound redirect (SPEC 07C.2).
 * GET /go/<offer_id>?src=<internal path>&cta=<placement>&direct=1
 *
 * Default behaviour: redirects to the /out/<offerId> interstitial, which
 * shows the visitor a thank-you page with free lead-magnet guides before
 * they continue to the merchant. The interstitial's continue button hits
 * this route with direct=1, which performs the tracked redirect.
 *
 * - Destination URL is resolved server-side and validated (HTTPS +
 *   merchant/network host allowlist). Callers can NEVER supply a
 *   destination — no open redirect.
 * - Only offers visible in public_product_offers (active, verified,
 *   eligible, published product) can resolve.
 * - Every completed outbound click is recorded in affiliate_click_events.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ offerId: string }> },
) {
  const { offerId } = await params;
  const fallback = NextResponse.redirect(new URL("/products", req.url), 302);

  const resolved = await resolveOutboundOffer(offerId);
  if (!resolved) return fallback;

  // Sanitized attribution params — internal paths only, no arbitrary text.
  const srcParam = req.nextUrl.searchParams.get("src");
  const sourcePage =
    srcParam && srcParam.startsWith("/") && !srcParam.startsWith("//") && srcParam.length < 200
      ? srcParam
      : null;
  const cta = req.nextUrl.searchParams.get("cta");
  const campaign = cta && /^[a-z0-9_-]{1,40}$/i.test(cta) ? cta : null;

  // Without direct=1, send the visitor through the /out interstitial first.
  if (req.nextUrl.searchParams.get("direct") !== "1") {
    const out = new URL(`/out/${offerId}`, req.url);
    if (sourcePage) out.searchParams.set("src", sourcePage);
    if (campaign) out.searchParams.set("cta", campaign);
    return NextResponse.redirect(out, 302);
  }

  const country = req.headers.get("x-vercel-ip-country")?.slice(0, 2) ?? null;

  try {
    const svc = createPrivilegedClient();
    await svc.from("affiliate_click_events").insert({
      offer_id: resolved.offerId,
      product_id: resolved.productId,
      merchant_id: resolved.merchantId,
      market_id: resolved.marketId,
      source_page: sourcePage,
      campaign,
      country,
    });
  } catch {
    // Analytics must never block the outbound click.
  }

  return NextResponse.redirect(resolved.destination, 302);
}
