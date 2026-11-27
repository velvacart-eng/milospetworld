import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { PageHeader, DataTable, Td, AdminSection } from "@/components/admin/page-header";

export const dynamic = "force-dynamic";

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

  const [clicksRes, conversionsRes, batchesRes] = await Promise.all([
    db.from("affiliate_click_events").select("id", { count: "exact", head: true }),
    db.from("affiliate_conversion_events").select("id", { count: "exact", head: true }),
    db.from("affiliate_import_batches").select("id, filename, row_count, imported_at").order("imported_at", { ascending: false }).limit(10),
  ]);

  const clicks = clicksRes.count ?? 0;
  const conversions = conversionsRes.count ?? 0;

  return (
    <div>
      <PageHeader
        title="Analytics"
        description="Affiliate click and conversion aggregates. No revenue or traffic figures are fabricated — only recorded events are shown."
        breadcrumbs={[{ label: "Insights" }]}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-white p-4 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-charcoal/50">Click events</p>
          <p className="mt-1 font-heading text-2xl font-bold text-charcoal">{clicks.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-4 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-charcoal/50">Conversion events</p>
          <p className="mt-1 font-heading text-2xl font-bold text-charcoal">{conversions.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-4 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-charcoal/50">Conversion rate</p>
          <p className="mt-1 font-heading text-2xl font-bold text-charcoal">
            {clicks > 0 ? `${((conversions / clicks) * 100).toFixed(2)}%` : "—"}
          </p>
        </div>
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
