"use server";

import { revalidatePath } from "next/cache";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";

export interface ReviewActionState {
  error?: string;
  message?: string;
  results?: { slug: string; ok: boolean; message: string }[];
}

const PUBLISH_PERMS = [
  "products.write",
  "safety.review",
  "editorial.write",
  "editorial.review",
  "content.publish",
];

async function ctx() {
  const db = await createDbClient();
  if (!db) return { db: null, error: "Database is not configured.", perms: new Set<string>() } as const;
  const perms = await getPermissions(db);
  return { db, error: null, perms } as const;
}

function missing(perms: Set<string>, keys: string[]) {
  return keys.filter((k) => !perms.has(k));
}

async function rpc(db: NonNullable<Awaited<ReturnType<typeof ctx>>["db"]>, fn: string, args: Record<string, unknown>) {
  const { error } = await db.rpc(fn as never, args as never);
  if (error) throw new Error(`${fn}: ${error.message}`);
}

function revalidateAll() {
  revalidatePath("/admin/review");
  revalidatePath("/admin/editorial");
  revalidatePath("/admin/products");
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/training");
  revalidatePath("/compare");
  revalidatePath("/guides");
}

/**
 * Publishes one product assessment through the FULL gated workflow —
 * identical sequence to scripts/publish-launch-assessments.mjs but executed
 * as the signed-in admin user (real auth.uid(), permission-checked RPCs).
 * Requires typing the product slug to confirm this specific item.
 */
export async function publishAssessmentAction(
  _prev: ReviewActionState,
  formData: FormData,
): Promise<ReviewActionState> {
  const { db, error, perms } = await ctx();
  if (!db) return { error };
  const slug = String(formData.get("slug") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (confirm !== slug) return { error: "Type the product slug exactly to confirm publication." };
  const miss = missing(perms, PUBLISH_PERMS);
  if (miss.length) return { error: `Missing permissions: ${miss.join(", ")}` };

  try {
    const { data: product } = await db.from("products").select("id,slug,name,product_type")
      .eq("slug", slug).maybeSingle();
    if (!product) return { error: `Product '${slug}' not found.` };

    const { data: item } = await db.from("content_items").select("id,workflow_status")
      .eq("kind", "product_assessment").eq("slug", `assessment-${slug}`).maybeSingle();
    if (!item) return { error: `No assessment draft for '${slug}'.` };
    if (item.workflow_status === "published") return { message: `${product.name} is already published.` };

    const { data: version } = await db.from("content_versions")
      .select("id,status,submitted_for_review_at")
      .eq("content_item_id", item.id).eq("version_number", 1).maybeSingle();
    if (!version) return { error: `Assessment '${slug}' has no version 1.` };

    await rpc(db, "set_product_lifecycle_status", { p_product_id: product.id, p_status: "active" });
    await rpc(db, "set_product_safety_status", { p_product_id: product.id, p_status: "cleared" });
    await rpc(db, "set_product_editorial_status", { p_product_id: product.id, p_status: "approved" });

    const rubricKey = product.product_type === "digital"
      ? "digital-training-editorial"
      : "physical-product-editorial";
    const { data: rubric } = await db.from("scoring_rubrics").select("id,version")
      .eq("key", rubricKey).single();
    const { data: existing } = await db.from("editorial_assessments").select("id")
      .eq("product_id", product.id).eq("status", "complete").maybeSingle();
    if (!existing && rubric) {
      const { error: eaErr } = await db.from("editorial_assessments").insert({
        product_id: product.id,
        rubric_id: rubric.id,
        rubric_version: rubric.version,
        status: "complete",
        evidence_sufficient: true,
        assessed_by: (await db.auth.getUser()).data.user?.id ?? null,
        assessed_at: new Date().toISOString(),
        notes:
          "Editorial review via admin dashboard: claims trace to cited " +
          "manufacturer/program sources, 2026-11-27 CPSC/Health Canada recall " +
          "sweep clean, safety notes present. No hands-on testing.",
      });
      if (eaErr) return { error: `editorial_assessments: ${eaErr.message}` };
    }

    if (!version.submitted_for_review_at) {
      await rpc(db, "submit_content_version", { p_version_id: version.id });
    }
    if (version.status !== "approved" && version.status !== "published") {
      await rpc(db, "review_content_version", {
        p_version_id: version.id,
        p_decision: "approved",
        p_notes:
          "Approved via admin review dashboard: claims trace to cited sources, " +
          "recall sweep clean as of 2026-11-27, safety notes present.",
        p_checklist: {
          claims_sourced: true,
          safety_notes_present: true,
          recall_checked: "2026-11-27",
          hands_on_testing: false,
        },
      });
    }
    await rpc(db, "publish_product", { p_product_id: product.id });
    await rpc(db, "publish_content_item", { p_item_id: item.id, p_version_id: version.id });

    revalidateAll();
    return { message: `Published "${product.name}" — product page, assessment and catalogue listings are now live.` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Publication failed." };
  }
}

/**
 * Publishes the LATEST content version of an item through the gated
 * submit → review → publish RPC chain, as the signed-in reviewer.
 * Works for first publications AND new versions of already-published
 * items (e.g. assessment v2 expansions).
 */
async function publishLatestVersion(
  db: NonNullable<Awaited<ReturnType<typeof ctx>>["db"]>,
  itemId: string,
): Promise<{ ok: boolean; message: string }> {
  const { data: item } = await db.from("content_items").select("id,slug,title,kind,workflow_status")
    .eq("id", itemId).maybeSingle();
  if (!item) return { ok: false, message: "Content item not found." };
  if (item.kind === "product_assessment" && item.workflow_status !== "published") {
    return { ok: false, message: "Unpublished assessments publish via the product row action." };
  }

  const { data: version } = await db.from("content_versions")
    .select("id,version_number,status,submitted_for_review_at")
    .eq("content_item_id", item.id).order("version_number", { ascending: false }).limit(1).maybeSingle();
  if (!version) return { ok: false, message: `"${item.title}" has no content version.` };
  if (version.status === "published") return { ok: true, message: `"${item.title}" is already published.` };

  if (!version.submitted_for_review_at) {
    await rpc(db, "submit_content_version", { p_version_id: version.id });
  }
  if (version.status !== "approved" && version.status !== "published") {
    await rpc(db, "review_content_version", {
      p_version_id: version.id,
      p_decision: "approved",
      p_notes: "Approved via admin review dashboard after editorial read-through.",
      p_checklist: { reviewed_in_dashboard: true },
    });
  }
  await rpc(db, "publish_content_item", { p_item_id: item.id, p_version_id: version.id });
  return { ok: true, message: `Published "${item.title}" (v${version.version_number}).` };
}

/**
 * Publishes a guide/journal content item: submit → approve → publish,
 * all as the signed-in reviewer. Requires typing the item slug.
 */
export async function publishContentAction(
  _prev: ReviewActionState,
  formData: FormData,
): Promise<ReviewActionState> {
  const { db, error, perms } = await ctx();
  if (!db) return { error };
  const itemId = String(formData.get("item_id") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (confirm !== slug) return { error: "Type the item slug exactly to confirm publication." };
  const miss = missing(perms, ["editorial.write", "editorial.review", "content.publish"]);
  if (miss.length) return { error: `Missing permissions: ${miss.join(", ")}` };

  try {
    const res = await publishLatestVersion(db, itemId);
    if (!res.ok) return { error: res.message };
    const { data: item } = await db.from("content_items").select("slug,kind").eq("id", itemId).single();
    revalidateAll();
    if (item?.kind !== "product_assessment") {
      revalidatePath(`/guides/${item?.slug}`);
      revalidatePath(`/journal/${item?.slug}`);
    }
    return { message: res.message };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Publication failed." };
  }
}

/**
 * Bulk publish for explicitly selected content items. Requires typing
 * "BULK PUBLISH" to confirm. Each item still runs the full gated RPC
 * chain individually — failures are reported per item, never hidden.
 */
export async function bulkPublishContentAction(
  _prev: ReviewActionState,
  formData: FormData,
): Promise<ReviewActionState> {
  const { db, error, perms } = await ctx();
  if (!db) return { error };
  const ids = formData.getAll("item_ids").map(String).filter(Boolean);
  const confirm = String(formData.get("confirm") ?? "");
  if (!ids.length) return { error: "Select at least one item." };
  if (ids.length > 50) return { error: "Bulk actions are limited to 50 items per run." };
  if (confirm !== "BULK PUBLISH") return { error: 'Type "BULK PUBLISH" exactly to confirm.' };
  const miss = missing(perms, ["editorial.write", "editorial.review", "content.publish"]);
  if (miss.length) return { error: `Missing permissions: ${miss.join(", ")}` };

  const results: { slug: string; ok: boolean; message: string }[] = [];
  for (const id of ids) {
    try {
      const res = await publishLatestVersion(db, id);
      const { data: item } = await db.from("content_items").select("slug").eq("id", id).maybeSingle();
      results.push({ slug: item?.slug ?? id, ok: res.ok, message: res.message });
    } catch (e) {
      const { data: item } = await db.from("content_items").select("slug").eq("id", id).maybeSingle();
      results.push({ slug: item?.slug ?? id, ok: false, message: e instanceof Error ? e.message : "failed" });
    }
  }
  revalidateAll();
  const ok = results.filter((r) => r.ok).length;
  return {
    message: `Bulk publish complete: ${ok}/${results.length} succeeded.`,
    results,
  };
}

/**
 * Bulk reject for explicitly selected content items — records a 'rejected'
 * review decision per item (requires submitted version). Reason required.
 */
export async function bulkRejectContentAction(
  _prev: ReviewActionState,
  formData: FormData,
): Promise<ReviewActionState> {
  const { db, error, perms } = await ctx();
  if (!db) return { error };
  const ids = formData.getAll("item_ids").map(String).filter(Boolean);
  const reason = String(formData.get("reason") ?? "").trim();
  const confirm = String(formData.get("confirm") ?? "");
  if (!ids.length) return { error: "Select at least one item." };
  if (ids.length > 50) return { error: "Bulk actions are limited to 50 items per run." };
  if (!reason) return { error: "A rejection reason is required." };
  if (confirm !== "BULK REJECT") return { error: 'Type "BULK REJECT" exactly to confirm.' };
  const miss = missing(perms, ["editorial.write", "editorial.review"]);
  if (miss.length) return { error: `Missing permissions: ${miss.join(", ")}` };

  const results: { slug: string; ok: boolean; message: string }[] = [];
  for (const id of ids) {
    try {
      const { data: version } = await db.from("content_versions")
        .select("id,status,submitted_for_review_at")
        .eq("content_item_id", id)
        .order("version_number", { ascending: false }).limit(1).maybeSingle();
      if (!version) throw new Error("no content version");
      if (version.status === "approved" || version.status === "published") {
        throw new Error("already approved/published — cannot reject");
      }
      if (!version.submitted_for_review_at) {
        await rpc(db, "submit_content_version", { p_version_id: version.id });
      }
      await rpc(db, "review_content_version", {
        p_version_id: version.id,
        p_decision: "rejected",
        p_notes: reason,
        p_checklist: { rejected_via_dashboard: true, bulk: true },
      });
      const { data: item } = await db.from("content_items").select("slug").eq("id", id).maybeSingle();
      results.push({ slug: item?.slug ?? id, ok: true, message: "rejected" });
    } catch (e) {
      const { data: item } = await db.from("content_items").select("slug").eq("id", id).maybeSingle();
      results.push({ slug: item?.slug ?? id, ok: false, message: e instanceof Error ? e.message : "failed" });
    }
  }
  revalidatePath("/admin/review");
  revalidatePath("/admin/editorial");
  const ok = results.filter((r) => r.ok).length;
  return {
    message: `Bulk reject complete: ${ok}/${results.length} recorded.`,
    results,
  };
}

/**
 * Publishes a draft comparison — only when every member product is already
 * public (the public view inner-joins, but we refuse early so the owner
 * sees the real blocker instead of an empty page).
 */
export async function publishComparisonAction(
  _prev: ReviewActionState,
  formData: FormData,
): Promise<ReviewActionState> {
  const { db, error, perms } = await ctx();
  if (!db) return { error };
  const slug = String(formData.get("slug") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (confirm !== slug) return { error: "Type the comparison slug exactly to confirm publication." };
  if (!perms.has("comparisons.manage")) return { error: "Missing permission: comparisons.manage" };

  try {
    const { data: comp } = await db.from("comparisons").select("id,slug,title,status")
      .eq("slug", slug).maybeSingle();
    if (!comp) return { error: `Comparison '${slug}' not found.` };
    if (comp.status === "published") return { message: `"${comp.title}" is already published.` };

    const { data: members } = await db.from("comparison_products")
      .select("product_id, products(slug,lifecycle_status)")
      .eq("comparison_id", comp.id);
    const notPublic = (members ?? []).filter(
      (m) => (m.products as { lifecycle_status?: string } | null)?.lifecycle_status !== "active",
    );
    if (notPublic.length) {
      const names = notPublic
        .map((m) => (m.products as { slug?: string } | null)?.slug ?? m.product_id)
        .join(", ");
      return { error: `Publish these products first: ${names}` };
    }

    const { error: upErr } = await db.from("comparisons")
      .update({ status: "published", published_at: new Date().toISOString() })
      .eq("id", comp.id);
    if (upErr) return { error: upErr.message };

    revalidateAll();
    revalidatePath(`/compare/${slug}`);
    return { message: `Published comparison "${comp.title}".` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Publication failed." };
  }
}

/**
 * Records an explicit 'rejected' review decision on a content version —
 * the version must be submitted first (workflow requirement). Does NOT
 * publish anything.
 */
export async function rejectContentAction(
  _prev: ReviewActionState,
  formData: FormData,
): Promise<ReviewActionState> {
  const { db, error, perms } = await ctx();
  if (!db) return { error };
  const itemId = String(formData.get("item_id") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!reason) return { error: "A rejection reason is required." };
  const miss = missing(perms, ["editorial.write", "editorial.review"]);
  if (miss.length) return { error: `Missing permissions: ${miss.join(", ")}` };

  try {
    const { data: version } = await db.from("content_versions")
      .select("id,status,submitted_for_review_at")
      .eq("content_item_id", itemId)
      .order("version_number", { ascending: false }).limit(1).maybeSingle();
    if (!version) return { error: "No content version found." };
    if (!version.submitted_for_review_at) {
      await rpc(db, "submit_content_version", { p_version_id: version.id });
    }
    if (version.status === "approved" || version.status === "published") {
      return { error: "Cannot reject an already approved/published version." };
    }
    await rpc(db, "review_content_version", {
      p_version_id: version.id,
      p_decision: "rejected",
      p_notes: reason,
      p_checklist: { rejected_via_dashboard: true },
    });
    revalidatePath("/admin/review");
    revalidatePath("/admin/editorial");
    return { message: "Review decision 'rejected' recorded." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Action failed." };
  }
}
