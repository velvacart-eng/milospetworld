import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { auditQuerySchema } from "@/lib/admin/schemas";
import { rangeFor, toPage } from "@/lib/db/pagination";
import { PageHeader, DataTable, Td, AdminSection } from "@/components/admin/page-header";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminArea("/admin/audit");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  if (!perms.has("admin.audit.read")) {
    return (
      <div>
        <PageHeader title="Audit log" />
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          You do not have admin.audit.read permission.
        </p>
      </div>
    );
  }

  const raw = await searchParams;
  const flat: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) if (typeof v === "string") flat[k] = v;
  const parsed = auditQuerySchema.safeParse(flat);
  const q = parsed.success ? parsed.data : auditQuerySchema.parse({});
  const pageQuery = { page: q.page, perPage: q.perPage };

  let query = db
    .from("audit_events")
    .select("id, actor_id, actor_label, operation, target_type, target_id, changes, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(...rangeFor(pageQuery));

  if (q.operation) query = query.eq("operation", q.operation);
  if (q.target_type) query = query.eq("target_type", q.target_type);
  if (q.target_id) query = query.eq("target_id", q.target_id);
  if (q.actor) query = query.or(`actor_label.ilike.%${q.actor.replace(/[%_\\]/g, "")}%,actor_id.eq.${q.actor}`);
  if (q.from) query = query.gte("created_at", new Date(q.from).toISOString());
  if (q.to) query = query.lte("created_at", new Date(q.to).toISOString());

  const { data, count, error } = await query;
  const page = toPage(data ?? [], count ?? 0, pageQuery);

  // Distinct operations/target types for filter dropdowns (bounded).
  const [{ data: ops }, { data: targets }] = await Promise.all([
    db.from("audit_events").select("operation").order("operation").limit(500),
    db.from("audit_events").select("target_type").order("target_type").limit(500),
  ]);
  const opList = [...new Set((ops ?? []).map((o) => o.operation))];
  const targetList = [...new Set((targets ?? []).map((t) => t.target_type).filter(Boolean))] as string[];

  const totalPages = Math.max(1, Math.ceil(page.total / page.perPage));
  const hrefFor = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(flat)) if (k !== "page" && v) sp.set(k, v);
    sp.set("page", String(p));
    return `/admin/audit?${sp.toString()}`;
  };

  return (
    <div>
      <PageHeader
        title="Audit log"
        description="Append-only administrative event history. Records cannot be modified or deleted through the API."
        breadcrumbs={[{ label: "Administration" }]}
      />

      <form method="get" action="/admin/audit" className="mb-4 flex flex-wrap items-end gap-2 rounded-xl border border-border bg-white p-3">
        <div className="min-w-44 flex-1">
          <label htmlFor="q" className="sr-only">Actor search</label>
          <Input id="q" name="actor" placeholder="Actor label or ID…" defaultValue={q.actor ?? ""} />
        </div>
        <Select name="operation" defaultValue={q.operation ?? ""} aria-label="Operation">
          <option value="">All operations</option>
          {opList.map((o) => <option key={o} value={o}>{o}</option>)}
        </Select>
        <Select name="target_type" defaultValue={q.target_type ?? ""} aria-label="Target type">
          <option value="">All target types</option>
          {targetList.map((t) => <option key={t} value={t}>{t}</option>)}
        </Select>
        <Input name="target_id" placeholder="Target ID (uuid)" defaultValue={q.target_id ?? ""} className="w-56" />
        <div>
          <label htmlFor="from" className="sr-only">From</label>
          <Input id="from" name="from" type="date" defaultValue={q.from ?? ""} aria-label="From date" />
        </div>
        <div>
          <label htmlFor="to" className="sr-only">To</label>
          <Input id="to" name="to" type="date" defaultValue={q.to ?? ""} aria-label="To date" />
        </div>
        <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
          Filter
        </button>
      </form>

      {error && (
        <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error.message}</p>
      )}

      <AdminSection title={`Events (${page.total.toLocaleString()})`}>
        <DataTable
          head={["When", "Operation", "Actor", "Target", "Changes"]}
          empty="No audit events match these filters."
        >
          {page.items.map((e) => (
            <tr key={e.id}>
              <Td className="whitespace-nowrap text-xs">
                {new Date(e.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
              </Td>
              <Td className="font-mono text-xs">{e.operation}</Td>
              <Td className="text-xs">{e.actor_label ?? (e.actor_id ? `${e.actor_id.slice(0, 8)}…` : "system")}</Td>
              <Td className="text-xs">
                {e.target_type ?? "—"}
                {e.target_id && <span className="ml-1 font-mono text-charcoal/40">{e.target_id.slice(0, 8)}…</span>}
              </Td>
              <Td className="max-w-72 truncate font-mono text-xs text-charcoal/50">
                {e.changes ? JSON.stringify(e.changes) : "—"}
              </Td>
            </tr>
          ))}
        </DataTable>
      </AdminSection>

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="mt-4 flex items-center justify-center gap-1">
          {page.page > 1 && (
            <a href={hrefFor(page.page - 1)} className="rounded-md px-3 py-1.5 text-sm text-charcoal hover:bg-soft-green">← Prev</a>
          )}
          <span className="px-3 text-sm text-charcoal/60">Page {page.page} of {totalPages}</span>
          {page.page < totalPages && (
            <a href={hrefFor(page.page + 1)} className="rounded-md px-3 py-1.5 text-sm text-charcoal hover:bg-soft-green">Next →</a>
          )}
        </nav>
      )}
    </div>
  );
}
