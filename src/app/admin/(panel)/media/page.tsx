import Image from "next/image";
import Link from "next/link";
import { createDbClient } from "@/lib/db/client";
import { hasPerm, listMediaAssets, stagingPreviewUrl } from "@/lib/admin/media";
import { isImageGenerationReady } from "@/lib/media-gen/config";
import { cleanupOrphansAction, publishMediaAction, reviewMediaAction } from "./actions";
import { GenerateForm, UploadForm } from "./media-forms";
import { PageHeader, StatusBadge } from "@/components/admin/page-header";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { MediaAsset } from "@/lib/admin/media";

export const dynamic = "force-dynamic";

const STATUSES = [
  "requested", "generating", "staged", "awaiting_review",
  "approved", "rejected", "published", "failed",
] as const;
const CATEGORIES = [
  "lifestyle", "category", "mascot", "editorial_illustration",
] as const;

function fmtDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—";
}

export default async function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; status?: string; category?: string; q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const { error } = params;
  const db = await createDbClient();
  if (!db) {
    return <p className="text-sm text-amber-700">Supabase is not configured.</p>;
  }

  const page = Math.max(1, Number(params.page ?? "1") || 1);
  const filters = {
    status: STATUSES.includes(params.status as never) ? params.status : undefined,
    category: CATEGORIES.includes(params.category as never) ? params.category : undefined,
    q: params.q?.trim() || undefined,
    page,
    perPage: 20,
  };

  const [canManage, canApprove, canGenerate, genReady, assetPage] = await Promise.all([
    hasPerm(db, "media.manage"),
    hasPerm(db, "media.approve"),
    hasPerm(db, "media.generate"),
    isImageGenerationReady(db),
    // The page renders concurrently with the layout guard — an anonymous
    // request can reach this fetch. RLS denies it; degrade to an empty list.
    listMediaAssets(db, filters).catch(() => ({ items: [] as MediaAsset[], total: 0 })),
  ]);
  const assets = assetPage.items;

  // Orphaned public objects awaiting cleanup (staff-gated RPC).
  let orphans: { id: string; orphan_public_path: string | null }[] = [];
  try {
    const { data: orphanRows } = await db.rpc("media_asset_orphans" as never);
    orphans = (Array.isArray(orphanRows) ? orphanRows : []) as typeof orphans;
  } catch {
    orphans = [];
  }

  // Signed preview URLs for in-flight assets only (never for published —
  // those use the public URL).
  const previews = new Map<string, string | null>();
  await Promise.all(
    assets
      .filter((a) => ["staged", "awaiting_review", "approved"].includes(a.status))
      .slice(0, 20)
      .map(async (a) => {
        previews.set(a.id, await stagingPreviewUrl(db, a.staging_bucket, a.staging_path));
      }),
  );

  const errorMessages: Record<string, string> = {
    invalid: "Invalid request.",
    "review-failed": "Review failed — the asset may not be awaiting review.",
    "publish-failed": "Publish failed — check that the asset is approved and staged.",
    "not-found": "Asset not found.",
    "cleanup-failed": "Orphan cleanup failed — check server logs.",
  };

  const totalPages = Math.max(1, Math.ceil(assetPage.total / filters.perPage));
  const mediaQs = (overrides: Record<string, string>) => {
    const sp = new URLSearchParams();
    const merged = { status: filters.status, category: filters.category, q: filters.q, page: String(page), ...overrides };
    for (const [k, v] of Object.entries(merged)) if (v && v !== "") sp.set(k, v);
    const s = sp.toString();
    return `/admin/media${s ? `?${s}` : ""}`;
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Media studio"
        description="Controlled staging for product and brand imagery. Nothing becomes public until a reviewer approves it and it is explicitly published."
        breadcrumbs={[{ label: "Workspaces" }]}
      />

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {errorMessages[error] ?? "Action failed."}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {canManage && (
          <section className="rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="font-semibold">Manual upload</h2>
            <p className="mt-1 text-xs text-stone-500">
              Uploads go to a private staging bucket — never directly public.
            </p>
            <div className="mt-4">
              <UploadForm />
            </div>
          </section>
        )}

        {(canGenerate || canManage) && (
          <section className="rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="font-semibold">AI generation</h2>
            <p className="mt-1 text-xs text-stone-500">
              Budget-capped and disabled by default. Generated lifestyle imagery
              never replaces authentic branded product photography.
            </p>
            <div className="mt-4">
              <GenerateForm enabled={genReady} />
            </div>
          </section>
        )}
      </div>

      {orphans.length > 0 && (canManage || canApprove) && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold text-amber-900">
                {orphans.length} orphaned public object{orphans.length === 1 ? "" : "s"}
              </h2>
              <p className="mt-1 text-xs text-amber-800">
                Public copies left behind by failed publishes. Cleanup deletes the
                storage object only after re-verifying it is not actively published.
              </p>
            </div>
            <form action={cleanupOrphansAction}>
              <button
                type="submit"
                className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Clean up orphans
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Asset filters (SPEC-06 §18) */}
      <form method="get" action="/admin/media" className="flex flex-wrap items-end gap-2 rounded-xl border border-border bg-white p-3">
        <div className="min-w-44 flex-1">
          <label htmlFor="mq" className="sr-only">Search assets</label>
          <Input id="mq" name="q" type="search" placeholder="Search prompt, alt text, attribution…" defaultValue={filters.q ?? ""} />
        </div>
        <Select name="status" defaultValue={filters.status ?? ""} aria-label="Status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </Select>
        <Select name="category" defaultValue={filters.category ?? ""} aria-label="Category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}
        </Select>
        <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
          Filter
        </button>
        <Link href="/admin/media" className="px-2 py-2 text-sm text-charcoal/60 hover:underline">Reset</Link>
      </form>

      <section className="rounded-xl border border-border bg-white p-5 shadow-card">
        <h2 className="font-heading font-semibold text-charcoal">
          Asset queue <span className="text-sm font-normal text-charcoal/50">({assetPage.total.toLocaleString()})</span>
        </h2>
        {assets.length === 0 ? (
          <p className="mt-3 text-sm text-charcoal/50">No media assets match these filters.</p>
        ) : (
          <ul className="mt-4 divide-y divide-stone-100">
            {assets.map((a) => (
              <AssetRow
                key={a.id}
                asset={a}
                previewUrl={previews.get(a.id) ?? null}
                canApprove={canApprove}
                canManage={canManage}
              />
            ))}
          </ul>
        )}
        {totalPages > 1 && (
          <nav aria-label="Pagination" className="mt-4 flex items-center justify-center gap-1 border-t border-border pt-4">
            {page > 1 && (
              <Link href={mediaQs({ page: String(page - 1) })} className="rounded-md px-3 py-1.5 text-sm text-charcoal hover:bg-soft-green">← Prev</Link>
            )}
            <span className="px-3 text-sm text-charcoal/60">Page {page} of {totalPages}</span>
            {page < totalPages && (
              <Link href={mediaQs({ page: String(page + 1) })} className="rounded-md px-3 py-1.5 text-sm text-charcoal hover:bg-soft-green">Next →</Link>
            )}
          </nav>
        )}
      </section>
    </div>
  );
}

function AssetRow({
  asset: a,
  previewUrl,
  canApprove,
  canManage,
}: {
  asset: MediaAsset;
  previewUrl: string | null;
  canApprove: boolean;
  canManage: boolean;
}) {
  const publicUrl =
    a.status === "published" && a.public_bucket && a.public_path
      ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${a.public_bucket}/${a.public_path}`
      : null;
  const img = previewUrl ?? publicUrl;

  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
        {img ? (
          <Image src={img} alt={a.alt_text ?? "Media asset preview"} fill sizes="80px" className="object-cover" unoptimized />
        ) : (
          <span className="flex size-full items-center justify-center text-[10px] text-stone-400">no preview</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={a.status} />
          <span className="text-xs text-stone-500">{a.category}</span>
          <span className="text-xs text-stone-400">{String(a.source).replace(/_/g, " ")}</span>
        </div>
        <p className="mt-1 truncate text-sm text-stone-700">
          {a.prompt_text ?? a.staging_path ?? a.public_path ?? "—"}
        </p>
        <p className="mt-0.5 text-xs text-stone-400">
          {fmtDate(a.created_at)}
          {a.width_px && a.height_px ? ` · ${a.width_px}×${a.height_px}` : ""}
          {a.estimated_cost_minor !== null
            ? ` · est. $${(a.estimated_cost_minor / 100).toFixed(2)}`
            : ""}
          {a.actual_cost_minor !== null ? ` / actual $${(a.actual_cost_minor / 100).toFixed(2)}` : ""}
          {a.rejection_reason ? ` · rejected: ${a.rejection_reason}` : ""}
        </p>
      </div>

      <div className="flex shrink-0 flex-col gap-2">
        {a.status === "awaiting_review" && canApprove && (
          <>
            <form action={reviewMediaAction}>
              <input type="hidden" name="asset_id" value={a.id} />
              <input type="hidden" name="decision" value="approved" />
              <button type="submit" className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-semibold text-white">
                Approve
              </button>
            </form>
            <form action={reviewMediaAction} className="flex gap-1">
              <input type="hidden" name="asset_id" value={a.id} />
              <input type="hidden" name="decision" value="rejected" />
              <input
                name="reason"
                required
                placeholder="Reason"
                className="w-28 rounded-lg border border-stone-300 px-2 py-1 text-xs"
              />
              <button type="submit" className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white">
                Reject
              </button>
            </form>
          </>
        )}
        {a.status === "approved" && canApprove && (
          <form action={publishMediaAction}>
            <input type="hidden" name="asset_id" value={a.id} />
            <button type="submit" className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white">
              Publish
            </button>
          </form>
        )}
        {canManage && a.status === "rejected" && (
          <span className="text-xs text-stone-400">rejected — create a new asset to retry</span>
        )}
      </div>
    </li>
  );
}
