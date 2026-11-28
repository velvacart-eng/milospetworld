import { getAdminSession } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";

export const dynamic = "force-dynamic";

/** CSV export of all product offers — offers.manage / affiliates.manage only. */
export async function GET() {
  const session = await getAdminSession();
  if (!session) return new Response("Unauthorized", { status: 401 });

  const db = await createDbClient();
  if (!db) return new Response("Database not configured", { status: 500 });
  const perms = await getPermissions(db);
  if (!perms.has("offers.manage") && !perms.has("affiliates.manage")) {
    return new Response("Forbidden", { status: 403 });
  }

  const [offersRes, productsRes, merchantsRes, marketsRes, programsRes] = await Promise.all([
    db.from("product_offers").select("id,product_id,merchant_id,program_id,market_id,offer_status,price_amount_minor,price_currency,affiliate_url,deep_link_url,last_verified_at,is_affiliate_eligible"),
    db.from("products").select("id,slug"),
    db.from("merchants").select("id,slug"),
    db.from("markets").select("id,code"),
    db.from("affiliate_programs").select("id,key"),
  ]);
  const productSlug = new Map((productsRes.data ?? []).map((p) => [p.id, p.slug]));
  const merchantSlug = new Map((merchantsRes.data ?? []).map((m) => [m.id, m.slug]));
  const marketCode = new Map((marketsRes.data ?? []).map((m) => [m.id, m.code]));
  const programKey = new Map((programsRes.data ?? []).map((p) => [p.id, p.key]));

  const esc = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = [
    "offer_id", "product_slug", "merchant", "program", "market",
    "offer_status", "price_amount_minor", "price_currency",
    "affiliate_url", "deep_link_url", "is_affiliate_eligible", "last_verified_at",
  ];
  const rows = (offersRes.data ?? []).map((o) => [
    o.id,
    productSlug.get(o.product_id) ?? o.product_id,
    merchantSlug.get(o.merchant_id) ?? "",
    o.program_id ? (programKey.get(o.program_id) ?? "") : "",
    marketCode.get(o.market_id) ?? "",
    o.offer_status,
    o.price_amount_minor ?? "",
    o.price_currency ?? "",
    o.affiliate_url ?? "",
    o.deep_link_url ?? "",
    o.is_affiliate_eligible ? "true" : "false",
    o.last_verified_at ?? "",
  ].map(esc).join(","));

  const csv = [header.join(","), ...rows].join("\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="product-offers.csv"',
    },
  });
}
