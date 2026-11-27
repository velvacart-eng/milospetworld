import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { PageHeader, DataTable, Td, AdminSection } from "@/components/admin/page-header";
import { BrandForm } from "../taxonomy/taxonomy-forms";

export const dynamic = "force-dynamic";

export default async function AdminBrandsPage() {
  await requireAdminArea("/admin/brands");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  const canManage = perms.has("taxonomy.manage");

  const [{ data: brands }, { data: markets }, { data: brandMarkets }, { data: productBrands }] =
    await Promise.all([
      db.from("brands").select("*").order("name"),
      db.from("markets").select("id, code, name, is_active").order("code"),
      db.from("brand_markets").select("brand_id, market_id"),
      canManage
        ? db.from("products").select("brand_id")
        : Promise.resolve({ data: [] }),
    ]);

  const brandList = brands ?? [];
  const marketList = markets ?? [];
  const marketsByBrand = new Map<string, string[]>();
  for (const bm of brandMarkets ?? []) {
    const list = marketsByBrand.get(bm.brand_id) ?? [];
    list.push(bm.market_id);
    marketsByBrand.set(bm.brand_id, list);
  }
  const marketName = new Map(marketList.map((m) => [m.id, `${m.code} — ${m.name}`]));
  const productCounts = new Map<string, number>();
  for (const p of productBrands ?? []) {
    if (p.brand_id) productCounts.set(p.brand_id, (productCounts.get(p.brand_id) ?? 0) + 1);
  }

  return (
    <div>
      <PageHeader
        title="Brands"
        description="Brand records. Descriptions must stay factual — no implied partnerships or reseller authorization."
        breadcrumbs={[{ label: "Catalogue" }]}
      />

      {canManage && (
        <div className="mb-6">
          <AdminSection title="Add brand">
            <BrandForm markets={marketList} />
          </AdminSection>
        </div>
      )}

      <div className="rounded-xl border border-border bg-white shadow-card">
        <DataTable
          head={["Name", "Slug", "Website", "Markets", "Products", "Actions"]}
          empty="No brands."
        >
          {brandList.map((b) => (
            <tr key={b.id}>
              <Td className="font-medium">{b.name}</Td>
              <Td className="font-mono text-xs">{b.slug}</Td>
              <Td className="max-w-48 truncate text-xs">
                {b.official_url ? (
                  <a href={b.official_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                    {b.official_url.replace(/^https?:\/\//, "")}
                  </a>
                ) : "—"}
              </Td>
              <Td className="text-xs">
                {(marketsByBrand.get(b.id) ?? []).map((mid) => marketName.get(mid)).filter(Boolean).join(", ") || "—"}
              </Td>
              <Td>{productCounts.get(b.id) ?? 0}</Td>
              <Td className="w-40">
                {canManage ? (
                  <details>
                    <summary className="cursor-pointer text-xs text-primary hover:underline">Edit</summary>
                    <div className="mt-2">
                      <BrandForm
                        brand={b}
                        markets={marketList}
                        selectedMarketIds={marketsByBrand.get(b.id) ?? []}
                      />
                    </div>
                  </details>
                ) : (
                  <span className="text-xs text-charcoal/40">Read-only</span>
                )}
              </Td>
            </tr>
          ))}
        </DataTable>
      </div>
    </div>
  );
}
