import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { getDashboardMetrics, type MetricResult } from "@/lib/admin/dashboard";
import { PageHeader } from "@/components/admin/page-header";

export const dynamic = "force-dynamic";

function MetricCard({
  label,
  metric,
  href,
}: {
  label: string;
  metric: MetricResult;
  href?: string;
}) {
  const inner = (
    <div className="rounded-xl border border-border bg-white p-4 shadow-card transition-colors hover:border-primary/30">
      <p className="text-xs font-semibold uppercase tracking-wide text-charcoal/50">{label}</p>
      <p className="mt-1 font-heading text-2xl font-bold text-charcoal">
        {metric.status === "ok" ? metric.value.toLocaleString() : "—"}
      </p>
      {metric.status === "unavailable" && (
        <p className="mt-0.5 text-[11px] text-charcoal/40">Unavailable</p>
      )}
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default async function AdminDashboardPage() {
  const session = await requireAdminArea("/admin");
  const db = await createDbClient();

  if (!db) {
    return (
      <div>
        <PageHeader title="Dashboard" />
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Supabase is not configured — set environment variables to enable the admin backend.
        </p>
      </div>
    );
  }

  const perms = await getPermissions(db);
  const m = await getDashboardMetrics(db, perms);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description={`Signed in as ${session.email ?? session.userId}`}
      />

      {/* Catalogue metrics */}
      <h2 className="mb-3 font-heading text-sm font-semibold uppercase tracking-wide text-charcoal/50">
        Catalogue
      </h2>
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <MetricCard label="Total products" metric={m.products.total} href="/admin/products" />
        <MetricCard label="Published" metric={m.products.published} href="/admin/products?editorial=published" />
        <MetricCard label="Drafts" metric={m.products.draft} href="/admin/products?lifecycle=draft" />
        <MetricCard label="Awaiting review" metric={m.products.awaitingReview} href="/admin/products?editorial=in_review" />
        <MetricCard label="Safety blocked" metric={m.products.safetyBlocked} href="/admin/safety" />
      </div>

      {/* Content & commercial health */}
      <h2 className="mb-3 font-heading text-sm font-semibold uppercase tracking-wide text-charcoal/50">
        Content &amp; commercial
      </h2>
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <MetricCard label="Pending content reviews" metric={m.pendingContentReviews} href="/admin/review" />
        <MetricCard label="Active offers" metric={m.activeOffers} href="/admin/affiliates" />
        <MetricCard label="Missing affiliate links" metric={m.missingAffiliateLinks} href="/admin/affiliates" />
        <MetricCard label="Clicks (7 days)" metric={m.recentClicks7d} href="/admin/analytics" />
        <MetricCard label="Media awaiting approval" metric={m.mediaAwaitingApproval} href="/admin/media" />
      </div>

      {/* Workflow metrics */}
      <h2 className="mb-3 font-heading text-sm font-semibold uppercase tracking-wide text-charcoal/50">
        Work queues
      </h2>
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <MetricCard label="Open research tasks" metric={m.researchTasks} href="/admin/research" />
        <MetricCard label="Editorial in review" metric={m.pendingEditorial} href="/admin/editorial" />
        <MetricCard label="Approved affiliate programs" metric={m.approvedAffiliatePrograms} href="/admin/affiliates" />
        {m.aiBudget && (
          <div className="rounded-xl border border-border bg-white p-4 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wide text-charcoal/50">
              AI budget (month)
            </p>
            <p className="mt-1 font-heading text-2xl font-bold text-charcoal">
              {m.aiBudget.monthSpend.status === "ok"
                ? `${((m.aiBudget.monthSpend.value ?? 0) / 100).toFixed(2)}`
                : "—"}
              <span className="ml-1 text-sm font-normal text-charcoal/50">
                / {m.aiBudget.monthlyLimit.status === "ok"
                  ? `${((m.aiBudget.monthlyLimit.value ?? 0) / 100).toFixed(2)}`
                  : "—"}{" "}
                {m.aiBudget.currency ?? ""}
              </span>
            </p>
          </div>
        )}
      </div>

      {/* Management shortcuts */}
      <h2 className="mb-3 font-heading text-sm font-semibold uppercase tracking-wide text-charcoal/50">
        Manage
      </h2>
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {(
          [
            ["Review & publish", "/admin/review", "Approve drafts, v2 updates, comparisons"],
            ["Products", "/admin/products", "Add/edit products, offers, media"],
            ["New product", "/admin/products/new", "Create a catalogue entry"],
            ["Affiliates", "/admin/affiliates", "URLs, prices, CSV import/export"],
            ["SEO", "/admin/seo", "Meta titles, descriptions, freshness"],
            ["Media", "/admin/media", "Upload & approve images"],
          ] as [string, string, string][]
        ).map(([label, href, desc]) => (
          <Link
            key={href}
            href={href}
            className="group rounded-xl border border-border bg-white p-4 shadow-card transition-colors hover:border-primary/30"
          >
            <p className="flex items-center justify-between font-heading text-sm font-semibold text-charcoal group-hover:text-primary">
              {label}
              <ArrowRight className="h-3.5 w-3.5 text-charcoal/30 transition-transform group-hover:translate-x-0.5" />
            </p>
            <p className="mt-1 text-xs text-charcoal/50">{desc}</p>
          </Link>
        ))}
      </div>

      {/* Recent activity */}
      {m.recentActivity.length > 0 && (
        <section className="rounded-xl border border-border bg-white shadow-card">
          <header className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="font-heading text-base font-semibold text-charcoal">Recent activity</h2>
            <Link
              href="/admin/audit"
              className="flex items-center gap-1 text-sm text-primary hover:underline"
            >
              View audit log <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </header>
          <ul className="divide-y divide-border">
            {m.recentActivity.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
                <span className="font-mono text-xs text-charcoal/70">{a.operation}</span>
                {a.targetType && (
                  <span className="text-xs text-charcoal/40">on {a.targetType}</span>
                )}
                <span className="ml-auto text-xs text-charcoal/40">
                  {a.actorLabel ?? "system"} · {fmtDate(a.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
