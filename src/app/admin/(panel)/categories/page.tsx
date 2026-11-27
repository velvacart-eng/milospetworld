import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { PageHeader, DataTable, Td, StatusBadge, AdminSection } from "@/components/admin/page-header";
import { CategoryForm, CategoryRowActions } from "../taxonomy/taxonomy-forms";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireAdminArea("/admin/categories");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  const canManage = perms.has("taxonomy.manage");

  const [{ data: categories }, { data: petTypes }, { data: productCats }] = await Promise.all([
    db.from("categories").select("*").order("sort_order").order("name"),
    db.from("pet_types").select("id, key, name").eq("is_active", true),
    canManage
      ? db.from("product_categories").select("category_id")
      : Promise.resolve({ data: [] }),
  ]);

  const catList = categories ?? [];
  const counts = new Map<string, number>();
  for (const pc of productCats ?? []) {
    counts.set(pc.category_id, (counts.get(pc.category_id) ?? 0) + 1);
  }
  const nameById = new Map(catList.map((c) => [c.id, c.name]));
  const petNameById = new Map((petTypes ?? []).map((p) => [p.id, p.name]));

  return (
    <div>
      <PageHeader
        title="Categories"
        description="Product taxonomy. Deactivate instead of deleting referenced categories — public URLs are preserved."
        breadcrumbs={[{ label: "Catalogue" }]}
      />

      {canManage && (
        <div className="mb-6">
          <AdminSection title="Add category">
            <CategoryForm categories={catList} petTypes={petTypes ?? []} />
          </AdminSection>
        </div>
      )}

      <div className="rounded-xl border border-border bg-white shadow-card">
        <DataTable
          head={["Name", "Slug", "Parent", "Pet type", "Order", "Products", "Status", "Actions"]}
          empty="No categories."
        >
          {catList.map((c) => (
            <tr key={c.id}>
              <Td className="font-medium">{c.name}</Td>
              <Td className="font-mono text-xs">{c.slug}</Td>
              <Td className="text-xs">{c.parent_id ? nameById.get(c.parent_id) ?? "—" : "—"}</Td>
              <Td className="text-xs">{c.pet_type_id ? petNameById.get(c.pet_type_id) ?? "—" : "—"}</Td>
              <Td>{c.sort_order}</Td>
              <Td>{counts.get(c.id) ?? 0}</Td>
              <Td><StatusBadge status={c.is_active ? "active" : "archived"} /></Td>
              <Td className="w-40">
                {canManage ? (
                  <CategoryRowActions
                    category={c}
                    categories={catList}
                    petTypes={petTypes ?? []}
                    productCount={counts.get(c.id) ?? 0}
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
