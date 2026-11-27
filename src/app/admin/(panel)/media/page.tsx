import Image from "next/image";
import { createDbClient } from "@/lib/db/client";
import { hasPerm, listMediaAssets, stagingPreviewUrl } from "@/lib/admin/media";
import { isImageGenerationReady } from "@/lib/media-gen/config";
import { cleanupOrphansAction, publishMediaAction, reviewMediaAction } from "./actions";
import { GenerateForm, UploadForm } from "./media-forms";
import type { MediaAsset } from "@/lib/admin/media";

export const dynamic = "force-dynamic";

const STATUS_STYLE: Record<string, string> = {
  requested: "bg-stone-100 text-stone-600",
  generating: "bg-blue-100 text-blue-800",
  staged: "bg-blue-100 text-blue-800",
  awaiting_review: "bg-amber-100 text-amber-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  published: "bg-emerald-100 text-emerald-800",
  failed: "bg-red-100 text-red-800",
};

function fmtDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—";
}

export default async function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const db = await createDbClient();
  if (!db) {
    return <p className="text-sm text-amber-700">Supabase is not configured.</p>;
  }

  const [canManage, canApprove, canGenerate, genReady, assets] = await Promise.all([
    hasPerm(db, "media.manage"),
    hasPerm(db, "media.approve"),
    hasPerm(db, "media.generate"),
    isImageGenerationReady(db),
    // The page renders concurrently with the layout guard — an anonymous
    // request can reach this fetch. RLS denies it; degrade to an empty list.
    listMediaAssets(db).catch(() => [] as MediaAsset[]),
  ]);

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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Media assets</h1>
        <p className="mt-1 text-sm text-stone-600">
          Controlled staging for product and brand imagery. Nothing becomes public
          until a reviewer approves it and it is explicitly published.
        </p>
      </div>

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

      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="font-semibold">Asset queue</h2>
        {assets.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">No media assets yet.</p>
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
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[a.status] ?? "bg-stone-100"}`}>
            {a.status.replace(/_/g, " ")}
          </span>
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
