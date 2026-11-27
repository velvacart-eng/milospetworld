import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { PageHeader, DataTable, Td, StatusBadge, AdminSection } from "@/components/admin/page-header";

export const dynamic = "force-dynamic";

export default async function AdminMarketsPage() {
  await requireAdminArea("/admin/markets");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  const canManage = perms.has("taxonomy.manage");

  const [{ data: markets }, { data: offers }, { data: programs }] = await Promise.all([
    db.from("markets").select("*").order("code"),
    db.from("product_offers").select("market_id, offer_status, price_currency"),
    db.from("affiliate_program_markets").select("program_id, market_id, is_active"),
  ]);

  const offerCounts = new Map<string, number>();
  for (const o of offers ?? []) {
    if (o.market_id) offerCounts.set(o.market_id, (offerCounts.get(o.market_id) ?? 0) + 1);
  }
  const programCounts = new Map<string, number>();
  for (const pm of programs ?? []) {
    if (pm.is_active) programCounts.set(pm.market_id, (programCounts.get(pm.market_id) ?? 0) + 1);
  }

  return (
    <div>
      <PageHeader
        title="Markets"
        description="Market configuration. Only the US market is active — additional markets require explicit operational approval and are not enabled in this release."
        breadcrumbs={[{ label: "Workspaces" }]}
      />

      <AdminSection title="Markets" description="US remains the only active market.">
        <DataTable
          head={["Code", "Name", "Currency", "Locale", "Offers", "Active programs", "Status"]}
          empty="No markets configured."
        >
          {(markets ?? []).map((m) => (
            <tr key={m.id}>
              <Td className="font-mono font-medium">{m.code}</Td>
              <Td>{m.name}</Td>
              <Td>{m.currency}</Td>
              <Td className="text-xs">{m.locale}</Td>
              <Td>{offerCounts.get(m.id) ?? 0}</Td>
              <Td>{programCounts.get(m.id) ?? 0}</Td>
              <Td><StatusBadge status={m.is_active ? "active" : "archived"} /></Td>
            </tr>
          ))}
        </DataTable>
      </AdminSection>

      {!canManage && (
        <p className="mt-4 text-sm text-charcoal/50">
          Market activation is restricted to taxonomy.manage holders and requires operational approval.
        </p>
      )}
    </div>
  );
}
