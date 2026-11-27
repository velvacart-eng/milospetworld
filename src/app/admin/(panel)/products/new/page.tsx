import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { listAdminReferenceData } from "@/lib/admin/products";
import { PageHeader } from "@/components/admin/page-header";
import { ProductForm } from "../product-form";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  await requireAdminArea("/admin/products/new");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  if (!perms.has("products.write")) {
    return <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">You do not have permission to create products.</p>;
  }

  const ref = await listAdminReferenceData(db);

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="New product"
        description="Creates a draft product. Status fields stay at their safe defaults — nothing is published automatically."
        breadcrumbs={[{ label: "Products", href: "/admin/products" }, { label: "New" }]}
      />
      <div className="rounded-xl border border-border bg-white p-6 shadow-card">
        <ProductForm
          mode="create"
          brands={ref.brands}
          categories={ref.categories.filter((c) => c.is_active)}
          needs={ref.needs.filter((n) => n.is_active)}
          petTypes={ref.petTypes.filter((p) => p.is_active)}
        />
      </div>
    </div>
  );
}
