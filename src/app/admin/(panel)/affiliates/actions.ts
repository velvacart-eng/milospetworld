"use server";

import { revalidatePath } from "next/cache";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { offerUrlAllowed, offerUrlHost } from "@/lib/admin/offer-url";

export interface AffiliateActionState {
  error?: string;
  message?: string;
  results?: { row: string; ok: boolean; message: string }[];
}

const MANAGE_PERMS = ["offers.manage", "affiliates.manage"];

async function ctx() {
  const db = await createDbClient();
  if (!db) return { db: null, error: "Database is not configured.", perms: new Set<string>() } as const;
  const perms = await getPermissions(db);
  return { db, error: null, perms } as const;
}

function revalidateAffiliate() {
  revalidatePath("/admin/affiliates");
  revalidatePath("/admin/review");
}

/**
 * Quick-edit one offer's affiliate link fields from the affiliates
 * workspace. Full offer editing (price, programs, variants) stays in the
 * product editor — this covers the common "paste the affiliate URL" task.
 */
export async function updateOfferLinkAction(
  _prev: AffiliateActionState,
  formData: FormData,
): Promise<AffiliateActionState> {
  const { db, error, perms } = await ctx();
  if (!db) return { error };
  if (!MANAGE_PERMS.some((p) => perms.has(p))) {
    return { error: "Missing permission: offers.manage or affiliates.manage" };
  }

  const offerId = String(formData.get("offer_id") ?? "");
  const affiliateUrl = String(formData.get("affiliate_url") ?? "").trim();
  const deepLinkUrl = String(formData.get("deep_link_url") ?? "").trim();
  const isEligible = formData.get("is_affiliate_eligible") === "on";
  const lastVerified = String(formData.get("last_verified_at") ?? "").trim();
  if (!offerId) return { error: "Missing offer id." };

  // Same URL policy as the product editor: HTTPS + merchant domain or a
  // recognised affiliate-network host.
  const { data: offer } = await db.from("product_offers")
    .select("id,merchant_id,merchants(website_url)").eq("id", offerId).maybeSingle();
  if (!offer) return { error: "Offer not found." };
  const merchantHost = offerUrlHost(
    (offer.merchants as { website_url?: string | null } | null)?.website_url,
  );
  for (const [label, raw] of [["Affiliate URL", affiliateUrl], ["Deep link URL", deepLinkUrl]] as const) {
    if (!raw) continue;
    const host = offerUrlHost(raw);
    if (!host) return { error: `${label} must be a valid https:// URL.` };
    if (!offerUrlAllowed(host, merchantHost)) {
      return { error: `${label} host "${host}" is not the merchant domain or a recognised affiliate-network host.` };
    }
  }

  const payload: {
    affiliate_url: string | null;
    deep_link_url: string | null;
    is_affiliate_eligible: boolean;
    last_verified_at?: string;
  } = {
    affiliate_url: affiliateUrl || null,
    deep_link_url: deepLinkUrl || null,
    is_affiliate_eligible: isEligible,
  };
  if (lastVerified) payload.last_verified_at = new Date(`${lastVerified}T00:00:00Z`).toISOString();

  const { error: upErr } = await db.from("product_offers").update(payload).eq("id", offerId);
  if (upErr) return { error: upErr.message };
  revalidateAffiliate();
  return { message: "Offer link updated." };
}

/**
 * CSV import for product offers. Columns (header row required):
 *   product_slug, merchant, market, price_amount_minor, price_currency,
 *   affiliate_url, offer_status, is_affiliate_eligible
 *
 * - product_slug: exact product slug
 * - merchant: merchant slug or name (case-insensitive)
 * - market: market code (default US)
 * - price_amount_minor / price_currency: optional verified price
 * - affiliate_url: optional https URL (validated against merchant/network hosts)
 * - offer_status: draft|active|paused|expired|rejected (default draft)
 * - is_affiliate_eligible: true|false (default false)
 *
 * Existing offer for the same product+merchant+market is updated; otherwise
 * a new offer is inserted. Fields must not contain commas.
 */
export async function importOffersCsvAction(
  _prev: AffiliateActionState,
  formData: FormData,
): Promise<AffiliateActionState> {
  const { db, error, perms } = await ctx();
  if (!db) return { error };
  if (!MANAGE_PERMS.some((p) => perms.has(p))) {
    return { error: "Missing permission: offers.manage or affiliates.manage" };
  }

  const csv = String(formData.get("csv") ?? "");
  const lines = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return { error: "CSV needs a header row and at least one data row." };

  const header = (lines[0] ?? "").split(",").map((h) => h.trim().toLowerCase());
  const col = (name: string) => header.indexOf(name);
  const need = ["product_slug", "merchant"];
  for (const n of need) {
    if (col(n) === -1) return { error: `CSV is missing required column "${n}".` };
  }

  const [productsRes, merchantsRes, marketsRes, programsRes, existingRes] = await Promise.all([
    db.from("products").select("id,slug"),
    db.from("merchants").select("id,slug,name,website_url"),
    db.from("markets").select("id,code"),
    db.from("affiliate_programs").select("id,merchant_id,key,name"),
    db.from("product_offers").select("id,product_id,merchant_id,market_id,variant_id,offer_status"),
  ]);
  const products = productsRes.data ?? [];
  const merchants = merchantsRes.data ?? [];
  const markets = marketsRes.data ?? [];
  const programs = programsRes.data ?? [];
  const existing = existingRes.data ?? [];

  const productBySlug = new Map(products.map((p) => [p.slug, p.id]));
  const merchantByKey = new Map<string, (typeof merchants)[number]>();
  for (const m of merchants) {
    merchantByKey.set(m.slug.toLowerCase(), m);
    merchantByKey.set(m.name.toLowerCase(), m);
  }
  const marketByCode = new Map(markets.map((m) => [m.code.toUpperCase(), m.id]));
  const usMarket = marketByCode.get("US");
  const programByMerchant = new Map<string, string>();
  for (const p of programs) {
    if (p.merchant_id && !programByMerchant.has(p.merchant_id)) programByMerchant.set(p.merchant_id, p.id);
  }
  const offerKey = (pid: string, mid: string, mkid: string) => `${pid}|${mid}|${mkid}|`;
  const existingByKey = new Map(existing.map((o) => [offerKey(o.product_id, o.merchant_id, o.market_id), o]));

  const results: { row: string; ok: boolean; message: string }[] = [];
  const VALID_STATUS = new Set(["draft", "active", "paused", "expired", "rejected"]);

  for (let i = 1; i < lines.length; i++) {
    const rowLabel = `row ${i + 1}`;
    const cells = (lines[i] ?? "").split(",").map((c) => c.trim());
    const get = (name: string) => {
      const idx = col(name);
      return idx === -1 ? "" : (cells[idx] ?? "");
    };
    try {
      const slug = get("product_slug");
      const productId = productBySlug.get(slug);
      if (!productId) throw new Error(`unknown product_slug "${slug}"`);

      const merchantKey = get("merchant").toLowerCase();
      const merchant = merchantByKey.get(merchantKey);
      if (!merchant) throw new Error(`unknown merchant "${get("merchant")}"`);

      const marketCode = (get("market") || "US").toUpperCase();
      const marketId = marketByCode.get(marketCode) ?? usMarket;
      if (!marketId) throw new Error(`unknown market "${marketCode}"`);

      const affiliateUrl = get("affiliate_url");
      if (affiliateUrl) {
        const host = offerUrlHost(affiliateUrl);
        if (!host) throw new Error("affiliate_url must be a valid https:// URL");
        if (!offerUrlAllowed(host, offerUrlHost(merchant.website_url))) {
          throw new Error(`affiliate_url host "${host}" not allowed for ${merchant.name}`);
        }
      }

      const status = (get("offer_status") || "draft").toLowerCase();
      if (!VALID_STATUS.has(status)) throw new Error(`invalid offer_status "${status}"`);

      const priceMinor = get("price_amount_minor");
      const priceCurrency = (get("price_currency") || "USD").toUpperCase();
      if (priceMinor && !/^\d+$/.test(priceMinor)) throw new Error("price_amount_minor must be an integer");
      if (!/^[A-Z]{3}$/.test(priceCurrency)) throw new Error("price_currency must be a 3-letter code");

      // offer_status is function-controlled (column grant excludes it) —
      // applied via set_offer_status RPC after the row save.
      const payload: {
        affiliate_url: string | null;
        is_affiliate_eligible: boolean;
        program_id: string | null;
        last_verified_at: string | null;
        price_amount_minor?: number;
        price_currency?: string;
        price_display_eligibility?: "allowed" | "prohibited" | "conditional" | "unknown";
      } = {
        affiliate_url: affiliateUrl || null,
        is_affiliate_eligible: ["true", "1", "yes"].includes(get("is_affiliate_eligible").toLowerCase()),
        program_id: programByMerchant.get(merchant.id) ?? null,
        last_verified_at: affiliateUrl ? new Date().toISOString() : null,
      };
      if (priceMinor) {
        payload.price_amount_minor = Number(priceMinor);
        payload.price_currency = priceCurrency;
        payload.price_display_eligibility = "unknown";
      }

      const key = offerKey(productId, merchant.id, marketId);
      const existingOffer = existingByKey.get(key);
      // price_currency is NOT NULL — inserts always carry a value.
      const insertPayload = { price_currency: priceCurrency, price_display_eligibility: "unknown" as const, availability: "unknown" as const, ...payload };
      const saveQuery = existingOffer
        ? db.from("product_offers").update(payload).eq("id", existingOffer.id).select("id").single()
        : db.from("product_offers").insert({
            product_id: productId,
            merchant_id: merchant.id,
            market_id: marketId,
            variant_id: null,
            ...insertPayload,
          }).select("id").single();
      const { data: saved, error: saveErr } = await saveQuery;
      if (saveErr) throw new Error(saveErr.message);
      const offerId = saved?.id ?? existingOffer?.id ?? null;
      const currentStatus = existingOffer?.offer_status ?? "draft";
      if (offerId && status !== currentStatus) {
        const { error: rpcErr } = await db.rpc("set_offer_status" as never, {
          p_offer_id: offerId,
          p_status: status,
        } as never);
        if (rpcErr) throw new Error(`offer saved but status change failed: ${rpcErr.message}`);
      }
      results.push({ row: rowLabel, ok: true, message: `${slug} ← ${merchant.name}` });
    } catch (e) {
      results.push({ row: rowLabel, ok: false, message: e instanceof Error ? e.message : "failed" });
    }
  }

  revalidateAffiliate();
  const ok = results.filter((r) => r.ok).length;
  return {
    message: `Import complete: ${ok}/${results.length} rows applied.`,
    results,
  };
}
