"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import type { ReviewActionState } from "./actions";
import {
  bulkPublishContentAction,
  bulkRejectContentAction,
} from "./actions";

type Action = (prev: ReviewActionState, formData: FormData) => Promise<ReviewActionState>;

function Feedback({ state }: { state: ReviewActionState }) {
  if (state.error) return <p className="mt-1 text-xs font-medium text-red-700">{state.error}</p>;
  if (state.message) return <p className="mt-1 text-xs font-medium text-emerald-700">{state.message}</p>;
  return null;
}

/** Slug-confirmed publish control — one explicit decision per item. */
export function ConfirmPublish({
  action,
  slug,
  label = "Approve & publish",
  itemId,
}: {
  action: Action;
  slug: string;
  label?: string;
  itemId?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="flex flex-col gap-1">
      {itemId && <input type="hidden" name="item_id" value={itemId} />}
      <input type="hidden" name="slug" value={slug} />
      <input
        name="confirm"
        required
        placeholder={`type "${slug}"`}
        autoComplete="off"
        className="w-44 rounded-md border border-charcoal/20 px-2 py-1 text-xs"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Publishing…" : label}
      </button>
      <Feedback state={state} />
    </form>
  );
}

/** Reject control — requires a reason, records a 'rejected' review decision. */
export function RejectControl({ action, itemId, slug }: { action: Action; itemId: string; slug: string }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="item_id" value={itemId} />
      <input type="hidden" name="slug" value={slug} />
      <input
        name="reason"
        required
        placeholder="rejection reason"
        className="w-44 rounded-md border border-charcoal/20 px-2 py-1 text-xs"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
      >
        {pending ? "Recording…" : "Reject"}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export type QueueRow = {
  id: string;
  kind: string;
  slug: string;
  title: string;
  itemStatus: string;
  version: number | null;
  versionStatus: string | null;
  preview: string;
};

const KIND_LABEL: Record<string, string> = {
  product_assessment: "Assessment",
  buying_guide: "Buying guide",
  educational_guide: "Guide",
  journal_article: "Journal",
  customer_need_guide: "Need guide",
};

/**
 * Bulk editorial queue — multi-select with preview, bulk publish and bulk
 * reject. Every action still runs the full gated RPC chain per item as the
 * signed-in reviewer; this component only batches the form submission.
 */
export function BulkContentQueue({ rows, canPublish, canReject }: { rows: QueueRow[]; canPublish: boolean; canReject: boolean }) {
  const [kindFilter, setKindFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [bulkConfirm, setBulkConfirm] = useState("");
  const [publishState, setPublishState] = useState<ReviewActionState>({});
  const [rejectState, setRejectState] = useState<ReviewActionState>({});
  const [pending, startTransition] = useTransition();

  const kinds = useMemo(() => [...new Set(rows.map((r) => r.kind))], [rows]);
  const filtered = useMemo(
    () => rows.filter((r) =>
      (kindFilter === "all" || r.kind === kindFilter) &&
      (search === "" || r.title.toLowerCase().includes(search.toLowerCase()) || r.slug.includes(search.toLowerCase())),
    ),
    [rows, kindFilter, search],
  );

  function toggle(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }
  function toggleAll() {
    setSelected((s) => (s.size === filtered.length ? new Set() : new Set(filtered.map((r) => r.id))));
  }

  function run(action: typeof bulkPublishContentAction, extra?: Record<string, string>) {
    const fd = new FormData();
    for (const id of selected) fd.append("item_ids", id);
    for (const [k, v] of Object.entries(extra ?? {})) fd.append(k, v);
    startTransition(async () => {
      const res = await action({}, fd);
      if (action === bulkPublishContentAction) setPublishState(res); else setRejectState(res);
      const done = new Set((res.results ?? []).filter((r) => r.ok).map((r) => r.slug));
      if (done.size) {
        setSelected((s) => {
          const n = new Set(s);
          for (const row of rows) if (done.has(row.slug)) n.delete(row.id);
          return n;
        });
      }
    });
  }

  const allChecked = filtered.length > 0 && selected.size === filtered.length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title or slug…"
          className="w-56 rounded-md border border-charcoal/20 px-3 py-1.5 text-sm"
        />
        <select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value)}
          className="rounded-md border border-charcoal/20 px-3 py-1.5 text-sm"
        >
          <option value="all">All kinds ({rows.length})</option>
          {kinds.map((k) => <option key={k} value={k}>{KIND_LABEL[k] ?? k} ({rows.filter((r) => r.kind === k).length})</option>)}
        </select>
        <span className="text-sm text-charcoal/60">{filtered.length} shown · {selected.size} selected</span>
        <div className="ml-auto flex items-center gap-2">
          {canPublish && (
            <button
              type="button"
              disabled={pending || selected.size === 0 || bulkConfirm !== "BULK PUBLISH"}
              onClick={() => run(bulkPublishContentAction, { confirm: "BULK PUBLISH" })}
              className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {pending ? "Working…" : `Publish selected (${selected.size})`}
            </button>
          )}
          {canReject && (
            <button
              type="button"
              disabled={pending || selected.size === 0 || !reason.trim() || bulkConfirm !== "BULK REJECT"}
              onClick={() => run(bulkRejectContentAction, { confirm: "BULK REJECT", reason })}
              className="rounded-md border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              Reject selected ({selected.size})
            </button>
          )}
        </div>
      </div>
      {canReject && (
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Rejection reason (required for bulk reject)…"
          className="w-full max-w-md rounded-md border border-charcoal/20 px-3 py-1.5 text-sm"
        />
      )}
      <input
        value={bulkConfirm}
        onChange={(e) => setBulkConfirm(e.target.value)}
        placeholder='Type "BULK PUBLISH" or "BULK REJECT" to arm bulk actions'
        autoComplete="off"
        className="w-full max-w-md rounded-md border border-charcoal/20 px-3 py-1.5 font-mono text-sm"
      />

      {(publishState.results || rejectState.results) && (
        <div className="max-h-40 overflow-y-auto rounded-lg border border-border bg-white p-3 text-xs">
          {(publishState.results ?? rejectState.results ?? []).map((r, i) => (
            <p key={i} className={r.ok ? "text-emerald-700" : "text-red-700"}>
              {r.ok ? "✓" : "✗"} {r.slug} — {r.message}
            </p>
          ))}
          <p className="mt-1 font-semibold text-charcoal/70">{publishState.message ?? rejectState.message}</p>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-soft-green/60 text-left text-xs uppercase tracking-wide text-charcoal/60">
            <tr>
              <th className="px-3 py-2">
                <input type="checkbox" checked={allChecked} onChange={toggleAll} aria-label="Select all" />
              </th>
              <th className="px-3 py-2">Kind</th>
              <th className="px-3 py-2">Title</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className="border-t border-border align-top">
                <td className="px-3 py-2">
                  <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Select ${r.title}`} />
                </td>
                <td className="px-3 py-2"><span className="rounded-full bg-soft-green px-2 py-0.5 text-xs font-semibold text-primary">{KIND_LABEL[r.kind] ?? r.kind}</span></td>
                <td className="px-3 py-2">
                  <p className="font-semibold text-charcoal">{r.title}</p>
                  <p className="font-mono text-xs text-charcoal/50">{r.slug}{r.version ? ` · v${r.version}` : ""}</p>
                </td>
                <td className="px-3 py-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${r.versionStatus === "draft" ? "bg-amber-50 text-amber-800" : r.versionStatus ? "bg-blue-50 text-blue-800" : "bg-soft-green text-charcoal/60"}`}>
                    {r.versionStatus ?? r.itemStatus}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <button type="button" onClick={() => setExpanded(expanded === r.id ? null : r.id)} className="text-xs font-semibold text-primary hover:underline">
                    {expanded === r.id ? "Hide" : "Preview"}
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={5} className="px-3 py-6 text-center text-sm text-charcoal/50">No items match.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {expanded && (
        <div className="rounded-xl border border-border bg-white p-4">
          {(() => {
            const r = rows.find((x) => x.id === expanded);
            if (!r) return null;
            return (
              <>
                <p className="text-sm font-bold text-charcoal">{r.title}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-charcoal/80">{r.preview}</p>
                {r.preview.length >= 2000 && <p className="mt-2 text-xs text-charcoal/40">Preview truncated — open the editorial editor for the full version.</p>}
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}
