import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { PageHeader, DataTable, Td, StatusBadge, AdminSection } from "@/components/admin/page-header";
import { NeedForm, NeedRowActions } from "../taxonomy/taxonomy-forms";

export const dynamic = "force-dynamic";

export default async function AdminNeedsPage() {
  await requireAdminArea("/admin/needs");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  const canManage = perms.has("taxonomy.manage");

  const [{ data: needs }, { data: categories }, { data: petTypes }, { data: catNeeds }, { data: productNeeds }] =
    await Promise.all([
      db.from("customer_needs").select("*").order("sort_order").order("name"),
      db.from("categories").select("id, name").order("name"),
      db.from("pet_types").select("id, key, name").eq("is_active", true),
      db.from("category_customer_needs").select("customer_need_id, category_id"),
      db.from("product_customer_needs").select("customer_need_id"),
    ]);

  const needList = needs ?? [];
  const catList = categories ?? [];
  const catsByNeed = new Map<string, string[]>();
  for (const cn of catNeeds ?? []) {
    const list = catsByNeed.get(cn.customer_need_id) ?? [];
    list.push(cn.category_id);
    catsByNeed.set(cn.customer_need_id, list);
  }
  const catName = new Map(catList.map((c) => [c.id, c.name]));
  const productCounts = new Map<string, number>();
  for (const pn of productNeeds ?? []) {
    productCounts.set(pn.customer_need_id, (productCounts.get(pn.customer_need_id) ?? 0) + 1);
  }
  const petName = new Map((petTypes ?? []).map((p) => [p.id, p.name]));

  return (
    <div>
      <PageHeader
        title="Customer needs"
        description="Needs power need-based discovery. Inactive needs stay off public pages."
        breadcrumbs={[{ label: "Catalogue" }]}
      />

      {canManage && (
        <div className="mb-6">
          <AdminSection title="Add need">
            <NeedForm categories={catList} petTypes={petTypes ?? []} />
          </AdminSection>
        </div>
      )}

      <div className="rounded-xl border border-border bg-white shadow-card">
        <DataTable
          head={["Name", "Slug", "Pet type", "Categories", "Products", "Order", "Status", "Actions"]}
          empty="No customer needs."
        >
          {needList.map((n) => (
            <tr key={n.id}>
              <Td className="font-medium">{n.name}</Td>
              <Td className="font-mono text-xs">{n.slug}</Td>
              <Td className="text-xs">{n.pet_type_id ? petName.get(n.pet_type_id) ?? "—" : "—"}</Td>
              <Td className="max-w-56 text-xs">
                {(catsByNeed.get(n.id) ?? []).map((cid) => catName.get(cid)).filter(Boolean).join(", ") || "—"}
              </Td>
              <Td>{productCounts.get(n.id) ?? 0}</Td>
              <Td>{n.sort_order}</Td>
              <Td><StatusBadge status={n.is_active ? "active" : "archived"} /></Td>
              <Td className="w-40">
                {canManage ? (
                  <NeedRowActions
                    need={n}
                    categories={catList}
                    petTypes={petTypes ?? []}
                    productCount={productCounts.get(n.id) ?? 0}
                    selectedCategoryIds={catsByNeed.get(n.id) ?? []}
                  />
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
