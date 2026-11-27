import { ChevronRight } from "lucide-react";
import { Breadcrumb, type BreadcrumbItem } from "@/components/ui/breadcrumb";

export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
}: {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
}) {
  const items: BreadcrumbItem[] = [
    { label: "Admin", href: "/admin" },
    ...(breadcrumbs ?? []),
    { label: title },
  ];
  return (
    <div className="mb-6">
      <Breadcrumb items={items} className="mb-2" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-black tracking-[-0.015em] text-charcoal">{title}</h1>
          {description && <p className="mt-1 text-sm text-charcoal/60">{description}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/** Section heading used inside admin pages (h2 level). */
export function AdminSection({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-white shadow-card">
      <header className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="font-heading text-base font-semibold text-charcoal">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-charcoal/60">{description}</p>}
        </div>
        {actions}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

const STATUS_STYLES: Record<string, string> = {
  // lifecycle / editorial / safety / research / offer / program statuses
  draft: "bg-stone-100 text-stone-600",
  active: "bg-emerald-100 text-emerald-800",
  published: "bg-emerald-100 text-emerald-800",
  approved: "bg-emerald-100 text-emerald-800",
  cleared: "bg-emerald-100 text-emerald-800",
  complete: "bg-emerald-100 text-emerald-800",
  succeeded: "bg-emerald-100 text-emerald-800",
  verified: "bg-emerald-100 text-emerald-800",
  in_review: "bg-blue-100 text-blue-800",
  in_progress: "bg-blue-100 text-blue-800",
  in_research: "bg-blue-100 text-blue-800",
  queued: "bg-blue-100 text-blue-800",
  assigned: "bg-blue-100 text-blue-800",
  under_review: "bg-amber-100 text-amber-800",
  evidence_gathered: "bg-amber-100 text-amber-800",
  not_started: "bg-stone-100 text-stone-500",
  not_applicable: "bg-stone-100 text-stone-500",
  unknown: "bg-stone-100 text-stone-500",
  paused: "bg-amber-100 text-amber-800",
  changes_requested: "bg-amber-100 text-amber-800",
  blocked: "bg-red-100 text-red-800",
  flagged: "bg-red-100 text-red-800",
  critical: "bg-red-100 text-red-800",
  high: "bg-red-100 text-red-800",
  failed: "bg-red-100 text-red-800",
  rejected: "bg-red-100 text-red-800",
  dead: "bg-red-100 text-red-800",
  expired: "bg-stone-200 text-stone-600",
  archived: "bg-stone-200 text-stone-600",
  discontinued: "bg-stone-200 text-stone-600",
  terminated: "bg-stone-200 text-stone-600",
  superseded: "bg-stone-200 text-stone-600",
  cancelled: "bg-stone-200 text-stone-600",
  resolved: "bg-emerald-100 text-emerald-800",
  mitigated: "bg-amber-100 text-amber-800",
  dismissed: "bg-stone-200 text-stone-600",
  false_positive: "bg-stone-200 text-stone-600",
  accepted_risk: "bg-amber-100 text-amber-800",
  running: "bg-blue-100 text-blue-800",
  leased: "bg-blue-100 text-blue-800",
  open: "bg-amber-100 text-amber-800",
  unverified: "bg-stone-100 text-stone-500",
  pending: "bg-amber-100 text-amber-800",
  conditional: "bg-amber-100 text-amber-800",
  prohibited: "bg-red-100 text-red-800",
  allowed: "bg-emerald-100 text-emerald-800",
  low: "bg-stone-100 text-stone-600",
  medium: "bg-amber-100 text-amber-800",
  primary: "bg-blue-100 text-blue-800",
};

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const key = (status ?? "unknown").toLowerCase();
  const cls = STATUS_STYLES[key] ?? "bg-stone-100 text-stone-600";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}
    >
      {(status ?? "unknown").replace(/_/g, " ")}
    </span>
  );
}

/** Simple server-rendered data table with consistent styling. */
export function DataTable({
  head,
  children,
  empty,
}: {
  head: React.ReactNode[];
  children: React.ReactNode;
  empty?: React.ReactNode;
}) {
  const rows = Array.isArray(children) ? children : [children];
  const hasRows = rows.some((r) => r !== null && r !== undefined && r !== false);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-border text-left">
            {head.map((h, i) => (
              <th
                key={i}
                scope="col"
                className="px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-charcoal/50"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {hasRows ? children : (
            <tr>
              <td colSpan={head.length} className="px-3 py-10 text-center text-charcoal/50">
                {empty ?? "No records."}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-2.5 align-top text-charcoal/80 ${className}`}>{children}</td>;
}

export { ChevronRight };
