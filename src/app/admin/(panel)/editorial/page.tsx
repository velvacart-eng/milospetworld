import Link from "next/link";
import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { PageHeader, DataTable, Td, StatusBadge, AdminSection } from "@/components/admin/page-header";

export const dynamic = "force-dynamic";

export default async function AdminEditorialPage() {
  await requireAdminArea("/admin/editorial");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);

  const canEditorial = [
    "editorial.write", "editorial.review", "editorial.assess", "content.publish", "comparisons.manage",
  ].some((p) => perms.has(p));

  const [itemsRes, versionsRes, reviewsRes, assessmentsRes] = await Promise.all([
    db.from("content_items").select("id, kind, slug, title, workflow_status, first_published_at, last_substantive_update_at, created_at").order("updated_at", { ascending: false }).limit(50),
    db.from("content_versions").select("id, content_item_id, version_number, status, created_at").order("created_at", { ascending: false }).limit(50),
    db.from("content_reviews").select("id, content_version_id, decision, notes, created_at").order("created_at", { ascending: false }).limit(20),
    db.from("editorial_assessments").select("id, product_id, status, overall_score, assessed_at").order("created_at", { ascending: false }).limit(20),
  ]);

  const items = itemsRes.data ?? [];
  const itemName = new Map(items.map((i) => [i.id, i.title]));
  const versionItem = new Map(
    (versionsRes.data ?? []).map((v) => [v.id, v.content_item_id]),
  );

  // Products referenced by assessments for display names.
  const assessmentProductIds = [...new Set((assessmentsRes.data ?? []).map((a) => a.product_id))];
  const { data: assessmentProducts } = assessmentProductIds.length
    ? await db.from("products").select("id, name").in("id", assessmentProductIds)
    : { data: [] };
  const productName = new Map((assessmentProducts ?? []).map((p) => [p.id, p.name]));

  return (
    <div>
      <PageHeader
        title="Editorial"
        description="Content items, versions, reviews and assessments. Authoring and AI writing are deferred to later specifications — this is a read-only inspection workspace."
        breadcrumbs={[{ label: "Workspaces" }]}
      />

      {!canEditorial && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Read-only access — editorial permissions required for workflow actions.
        </p>
      )}

      <AdminSection title="Content items" description="Drafts, in-review and published content.">
        <DataTable
          head={["Title", "Kind", "Workflow", "First published", "Updated"]}
          empty="No content items."
        >
          {items.map((i) => (
            <tr key={i.id}>
              <Td>
                <span className="font-medium">{i.title}</span>
                <p className="font-mono text-xs text-charcoal/40">{i.slug}</p>
              </Td>
              <Td className="text-xs">{i.kind}</Td>
              <Td><StatusBadge status={i.workflow_status} /></Td>
              <Td className="text-xs">{i.first_published_at ? new Date(i.first_published_at).toLocaleDateString() : "—"}</Td>
              <Td className="text-xs">{new Date(i.last_substantive_update_at ?? i.created_at).toLocaleDateString()}</Td>
            </tr>
          ))}
        </DataTable>
      </AdminSection>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <AdminSection title="Versions in review" description="Content versions awaiting review.">
          <DataTable head={["Item", "Version", "Status", "Created"]} empty="No versions in review.">
            {(versionsRes.data ?? [])
              .filter((v) => v.status === "in_review")
              .map((v) => {
                const itemId = versionItem.get(v.id);
                return (
                  <tr key={v.id}>
                    <Td className="text-xs">{itemId ? itemName.get(itemId) ?? "—" : "—"}</Td>
                    <Td>v{v.version_number}</Td>
                    <Td><StatusBadge status={v.status} /></Td>
                    <Td className="text-xs">{new Date(v.created_at).toLocaleDateString()}</Td>
                  </tr>
                );
              })}
          </DataTable>
        </AdminSection>

        <AdminSection title="Recent reviews" description="Review decisions on content versions.">
          <DataTable head={["Item", "Decision", "Notes", "When"]} empty="No reviews yet.">
            {(reviewsRes.data ?? []).map((r) => {
              const itemId = versionItem.get(r.content_version_id);
              return (
                <tr key={r.id}>
                  <Td className="text-xs">{itemId ? itemName.get(itemId) ?? "—" : "—"}</Td>
                  <Td><StatusBadge status={r.decision} /></Td>
                  <Td className="max-w-48 truncate text-xs">{r.notes ?? "—"}</Td>
                  <Td className="text-xs">{new Date(r.created_at).toLocaleDateString()}</Td>
                </tr>
              );
            })}
          </DataTable>
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection title="Product assessments" description="Editorial assessment records by product.">
          <DataTable head={["Product", "Status", "Score", "Assessed"]} empty="No assessments.">
            {(assessmentsRes.data ?? []).map((a) => (
              <tr key={a.id}>
                <Td>
                  <Link href={`/admin/products/${a.product_id}?tab=editorial`} className="text-primary hover:underline">
                    {productName.get(a.product_id) ?? a.product_id.slice(0, 8)}
                  </Link>
                </Td>
                <Td><StatusBadge status={a.status} /></Td>
                <Td>{a.overall_score ?? "—"}</Td>
                <Td className="text-xs">{a.assessed_at ? new Date(a.assessed_at).toLocaleDateString() : "—"}</Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>
      </div>
    </div>
  );
}
