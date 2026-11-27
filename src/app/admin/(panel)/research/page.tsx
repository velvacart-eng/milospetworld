import Link from "next/link";
import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { PageHeader, DataTable, Td, StatusBadge, AdminSection } from "@/components/admin/page-header";

export const dynamic = "force-dynamic";

export default async function AdminResearchPage() {
  await requireAdminArea("/admin/research");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  const canManage = perms.has("research.manage");
  const canReadInternal = perms.has("products.read_internal");

  const [tasksRes, runsRes, sourcesRes, evidenceRes] = await Promise.all([
    db.from("research_tasks").select("id, task_type, status, priority, due_at, outcome, product_id, created_at").order("created_at", { ascending: false }).limit(50),
    db.from("research_runs").select("id, subject_type, status, started_at, completed_at, summary, created_at").order("created_at", { ascending: false }).limit(20),
    db.from("research_sources").select("id, name, url, publisher, source_type, reliability_class, is_active").order("name"),
    db.from("evidence_items").select("id, evidence_type, reliability_class, collected_at").order("collected_at", { ascending: false }).limit(20),
  ]);

  const tasks = tasksRes.data ?? [];
  const productIds = [...new Set(tasks.map((t) => t.product_id).filter(Boolean))] as string[];
  const { data: products } = productIds.length
    ? await db.from("products").select("id, name, slug").in("id", productIds)
    : { data: [] };
  const productName = new Map((products ?? []).map((p) => [p.id, p.name]));

  return (
    <div>
      <PageHeader
        title="Research"
        description="Read-only research overview. AI research execution, scraping and automated discovery are deferred to later specifications."
        breadcrumbs={[{ label: "Workspaces" }]}
      />

      {!canManage && !canReadInternal && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          You have read-only access to research records.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminSection title="Open tasks" description="Queued, assigned, in-progress and blocked tasks.">
          <DataTable head={["Task", "Product", "Status", "Priority", "Due"]} empty="No open research tasks.">
            {tasks
              .filter((t) => ["queued", "assigned", "in_progress", "blocked"].includes(t.status))
              .map((t) => (
                <tr key={t.id}>
                  <Td className="font-mono text-xs">{t.task_type}</Td>
                  <Td className="text-xs">
                    {t.product_id ? (
                      <Link href={`/admin/products/${t.product_id}`} className="text-primary hover:underline">
                        {productName.get(t.product_id) ?? t.product_id.slice(0, 8)}
                      </Link>
                    ) : "—"}
                  </Td>
                  <Td><StatusBadge status={t.status} /></Td>
                  <Td>{t.priority}</Td>
                  <Td className="text-xs">{t.due_at ? new Date(t.due_at).toLocaleDateString() : "—"}</Td>
                </tr>
              ))}
          </DataTable>
        </AdminSection>

        <AdminSection title="Recent runs" description="Research run history.">
          <DataTable head={["Subject", "Status", "Started", "Completed"]} empty="No research runs.">
            {(runsRes.data ?? []).map((r) => (
              <tr key={r.id}>
                <Td className="text-xs">{r.subject_type}</Td>
                <Td><StatusBadge status={r.status} /></Td>
                <Td className="text-xs">{r.started_at ? new Date(r.started_at).toLocaleDateString() : "—"}</Td>
                <Td className="text-xs">{r.completed_at ? new Date(r.completed_at).toLocaleDateString() : "—"}</Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <AdminSection title="Sources" description="Registered research sources and reliability class.">
          <DataTable head={["Name", "Publisher", "Type", "Reliability", "Active"]} empty="No sources.">
            {(sourcesRes.data ?? []).map((s) => (
              <tr key={s.id}>
                <Td className="max-w-48 truncate">{s.name}</Td>
                <Td className="max-w-40 truncate text-xs">{s.publisher ?? "—"}</Td>
                <Td className="text-xs">{s.source_type}</Td>
                <Td><StatusBadge status={s.reliability_class} /></Td>
                <Td>{s.is_active ? "yes" : "no"}</Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>

        <AdminSection title="Recent evidence" description="Latest collected evidence items.">
          <DataTable head={["Type", "Reliability", "Collected"]} empty="No evidence.">
            {(evidenceRes.data ?? []).map((e) => (
              <tr key={e.id}>
                <Td className="text-xs">{e.evidence_type}</Td>
                <Td><StatusBadge status={e.reliability_class} /></Td>
                <Td className="text-xs">{new Date(e.collected_at).toLocaleDateString()}</Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>
      </div>
    </div>
  );
}
