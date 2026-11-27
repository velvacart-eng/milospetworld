import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { PageHeader, DataTable, Td, StatusBadge, AdminSection } from "@/components/admin/page-header";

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

  const [networksRes, merchantsRes, programsRes, marketsRes] = await Promise.all([
    db.from("affiliate_networks").select("*").order("name"),
    db.from("merchants").select("*").order("name"),
    db.from("affiliate_programs").select("*").order("name"),
    db.from("markets").select("id, code, name"),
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

  return (
    <div>
      <PageHeader
        title="Affiliates"
        description="Networks, merchants and programs. Monetization, redirect tracking and imports stay disabled — approval is restricted to affiliates.approve holders."
        breadcrumbs={[{ label: "Workspaces" }]}
      />

      {!canManage && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Read-only access — affiliate management permissions required for edits.
        </p>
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
