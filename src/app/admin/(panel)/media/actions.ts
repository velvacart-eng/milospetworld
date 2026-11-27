"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createDbClient } from "@/lib/db/client";
import { hasPerm } from "@/lib/admin/media";
import {
  MEDIA_CATEGORIES,
  cleanupOrphanedPublicObjects,
  generateImageAsset,
  publishAsset,
  reviewAsset,
  stageManualUpload,
  type MediaCategory,
} from "@/lib/media-gen/pipeline";
import { isImageGenerationReady } from "@/lib/media-gen/config";

export interface MediaActionState {
  error?: string;
  message?: string;
}

function category(value: FormDataEntryValue | null): MediaCategory {
  const v = String(value ?? "");
  if ((MEDIA_CATEGORIES as readonly string[]).includes(v)) return v as MediaCategory;
  throw new Error("invalid media category");
}

/** Manual upload — no AI credentials required. */
export async function uploadMediaAction(
  _prev: MediaActionState,
  formData: FormData,
): Promise<MediaActionState> {
  const db = await createDbClient();
  if (!db) return { error: "Database is not configured." };
  if (!(await hasPerm(db, "media.manage"))) {
    return { error: "You do not have media.manage permission." };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose an image file to upload." };
  }
  if (file.size > 10 * 1024 * 1024) return { error: "File exceeds the 10 MB limit." };
  const allowed = new Set(["image/png", "image/jpeg", "image/webp", "image/avif"]);
  if (!allowed.has(file.type)) {
    return { error: "Only PNG, JPEG, WebP or AVIF images are allowed." };
  }

  try {
    const cat = category(formData.get("category"));
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { assetId } = await stageManualUpload(db, {
      category: cat,
      image: { bytes, mimeType: file.type },
      idempotencyKey: `upload-${crypto.randomUUID()}`,
      altText: String(formData.get("alt_text") ?? "").trim() || null,
      attribution: String(formData.get("attribution") ?? "").trim() || null,
      licenseProvenance:
        String(formData.get("license_provenance") ?? "").trim() || "staff-upload",
      intendedPlacement: String(formData.get("intended_placement") ?? "").trim() || null,
    });
    revalidatePath("/admin/media");
    return { message: `Asset ${assetId} staged and submitted for review.` };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Upload failed." };
  }
}

/** Controlled AI generation — fails closed unless every gate is open. */
export async function generateMediaAction(
  _prev: MediaActionState,
  formData: FormData,
): Promise<MediaActionState> {
  const db = await createDbClient();
  if (!db) return { error: "Database is not configured." };
  if (!(await hasPerm(db, "media.generate")) && !(await hasPerm(db, "media.manage"))) {
    return { error: "You do not have permission to trigger generation." };
  }
  if (!(await isImageGenerationReady(db))) {
    return {
      error:
        "Image generation is disabled. It requires IMAGE_GENERATION_ENABLED=true, an enabled provider, credentials, and a positive monthly budget.",
    };
  }

  const prompt = String(formData.get("prompt") ?? "").trim();
  if (prompt.length < 10) return { error: "Prompt must be at least 10 characters." };
  if (prompt.length > 2000) return { error: "Prompt exceeds 2000 characters." };
  // No client-supplied cost: the estimate is derived server-side from the
  // configured provider/model pricing (ai_models.image_cost_minor).

  try {
    const { assetId } = await generateImageAsset(db, {
      category: category(formData.get("category")),
      prompt,
      aspectRatio: String(formData.get("aspect_ratio") ?? "1:1"),
      promptVersion: "v1",
      altText: String(formData.get("alt_text") ?? "").trim() || null,
      attribution: String(formData.get("attribution") ?? "").trim() || null,
      licenseProvenance:
        String(formData.get("license_provenance") ?? "").trim() || "ai-generated",
      intendedPlacement: String(formData.get("intended_placement") ?? "").trim() || null,
    });
    revalidatePath("/admin/media");
    return { message: `Generation ${assetId} staged and submitted for review.` };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Generation failed." };
  }
}

/** Human review — media.approve only; reason required for rejection. */
export async function reviewMediaAction(formData: FormData): Promise<void> {
  const db = await createDbClient();
  if (!db) redirect("/admin/login?error=forbidden");
  if (!(await hasPerm(db, "media.approve"))) redirect("/admin/login?error=forbidden");

  const assetId = String(formData.get("asset_id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const reason = String(formData.get("reason") ?? "").trim() || undefined;
  if (!assetId || (decision !== "approved" && decision !== "rejected")) {
    redirect("/admin/media?error=invalid");
  }
  try {
    await reviewAsset(db, assetId, decision, reason);
  } catch {
    redirect("/admin/media?error=review-failed");
  }
  revalidatePath("/admin/media");
  redirect("/admin/media");
}

/** Publish an approved asset — copies staging → public bucket first. */
export async function publishMediaAction(formData: FormData): Promise<void> {
  const db = await createDbClient();
  if (!db) redirect("/admin/login?error=forbidden");
  if (!(await hasPerm(db, "media.approve"))) redirect("/admin/login?error=forbidden");

  const assetId = String(formData.get("asset_id") ?? "");
  if (!assetId) redirect("/admin/media?error=invalid");
  const { data: asset } = await db
    .from("media_generation_assets")
    .select("id,category,status,staging_bucket,staging_path,content_hash,mime_type")
    .eq("id", assetId)
    .maybeSingle();
  if (!asset) redirect("/admin/media?error=not-found");

  try {
    await publishAsset(db, {
      id: asset.id,
      category: asset.category as MediaCategory,
      status: asset.status,
      staging_bucket: asset.staging_bucket,
      staging_path: asset.staging_path,
      content_hash: asset.content_hash,
      mime_type: asset.mime_type,
    });
  } catch {
    redirect("/admin/media?error=publish-failed");
  }
  revalidatePath("/admin/media");
  redirect("/admin/media");
}

/** Remove recorded orphan public objects — media.manage or media.approve. */
export async function cleanupOrphansAction(): Promise<void> {
  const db = await createDbClient();
  if (!db) redirect("/admin/login?error=forbidden");
  if (!(await hasPerm(db, "media.manage")) && !(await hasPerm(db, "media.approve"))) {
    redirect("/admin/login?error=forbidden");
  }
  try {
    await cleanupOrphanedPublicObjects();
  } catch {
    redirect("/admin/media?error=cleanup-failed");
  }
  revalidatePath("/admin/media");
  redirect("/admin/media?message=orphans-cleaned");
}
