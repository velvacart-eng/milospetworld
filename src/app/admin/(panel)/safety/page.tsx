import Link from "next/link";
import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { PageHeader, DataTable, Td, StatusBadge, AdminSection } from "@/components/admin/page-header";
import { StatusActionForm } from "../products/[id]/editor-forms";
import { setSafetyStatusAction } from "../products/actions";

export const dynamic = "force-dynamic";

const SAFETY_OPTIONS = [
  { value: "not_started", label: "not started" },
  { value: "in_review", label: "in review" },
  { value: "cleared", label: "cleared" },
  { value: "flagged", label: "flagged" },
  { value: "blocked", label: "blocked" },
];

export default async function AdminSafetyPage() {
  await requireAdminArea("/admin/safety");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  const canReview = perms.has("safety.review");
  const canReadInternal = perms.has("products.read_internal");

  const [flagsRes, reviewsRes, productsRes] = await Promise.all([
    db.from("product_safety_flags").select("*").order("created_at", { ascending: false }).limit(100),
    db.from("product_safety_reviews").select("id, product_id, overall_status, humane_training_evaluated, reviewed_at").order("reviewed_at", { ascending: false }).limit(20),
    canReadInternal
      ? db.from("products").select("id, name, slug, safety_review_status").in("safety_review_status", ["flagged", "blocked", "in_review"])
      : Promise.resolve({ data: [] }),
  ]);

  const flags = flagsRes.data ?? [];
  const flaggedProductIds = [...new Set(flags.map((f) => f.product_id))];
  const reviewProductIds = [...new Set((reviewsRes.data ?? []).map((r) => r.product_id))];
  const allIds = [...new Set([...flaggedProductIds, ...reviewProductIds])];
  const { data: flaggedProducts } = allIds.length
    ? await db.from("products").select("id, name, slug").in("id", allIds)
    : { data: [] };
  const productName = new Map((flaggedProducts ?? []).map((p) => [p.id, p.name]));

  return (
    <div>
      <PageHeader
        title="Safety"
        description="Safety review queue. Critical flags continue to suppress public exposure. Only safety.review holders can change safety status."
        breadcrumbs={[{ label: "Workspaces" }]}
      />

      <AdminSection title="Products needing attention" description="Flagged, blocked or in-review products.">
        <DataTable head={["Product", "Safety status", "Action"]} empty="No products flagged or under review.">
          {(productsRes.data ?? []).map((p) => (
            <tr key={p.id}>
              <Td>
                <Link href={`/admin/products/${p.id}?tab=safety`} className="font-medium text-primary hover:underline">
                  {p.name}
                </Link>
                <p className="font-mono text-xs text-charcoal/40">{p.slug}</p>
              </Td>
              <Td><StatusBadge status={p.safety_review_status} /></Td>
              <Td>
                {canReview && (
                  <StatusActionForm
                    action={setSafetyStatusAction}
                    productId={p.id}
                    fieldName="Safety"
                    options={SAFETY_OPTIONS}
                    current={p.safety_review_status}
                    submitLabel="Set"
                  />
                )}
              </Td>
            </tr>
          ))}
        </DataTable>
      </AdminSection>

      <div className="mt-6">
        <AdminSection title="Open flags" description="Unresolved safety flags across the catalogue.">
          <DataTable
            head={["Product", "Concern", "Severity", "Verification", "Resolution", "Title", "Raised"]}
            empty="No open safety flags."
          >
            {flags
              .filter((f) => f.resolution_status === "open")
              .map((f) => (
                <tr key={f.id}>
                  <Td className="text-xs">
                    {productName.get(f.product_id) ?? (
                      <Link href={`/admin/products/${f.product_id}?tab=safety`} className="text-primary hover:underline">
                        {f.product_id.slice(0, 8)}
                      </Link>
                    )}
                  </Td>
                  <Td className="text-xs">{f.concern_type}</Td>
                  <Td><StatusBadge status={f.severity} /></Td>
                  <Td><StatusBadge status={f.verification_status} /></Td>
                  <Td><StatusBadge status={f.resolution_status} /></Td>
                  <Td className="max-w-56">{f.title}</Td>
                  <Td className="whitespace-nowrap text-xs">{new Date(f.created_at).toLocaleDateString()}</Td>
                </tr>
              ))}
          </DataTable>
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection title="Recent reviews" description="Completed safety reviews.">
          <DataTable head={["Product", "Overall", "Humane training", "Reviewed"]} empty="No reviews yet.">
            {(reviewsRes.data ?? []).map((r) => (
              <tr key={r.id}>
                <Td className="text-xs">
                  {productName.get(r.product_id) ?? (
                    <Link href={`/admin/products/${r.product_id}?tab=safety`} className="text-primary hover:underline">
                      {r.product_id.slice(0, 8)}
                    </Link>
                  )}
                </Td>
                <Td><StatusBadge status={r.overall_status} /></Td>
                <Td>{r.humane_training_evaluated ? "evaluated" : "—"}</Td>
                <Td className="text-xs">{r.reviewed_at ? new Date(r.reviewed_at).toLocaleDateString() : "—"}</Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>
      </div>
    </div>
  );
}
