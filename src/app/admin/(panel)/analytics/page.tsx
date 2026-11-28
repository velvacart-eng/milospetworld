import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { PageHeader, DataTable, Td, AdminSection } from "@/components/admin/page-header";

export const dynamic = "force-dynamic";

type ClickRow = {
  id: string;
  offer_id: string | null;
  product_id: string | null;
  merchant_id: string | null;
  market_id: string | null;
  source_page: string | null;
  campaign: string | null;
  clicked_at: string;
};

function inLast(days: number) {
  return new Date(Date.now() - days * 86400_000).toISOString();
}

export default async function AdminAnalyticsPage() {
  await requireAdminArea("/admin/analytics");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  if (!perms.has("analytics.read")) {
    return (
      <div>
        <PageHeader title="Analytics" />
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          You do not have analytics.read permission.
        </p>
      </div>
    );
  }

  const [clicksRes, conversionsRes, batchesRes, eventsRes] = await Promise.all([
    db.from("affiliate_click_events").select("id", { count: "exact", head: true }),
    db.from("affiliate_conversion_events").select("id", { count: "exact", head: true }),
    db.from("affiliate_import_batches").select("id, filename, row_count, imported_at").order("imported_at", { ascending: false }).limit(10),
    db.from("affiliate_click_events")
      .select("id,offer_id,product_id,merchant_id,market_id,source_page,campaign,clicked_at")
      .order("clicked_at", { ascending: false })
      .limit(5000),
  ]);

  const events = (eventsRes.data ?? []) as ClickRow[];
  const totalClicks = clicksRes.count ?? events.length;
  const conversions = conversionsRes.count ?? 0;

  // Lookup tables for readable labels.
  const productIds = [...new Set(events.map((e) => e.product_id).filter(Boolean))] as string[];
  const merchantIds = [...new Set(events.map((e) => e.merchant_id).filter(Boolean))] as string[];
  const marketIds = [...new Set(events.map((e) => e.market_id).filter(Boolean))] as string[];
  const [productsRes, merchantsRes, marketsRes] = await Promise.all([
    productIds.length ? db.from("products").select("id,name").in("id", productIds) : Promise.resolve({ data: [] }),
    merchantIds.length ? db.from("merchants").select("id,name").in("id", merchantIds) : Promise.resolve({ data: [] }),
    marketIds.length ? db.from("markets").select("id,code").in("id", marketIds) : Promise.resolve({ data: [] }),
  ]);
  const productName = Object.fromEntries(((productsRes.data ?? []) as { id: string; name: string }[]).map((p) => [p.id, p.name]));
  const merchantName = Object.fromEntries(((merchantsRes.data ?? []) as { id: string; name: string }[]).map((m) => [m.id, m.name]));
  const marketCode = Object.fromEntries(((marketsRes.data ?? []) as { id: string; code: string }[]).map((m) => [m.id, m.code]));

  const today = inLast(1);
  const week = inLast(7);
  const month = inLast(30);
  const countSince = (iso: string) => events.filter((e) => e.clicked_at >= iso).length;

  function topBy(key: (e: ClickRow) => string | null, limit = 8) {
    const m = new Map<string, number>();
    for (const e of events) {
      const k = key(e);
      if (k) m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
  }

  // Daily trend for last 14 days.
  const days: { label: string; count: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000);
    const iso = d.toISOString().slice(0, 10);
    days.push({
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      count: events.filter((e) => e.clicked_at.slice(0, 10) === iso).length,
    });
  }
  const maxDay = Math.max(1, ...days.map((d) => d.count));

  const stat = (label: string, value: string) => (
    <div className="rounded-xl border border-border bg-white p-4 shadow-card">
      <p className="text-xs font-semibold uppercase tracking-wide text-charcoal/50">{label}</p>
      <p className="mt-1 font-heading text-2xl font-bold text-charcoal">{value}</p>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Affiliate Analytics"
        description="First-party outbound click tracking. No revenue, commission or conversion figures are shown unless backed by real affiliate network data."
        breadcrumbs={[{ label: "Insights" }]}
      />

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {stat("Total clicks", totalClicks.toLocaleString())}
        {stat("Today", countSince(today).toLocaleString())}
        {stat("Last 7 days", countSince(week).toLocaleString())}
        {stat("Last 30 days", countSince(month).toLocaleString())}
        {stat("Conversion events", conversions.toLocaleString())}
        {stat("Click → conv.", clicksRes.count ? `${((conversions / (clicksRes.count || 1)) * 100).toFixed(2)}%` : "—")}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <AdminSection title="Top products" description="Most-clicked products (recorded events only).">
          <DataTable head={["Product", "Clicks"]} empty="No click events recorded yet.">
            {topBy((e) => (e.product_id ? productName[e.product_id] ?? e.product_id : null)).map(([k, n]) => (
              <tr key={k}><Td>{k}</Td><Td>{n}</Td></tr>
            ))}
          </DataTable>
        </AdminSection>

        <AdminSection title="Top merchants" description="Clicks by merchant.">
          <DataTable head={["Merchant", "Clicks"]} empty="No click events recorded yet.">
            {topBy((e) => (e.merchant_id ? merchantName[e.merchant_id] ?? e.merchant_id : null)).map(([k, n]) => (
              <tr key={k}><Td>{k}</Td><Td>{n}</Td></tr>
            ))}
          </DataTable>
        </AdminSection>

        <AdminSection title="Top source pages" description="Which pages drive outbound clicks.">
          <DataTable head={["Page", "Clicks"]} empty="No click events recorded yet.">
            {topBy((e) => e.source_page).map(([k, n]) => (
              <tr key={k}><Td className="font-mono text-xs">{k}</Td><Td>{n}</Td></tr>
            ))}
          </DataTable>
        </AdminSection>

        <AdminSection title="Markets & placements" description="Clicks by market and CTA placement.">
          <DataTable head={["Dimension", "Value", "Clicks"]} empty="No click events recorded yet.">
            {topBy((e) => (e.market_id ? marketCode[e.market_id] ?? e.market_id : null), 5).map(([k, n]) => (
              <tr key={`m-${k}`}><Td>Market</Td><Td className="font-mono text-xs">{k}</Td><Td>{n}</Td></tr>
            ))}
            {topBy((e) => e.campaign, 5).map(([k, n]) => (
              <tr key={`c-${k}`}><Td>CTA</Td><Td className="font-mono text-xs">{k}</Td><Td>{n}</Td></tr>
            ))}
          </DataTable>
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection title="Click trend — last 14 days" description="Daily outbound click counts.">
          {events.length === 0 ? (
            <p className="text-sm text-charcoal/60">No click events recorded yet. Outbound CTAs route through /go/&lt;offer&gt; and log here automatically once affiliate URLs are configured.</p>
          ) : (
            <div className="flex h-40 items-end gap-1.5">
              {days.map((d) => (
                <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t bg-primary/80"
                    style={{ height: `${Math.max(2, (d.count / maxDay) * 100)}%` }}
                    title={`${d.label}: ${d.count}`}
                  />
                  <span className="text-[10px] text-charcoal/50">{d.label}</span>
                </div>
              ))}
            </div>
          )}
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection title="Recent import batches" description="Affiliate conversion import history.">
          <DataTable head={["Batch", "File", "Rows", "Imported"]} empty="No import batches.">
            {(batchesRes.data ?? []).map((b) => (
              <tr key={b.id}>
                <Td className="font-mono text-xs">{b.id.slice(0, 8)}…</Td>
                <Td className="max-w-48 truncate text-xs">{b.filename ?? "—"}</Td>
                <Td>{b.row_count.toLocaleString()}</Td>
                <Td className="text-xs">{new Date(b.imported_at).toLocaleString()}</Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>
      </div>
    </div>
  );
}
