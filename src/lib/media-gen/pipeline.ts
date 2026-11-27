import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { DbClient } from "@/lib/db/client";
import { getImageGenerationProvider } from "./provider";
import { isImageGenerationReady } from "./config";
import { isAllowedAspectRatio, validateImageBytes } from "./image-validate";

/**
 * SPEC-05A media pipeline. All transitions go through the SECURITY DEFINER
 * lifecycle functions — direct status writes are impossible by column grant.
 * The caller's session client is used throughout so RLS + has_permission()
 * enforce authorization; no service-role client appears here.
 *
 * Flow (both manual upload and AI generation):
 *   insert (requested) → begin_generation → upload to PRIVATE staging bucket
 *   → mark_staged → submit_for_review → [human review] → publish
 * Nothing in a staging bucket is publicly reachable.
 */

export const MEDIA_CATEGORIES = [
  "lifestyle",
  "category",
  "mascot",
  "editorial_illustration",
] as const;
export type MediaCategory = (typeof MEDIA_CATEGORIES)[number];

const ALLOWED_MIME = new Set(["image/webp", "image/png", "image/jpeg", "image/avif"]);
const MAX_BYTES = 10 * 1024 * 1024; // matches bucket file_size_limit

/** Category → private staging bucket (mirrors the public target family). */
export function stagingBucketFor(category: MediaCategory): string {
  return category === "category" ? "product-media-staging" : "editorial-media-staging";
}

export function publicBucketFor(category: MediaCategory): string {
  return category === "category" ? "product-media" : "editorial-media";
}

export function extForMime(mime: string): string {
  switch (mime) {
    case "image/png":
      return "png";
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    case "image/avif":
      return "avif";
    default:
      return "bin";
  }
}

export interface StageableImage {
  bytes: Uint8Array;
  mimeType: string;
  widthPx?: number | null;
  heightPx?: number | null;
}

export interface AssetInsertInput {
  category: MediaCategory;
  /** Set by the pipeline entry point — callers never choose this. */
  source?: "ai_generated" | "manual_upload";
  idempotencyKey: string;
  promptText?: string | null;
  promptVersion?: string | null;
  provider?: string | null;
  model?: string | null;
  requestSettings?: Record<string, unknown> | null;
  estimatedCostMinor?: number | null;
  altText?: string | null;
  attribution?: string | null;
  licenseProvenance?: string | null;
  intendedPlacement?: string | null;
}

async function insertAsset(db: DbClient, input: AssetInsertInput): Promise<string> {
  const { data, error } = await db
    .from("media_generation_assets")
    .insert({
      category: input.category,
      source: input.source ?? "ai_generated",
      idempotency_key: input.idempotencyKey,
      prompt_text: input.promptText ?? null,
      prompt_version: input.promptVersion ?? null,
      provider: input.provider ?? null,
      model: input.model ?? null,
      request_settings: (input.requestSettings ?? null) as never,
      estimated_cost_minor: input.estimatedCostMinor ?? null,
      alt_text: input.altText ?? null,
      attribution: input.attribution ?? null,
      license_provenance: input.licenseProvenance ?? null,
      intended_placement: input.intendedPlacement ?? null,
      created_by: null, // bound server-side where the RPC supports it; RLS uses auth.uid()
    })
    .select("id")
    .single();
  if (error) throw new Error(`asset insert failed: ${error.message}`);
  return data.id as string;
}

async function rpc(db: DbClient, fn: string, args: Record<string, unknown>) {
  const { error } = await db.rpc(fn as never, args as never);
  if (error) throw new Error(`${fn}: ${error.message}`);
}

/**
 * Shared tail of the pipeline: assumes the asset is already 'generating'.
 * Uploads bytes to the private staging bucket, marks staged and submits
 * for human review.
 */
async function uploadStageSubmit(
  db: DbClient,
  assetId: string,
  category: MediaCategory,
  image: StageableImage,
  actualCostMinor: number | null,
): Promise<{ stagingBucket: string; stagingPath: string }> {
  if (!ALLOWED_MIME.has(image.mimeType)) {
    throw new Error(`unsupported mime type: ${image.mimeType}`);
  }
  if (image.bytes.byteLength === 0 || image.bytes.byteLength > MAX_BYTES) {
    throw new Error("image size outside allowed bounds");
  }

  const stagingBucket = stagingBucketFor(category);
  const stagingPath = `${category}/${assetId}/${randomUUID()}.${extForMime(image.mimeType)}`;
  const { error: uploadError } = await db.storage
    .from(stagingBucket)
    .upload(stagingPath, image.bytes, { contentType: image.mimeType, upsert: false });
  if (uploadError) {
    await rpc(db, "media_asset_mark_failed", { p_asset_id: assetId, p_error_class: "storage_upload" });
    throw new Error(`staging upload failed: ${uploadError.message}`);
  }

  const hash = createHash("sha256").update(image.bytes).digest("hex");
  await rpc(db, "media_asset_mark_staged", {
    p_asset_id: assetId,
    p_staging_bucket: stagingBucket,
    p_staging_path: stagingPath,
    p_content_hash: hash,
    p_mime_type: image.mimeType,
    p_byte_size: image.bytes.byteLength,
    p_width_px: image.widthPx ?? null,
    p_height_px: image.heightPx ?? null,
    p_actual_cost_minor: actualCostMinor,
  });
  await rpc(db, "media_asset_submit_for_review", { p_asset_id: assetId });
  return { stagingBucket, stagingPath };
}

/**
 * Manual upload path — works with NO AI credentials. The file bytes come
 * from the staff upload form; everything else is identical to generation.
 */
export async function stageManualUpload(
  db: DbClient,
  input: AssetInsertInput & { image: StageableImage },
): Promise<{ assetId: string }> {
  // Validate decoded bytes — the claimed MIME is never trusted. The sniffed
  // format becomes the recorded mime_type.
  const check = validateImageBytes(input.image.bytes, input.image.mimeType);
  if (!check.ok || !check.info) {
    throw new Error(`invalid image: ${check.error ?? "unrecognized"}`);
  }
  const image: StageableImage = {
    ...input.image,
    mimeType: check.info.mimeType,
    widthPx: check.info.widthPx,
    heightPx: check.info.heightPx,
  };
  const assetId = await insertAsset(db, { ...input, source: "manual_upload" });
  try {
    await rpc(db, "media_asset_begin_generation", { p_asset_id: assetId });
    await uploadStageSubmit(db, assetId, input.category, image, null);
  } catch (err) {
    // If the failure happened before begin_generation the asset stays
    // 'requested' — mark_failed only applies pre-staging states.
    try {
      await rpc(db, "media_asset_mark_failed", {
        p_asset_id: assetId,
        p_error_class: err instanceof Error ? err.message.slice(0, 120) : "unknown",
      });
    } catch {
      /* already transitioned — leave state as-is */
    }
    throw err;
  }
  return { assetId };
}

export interface GenerationRequest {
  category: MediaCategory;
  prompt: string;
  aspectRatio?: string;
  estimatedCostMinor: number;
  promptVersion?: string | null;
  altText?: string | null;
  attribution?: string | null;
  licenseProvenance?: string | null;
  intendedPlacement?: string | null;
}

/**
 * Controlled AI generation. Fails closed at every layer: env flag, provider
 * row, credentials, atomic budget reservation, then the normal staging and
 * human-review pipeline. No paid call is possible without all gates open.
 */
export async function generateImageAsset(
  db: DbClient,
  req: GenerationRequest,
): Promise<{ assetId: string }> {
  if (!(await isImageGenerationReady(db))) {
    throw new Error(
      "image generation is disabled (requires env flag, enabled provider, credentials and budget)",
    );
  }
  const provider = getImageGenerationProvider();
  if (!provider) {
    throw new Error("image generation provider is not configured");
  }
  if (!req.prompt.trim()) throw new Error("prompt is required");
  if (req.estimatedCostMinor <= 0) {
    throw new Error("a positive estimated cost is required for budget reservation");
  }
  const aspect = req.aspectRatio ?? "1:1";
  if (!isAllowedAspectRatio(aspect)) {
    throw new Error(`unsupported aspect ratio: ${aspect}`);
  }

  const assetId = await insertAsset(db, {
    category: req.category,
    source: "ai_generated",
    idempotencyKey: `gen-${randomUUID()}`,
    promptText: req.prompt,
    promptVersion: req.promptVersion ?? null,
    provider: provider.key,
    model: null,
    requestSettings: { aspectRatio: aspect },
    estimatedCostMinor: req.estimatedCostMinor,
    altText: req.altText ?? null,
    attribution: req.attribution ?? null,
    licenseProvenance: req.licenseProvenance ?? null,
    intendedPlacement: req.intendedPlacement ?? null,
  });

  // Atomic reservation bound to THIS asset + requester — concurrent
  // requests cannot exceed the configured caps (DB advisory lock).
  const { data: usageEventId, error: reserveError } = await db.rpc(
    "media_generation_budget_reserve" as never,
    {
      p_estimated_cost_minor: req.estimatedCostMinor,
      p_currency: "USD",
      p_media_asset_id: assetId,
    } as never,
  );
  if (reserveError || !usageEventId) {
    await rpc(db, "media_asset_mark_failed", {
      p_asset_id: assetId,
      p_error_class: "budget_reserve",
    }).catch(() => undefined);
    throw new Error(
      `budget reservation failed: ${reserveError?.message ?? "no reservation returned"}`,
    );
  }

  let providerSucceeded = false;
  try {
    await rpc(db, "media_asset_begin_generation", { p_asset_id: assetId });

    const image = await provider.generate(req.prompt, aspect);
    providerSucceeded = true;

    // Re-validate decoded bytes — provider claims are not trusted.
    const check = validateImageBytes(image.bytes, image.mimeType);
    if (!check.ok) {
      throw new Error(`provider image failed validation: ${check.error}`);
    }
    // Unknown actual cost → conservatively retain the estimate.
    const accountedCost = image.actualCostMinor ?? req.estimatedCostMinor;
    await uploadStageSubmit(db, assetId, req.category, {
      bytes: image.bytes,
      mimeType: check.info!.mimeType,
      widthPx: check.info!.widthPx,
      heightPx: check.info!.heightPx,
    }, accountedCost);

    await rpc(db, "media_generation_budget_reconcile", {
      p_usage_event_id: usageEventId,
      p_status: "succeeded",
      p_actual_cost_minor: accountedCost,
    });
    return { assetId };
  } catch (err) {
    if (assetId) {
      try {
        await rpc(db, "media_asset_mark_failed", {
          p_asset_id: assetId,
          p_error_class: err instanceof Error ? err.message.slice(0, 120) : "unknown",
        });
      } catch {
        /* transition already moved on */
      }
    }
    try {
      await rpc(db, "media_generation_budget_reconcile", {
        p_usage_event_id: usageEventId,
        // Provider API failure before billing → failed at no cost.
        // Provider succeeded but staging/DB failed → the generation WAS
        // billed: record success at the conservative estimated cost.
        p_status: providerSucceeded ? "succeeded" : "failed",
        p_actual_cost_minor: providerSucceeded ? req.estimatedCostMinor : null,
      });
    } catch {
      /* reservation may already be settled */
    }
    throw err;
  }
}

/** Human review decision — bound to auth.uid() inside the RPC. */
export async function reviewAsset(
  db: DbClient,
  assetId: string,
  decision: "approved" | "rejected",
  reason?: string,
): Promise<void> {
  await rpc(db, "review_media_asset", {
    p_asset_id: assetId,
    p_decision: decision,
    p_reason: reason ?? null,
  });
}

/**
 * Publication: copies the staged object into the public bucket, then marks
 * the asset published. If the DB marker fails the public copy is removed so
 * an approved-but-unpublished asset can never be reachable.
 */
export async function publishAsset(
  db: DbClient,
  asset: {
    id: string;
    category: MediaCategory;
    status?: string | null;
    staging_bucket: string | null;
    staging_path: string | null;
    content_hash?: string | null;
    mime_type: string | null;
  },
): Promise<{ publicBucket: string; publicPath: string }> {
  // Pre-checks mirror the DB rules so we never create a public copy for an
  // asset that cannot be published (the RPC re-checks everything anyway).
  if (asset.status !== undefined && asset.status !== "approved") {
    throw new Error(`asset is not approved (status: ${asset.status ?? "unknown"})`);
  }
  if (!asset.staging_bucket || !asset.staging_path) {
    throw new Error("asset has no staged content");
  }
  if (asset.content_hash === null) {
    throw new Error("asset lacks a content hash");
  }
  const publicBucket = publicBucketFor(asset.category);
  const publicPath = `${asset.category}/${asset.id}/published.${extForMime(asset.mime_type ?? "image/png")}`;

  const { data: blob, error: downloadError } = await db.storage
    .from(asset.staging_bucket)
    .download(asset.staging_path);
  if (downloadError || !blob) {
    throw new Error(`staging download failed: ${downloadError?.message ?? "empty"}`);
  }

  const bytes = new Uint8Array(await blob.arrayBuffer());
  const { error: uploadError } = await db.storage
    .from(publicBucket)
    .upload(publicPath, bytes, {
      contentType: asset.mime_type ?? "application/octet-stream",
      upsert: false,
    });
  if (uploadError) throw new Error(`public upload failed: ${uploadError.message}`);

  try {
    await rpc(db, "publish_media_asset", {
      p_asset_id: asset.id,
      p_public_bucket: publicBucket,
      p_public_path: publicPath,
    });
  } catch (err) {
    // Roll back the public copy — approval alone must never expose content.
    const { error: removeError } = await db.storage
      .from(publicBucket)
      .remove([publicPath]);
    if (removeError) {
      // Cleanup failed — record the orphan so ops can remove it safely.
      // media_asset_record_orphan refuses published assets, so this can
      // never orphan a live publication.
      try {
        await rpc(db, "media_asset_record_orphan", {
          p_asset_id: asset.id,
          p_public_bucket: publicBucket,
          p_public_path: publicPath,
          p_reason: `publish rollback failed: ${removeError.message}`.slice(0, 120),
        });
      } catch {
        /* orphan recording itself failed — logged server-side via audit */
      }
    }
    throw err;
  }
  return { publicBucket, publicPath };
}
