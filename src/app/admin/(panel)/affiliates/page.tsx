import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { PageHeader, DataTable, Td, StatusBadge, AdminSection } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { CsvImport, OfferLinkForm, OfferStatusForm } from "./offer-tools";

export const dynamic = "force-dynamic";

export default async function AdminAffiliatesPage() {
  await requireAdminArea("/admin/affiliates");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  const canManage = perms.has("affiliates.manage") || perms.has("offers.manage");
  const canApprove = perms.has("affiliates.approve");
  const canAnalytics = perms.has("analytics.read");

  const [networksRes, merchantsRes, programsRes, marketsRes, offersRes, productsRes] = await Promise.all([
    db.from("affiliate_networks").select("*").order("name"),
    db.from("merchants").select("*").order("name"),
    db.from("affiliate_programs").select("*").order("name"),
    db.from("markets").select("id, code, name"),
    db.from("product_offers")
      .select("id,product_id,merchant_id,program_id,market_id,offer_status,price_amount_minor,price_currency,affiliate_url,deep_link_url,last_verified_at,is_affiliate_eligible,products(slug,name,lifecycle_status),merchants(name,slug),markets(code),affiliate_programs(name)")
      .order("created_at", { ascending: false }),
    db.from("products").select("id,slug,name,lifecycle_status").eq("lifecycle_status", "active").order("name"),
  ]);

  const networks = networksRes.data ?? [];
  const merchants = merchantsRes.data ?? [];
  const programs = programsRes.data ?? [];
  const marketList = marketsRes.data ?? [];

  const networkName = new Map(networks.map((n) => [n.id, n.name]));
  const merchantName = new Map(merchants.map((m) => [m.id, m.name]));
  const marketName = new Map(marketList.map((m) => [m.id, m.code]));

  // Program → market eligibility.
  const { data: programMarkets } = await db
    .from("affiliate_program_markets")
    .select("program_id, market_id, is_active");
  const marketsByProgram = new Map<string, string[]>();
  for (const pm of programMarkets ?? []) {
    if (!pm.is_active) continue;
    const list = marketsByProgram.get(pm.program_id) ?? [];
    list.push(pm.market_id);
    marketsByProgram.set(pm.program_id, list);
  }

  // Offer counts per program for context.
  const { data: offerCounts } = await db
    .from("product_offers")
    .select("program_id")
    .not("program_id", "is", null);
  const offersByProgram = new Map<string, number>();
  for (const o of offerCounts ?? []) {
    if (o.program_id) offersByProgram.set(o.program_id, (offersByProgram.get(o.program_id) ?? 0) + 1);
  }

  const offers = offersRes.data ?? [];
  const activeProducts = productsRes.data ?? [];
  const linkedProductIds = new Set(
    offers.filter((o) => o.affiliate_url).map((o) => o.product_id),
  );
  const missingLinks = activeProducts.filter((p) => !linkedProductIds.has(p.id));

  return (
    <div>
      <PageHeader
        title="Affiliates"
        description="Central offer management: paste affiliate URLs, set prices and statuses, import/export CSV. Public clicks route through the tracked /go/ redirect — no open redirects."
        breadcrumbs={[{ label: "Workspaces" }]}
      />

      {!canManage && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Read-only access — affiliate management permissions required for edits.
        </p>
      )}

      {/* ---- Product offers workspace ---- */}
      <AdminSection
        title={`Product offers (${offers.length})`}
        description="Every merchant offer across the catalogue. Paste affiliate URLs inline — they must be HTTPS on the merchant domain or a recognised affiliate network (ClickBank, Impact, Awin, CJ, etc.). Active + eligible offers serve tracked /go/ redirects."
      >
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {canManage && (
            <>
              <a
                href="/admin/affiliates/export"
                className="rounded-md border border-charcoal/20 px-3 py-1.5 text-xs font-semibold text-charcoal hover:bg-soft-green/50"
              >
                Export CSV
              </a>
              <span className="text-xs text-charcoal/50">Import format: product_slug, merchant, market, price_amount_minor, price_currency, affiliate_url, offer_status, is_affiliate_eligible</span>
            </>
          )}
        </div>
        {canManage && (
          <div className="mb-4 rounded-xl border border-border bg-white p-4">
            <p className="mb-2 text-sm font-bold text-charcoal">Bulk CSV import</p>
            <CsvImport />
          </div>
        )}
        <DataTable
          head={["Product", "Merchant", "Program", "Market", "Price", "Status", "Affiliate URL", "Verified", "Actions"]}
          empty="No offers yet — add them per product or import a CSV above."
        >
          {offers.map((o) => {
            const product = o.products as { slug?: string; name?: string; lifecycle_status?: string } | null;
            const merchant = o.merchants as { name?: string; slug?: string } | null;
            const program = o.affiliate_programs as { name?: string } | null;
            const market = o.markets as { code?: string } | null;
            return (
              <tr key={o.id} className="align-top">
                <Td>
                  <p className="font-semibold text-charcoal">{product?.name ?? "—"}</p>
                  <p className="font-mono text-xs text-charcoal/50">{product?.slug}</p>
                </Td>
                <Td className="text-xs">{merchant?.name ?? "—"}</Td>
                <Td className="text-xs">{program?.name ?? "—"}</Td>
                <Td className="text-xs">{market?.code ?? "—"}</Td>
                <Td className="text-xs">
                  {o.price_amount_minor != null
                    ? `${(o.price_amount_minor / 100).toFixed(2)} ${o.price_currency}`
                    : "—"}
                </Td>
                <Td><StatusBadge status={o.offer_status} /></Td>
                <Td>
                  {o.affiliate_url ? (
                    <span className="flex items-center gap-1.5">
                      {o.is_affiliate_eligible ? (
                        <Badge variant="soft">tracked</Badge>
                      ) : (
                        <Badge variant="outline">direct</Badge>
                      )}
                      <span className="max-w-40 truncate font-mono text-xs text-charcoal/60" title={o.affiliate_url}>
                        {(() => { try { return new URL(o.affiliate_url).hostname; } catch { return "invalid URL"; } })()}
                      </span>
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-amber-700">missing</span>
                  )}
                </Td>
                <Td className="text-xs">{o.last_verified_at ? new Date(o.last_verified_at).toLocaleDateString() : "—"}</Td>
                <Td>
                  <div className="flex flex-col gap-1.5">
                    {canManage && (
                      <OfferLinkForm
                        offerId={o.id}
                        affiliateUrl={o.affiliate_url}
                        deepLinkUrl={o.deep_link_url}
                        eligible={o.is_affiliate_eligible}
                        lastVerified={o.last_verified_at}
                      />
                    )}
                    {canManage && product?.slug && (
                      <OfferStatusForm offerId={o.id} productId={o.product_id} current={o.offer_status} />
                    )}
                    {product?.slug && (
                      <Link
                        href={`/admin/products/${o.product_id}?tab=offers`}
                        className="text-xs text-charcoal/60 hover:underline"
                      >
                        Full editor →
                      </Link>
                    )}
                  </div>
                </Td>
              </tr>
            );
          })}
        </DataTable>
      </AdminSection>

      {missingLinks.length > 0 && (
        <AdminSection
          title={`Published products missing affiliate links (${missingLinks.length})`}
          description="These live products have no offer with an affiliate URL — they show honest 'no deal' states publicly. Add URLs via CSV import or the product editor."
        >
          <DataTable head={["Product", "Slug", "Actions"]} empty="All published products have affiliate links.">
            {missingLinks.map((p) => (
              <tr key={p.id}>
                <Td className="font-semibold">{p.name}</Td>
                <Td className="font-mono text-xs">{p.slug}</Td>
                <Td>
                  <Link href={`/admin/products/${p.id}?tab=offers`} className="text-xs font-semibold text-primary hover:underline">
                    Add offer →
                  </Link>
                </Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>
      )}

      <AdminSection title="Networks" description="Affiliate networks.">
        <DataTable head={["Name", "Key", "Type", "Status"]} empty="No networks.">
          {networks.map((n) => (
            <tr key={n.id}>
              <Td className="font-medium">{n.name}</Td>
              <Td className="font-mono text-xs">{n.key}</Td>
              <Td className="text-xs">{n.network_type}</Td>
              <Td><StatusBadge status={n.status} /></Td>
            </tr>
          ))}
        </DataTable>
      </AdminSection>

      <div className="mt-6">
        <AdminSection title="Merchants" description="Merchant partners.">
          <DataTable head={["Name", "Slug", "Website", "Status"]} empty="No merchants.">
            {merchants.map((m) => (
              <tr key={m.id}>
                <Td className="font-medium">{m.name}</Td>
                <Td className="font-mono text-xs">{m.slug}</Td>
                <Td className="max-w-44 truncate text-xs">{m.website_url ?? "—"}</Td>
                <Td><StatusBadge status={m.status} /></Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection title="Programs" description="Affiliate programs with approval and market eligibility.">
          <DataTable
            head={["Name", "Network", "Merchant", "Status", "Partner", "Markets", "Offers", "Terms verified"]}
            empty="No programs."
          >
            {programs.map((p) => (
              <tr key={p.id}>
                <Td className="font-medium">{p.name}</Td>
                <Td className="text-xs">{p.network_id ? (networkName.get(p.network_id) ?? "—") : "—"}</Td>
                <Td className="text-xs">{merchantName.get(p.merchant_id) ?? "—"}</Td>
                <Td><StatusBadge status={p.status} /></Td>
                <Td><StatusBadge status={p.partner_status ?? "unverified"} /></Td>
                <Td className="text-xs">
                  {(marketsByProgram.get(p.id) ?? []).map((mid) => marketName.get(mid)).filter(Boolean).join(", ") || "—"}
                </Td>
                <Td>{offersByProgram.get(p.id) ?? 0}</Td>
                <Td className="text-xs">{p.terms_last_verified_at ? new Date(p.terms_last_verified_at).toLocaleDateString() : "—"}</Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>
      </div>

      {canAnalytics && (
        <p className="mt-4 text-sm text-charcoal/50">
          Click and conversion analytics are available under <a href="/admin/analytics" className="text-primary hover:underline">Analytics</a>.
        </p>
      )}
      {!canApprove && (
        <p className="mt-2 text-xs text-charcoal/40">
          Program approval requires the affiliates.approve permission (super_admin only).
        </p>
      )}
    </div>
  );
}
