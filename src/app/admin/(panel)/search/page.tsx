import { requireAdminArea } from "@/lib/admin/auth";
import { PageHeader } from "@/components/admin/page-header";
import { AdminSearch } from "./search-box";

export const dynamic = "force-dynamic";

export default async function AdminSearchPage() {
  await requireAdminArea("/admin/search");
  return (
    <div>
      <PageHeader title="Search" description="Permission-aware search across products, brands, categories and customer needs." />
      <AdminSearch />
      <p className="mt-6 text-center text-xs text-charcoal/40">
        Use ↑ ↓ to navigate, Enter to open, Esc to clear.
      </p>
    </div>
  );
}
