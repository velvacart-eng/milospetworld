import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { isImageGenerationReady } from "@/lib/media-gen/config";
import { PageHeader, DataTable, Td, StatusBadge, AdminSection } from "@/components/admin/page-header";

export const dynamic = "force-dynamic";

export default async function AdminSystemPage() {
  await requireAdminArea("/admin/system");
  const db = await createDbClient();
  if (!db) {
    return (
      <div>
        <PageHeader title="System" />
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Database connectivity check failed — Supabase is unreachable or not configured.
        </p>
      </div>
    );
  }
  const perms = await getPermissions(db);
  const elevated = perms.has("admin.settings.manage") || perms.has("ai.manage") || perms.has("jobs.manage");

  if (!elevated) {
    return (
      <div>
        <PageHeader title="System" />
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          You do not have permission to view system health.
        </p>
      </div>
    );
  }

  // Live checks — bounded count queries only; no external provider calls.
  const [
    jobsByStatus,
    pendingReservations,
    billedFailures,
    orphansRes,
    flagsRes,
    providersRes,
    dbCheck,
  ] = await Promise.all([
    db.from("background_jobs").select("status").limit(10000),
    db.from("ai_usage_events").select("id", { count: "exact", head: true }).eq("request_status", "pending"),
    db.from("ai_usage_events").select("id", { count: "exact", head: true }).eq("request_status", "failed").gt("actual_cost_minor", 0),
    (async () => {
      try {
        return await db.rpc("media_asset_orphans" as never);
      } catch {
        return { data: [] as unknown[] };
      }
    })(),
    db.from("feature_flags").select("key, enabled").order("key"),
    db.from("ai_providers").select("key, name, is_enabled").order("key"),
    db.from("products").select("id", { count: "exact", head: true }),
  ]);

  const jobCounts = new Map<string, number>();
  for (const j of jobsByStatus.data ?? []) {
    jobCounts.set(j.status, (jobCounts.get(j.status) ?? 0) + 1);
  }
  const orphans = Array.isArray(orphansRes.data) ? orphansRes.data : [];
  const genReady = await isImageGenerationReady(db as never).catch(() => false);

  return (
    <div>
      <PageHeader
        title="System"
        description="Operational status. Live checks query the database only — no external paid provider calls are made to render this page."
        breadcrumbs={[{ label: "Administration" }]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminSection title="Connectivity" description="Live database check.">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-charcoal/60">Database</dt>
              <dd><StatusBadge status={dbCheck.error ? "failed" : "active"} /></dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-charcoal/60">Products visible</dt>
              <dd>{dbCheck.error ? "—" : (dbCheck.count ?? 0).toLocaleString()}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-charcoal/60">Image generation</dt>
              <dd><StatusBadge status={genReady ? "active" : "archived"} /></dd>
            </div>
          </dl>
        </AdminSection>

        <AdminSection title="Background jobs" description="Job counts by status (sample of up to 10k).">
          <DataTable head={["Status", "Count"]} empty="No jobs.">
            {[...jobCounts.entries()].map(([status, count]) => (
              <tr key={status}>
                <Td><StatusBadge status={status} /></Td>
                <Td>{count.toLocaleString()}</Td>
              </tr>
            ))}
          </DataTable>
          {(jobCounts.get("failed") ?? 0) > 0 && (
            <p className="mt-2 text-xs text-red-600">{jobCounts.get("failed")} failed job(s) need attention.</p>
          )}
        </AdminSection>

        <AdminSection title="AI reservations" description="Pending and potentially-billed usage events.">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-charcoal/60">Pending reservations</dt>
              <dd>{pendingReservations.count ?? 0}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-charcoal/60">Failed but billed</dt>
              <dd className={((billedFailures.count ?? 0) > 0) ? "font-semibold text-red-600" : ""}>
                {billedFailures.count ?? 0}
              </dd>
            </div>
          </dl>
        </AdminSection>

        <AdminSection title="Media orphans" description="Public objects recorded as orphaned pending cleanup.">
          <p className="text-sm text-charcoal/70">
            {orphans.length === 0
              ? "No orphaned public objects."
              : `${orphans.length} orphaned object(s) — clean up from the media studio.`}
          </p>
          {orphans.length > 0 && (
            <a href="/admin/media" className="mt-2 inline-block text-sm text-primary hover:underline">
              Open media studio →
            </a>
          )}
        </AdminSection>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <AdminSection title="Feature flags" description="Configured status (not live-enforced here).">
          <DataTable head={["Flag", "Enabled"]} empty="No flags.">
            {(flagsRes.data ?? []).map((f: { key: string; enabled: boolean }) => (
              <tr key={f.key}>
                <Td className="font-mono text-xs">{f.key}</Td>
                <Td><StatusBadge status={f.enabled ? "active" : "archived"} /></Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>

        <AdminSection title="AI providers" description="Configured availability — no live provider calls made.">
          <DataTable head={["Provider", "Enabled"]} empty="No providers.">
            {(providersRes.data ?? []).map((p: { key: string; name: string; is_enabled: boolean }) => (
              <tr key={p.key}>
                <Td>{p.name}</Td>
                <Td><StatusBadge status={p.is_enabled ? "active" : "archived"} /></Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>
      </div>
    </div>
  );
}
