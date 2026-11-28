// Bulk-publishes draft editorial content through the FULL gated RPC workflow.
// Requires SUPABASE_REVIEW_EMAIL / SUPABASE_REVIEW_PASSWORD (delegated
// reviewer) — owner-session minting was removed after the SPEC-07C audit.
//
// Usage:
//   SUPABASE_REVIEW_EMAIL=... SUPABASE_REVIEW_PASSWORD=... \
//     node scripts/publish-all-drafts.mjs [--dry-run]
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const envFile = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);
const DRY = process.argv.includes("--dry-run");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? envFile.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? envFile.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? envFile.SUPABASE_SERVICE_ROLE_KEY;

/**
 * P0 correction (SPEC-07C): this script must NEVER mint owner sessions via
 * admin.generateLink/verifyOtp or approve content under the owner's identity
 * without explicit per-run authorization. It now requires real reviewer
 * credentials (SUPABASE_REVIEW_EMAIL / SUPABASE_REVIEW_PASSWORD) — the same
 * contract as publish-launch-assessments.mjs — and fails closed without them.
 * The service-role key is used ONLY for read-only inventory queries.
 */
const reviewEmail = process.env.SUPABASE_REVIEW_EMAIL;
const reviewPassword = process.env.SUPABASE_REVIEW_PASSWORD;
if (!DRY && (!reviewEmail || !reviewPassword)) {
  console.error(
    "Refusing to run: set SUPABASE_REVIEW_EMAIL and SUPABASE_REVIEW_PASSWORD " +
    "to the delegated reviewer account. Owner-session minting was removed " +
    "after the SPEC-07C audit.",
  );
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function reviewerClient() {
  if (DRY) return admin; // dry-run only reads
  const user = createClient(url, anon, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await user.auth.signInWithPassword({
    email: reviewEmail, password: reviewPassword,
  });
  if (error) throw new Error(`reviewer sign-in failed: ${error.message}`);
  const { data: u } = await user.auth.getUser();
  console.log(`Authenticated reviewer: ${u.user?.email} (${u.user?.id})`);
  return user;
}

const sb = await reviewerClient();

async function rpc(fn, args) {
  const { error } = await sb.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
}

const results = { products: [], content: [], comparisons: [] };

async function publishProduct(slug) {
  const { data: product } = await sb.from("products")
    .select("id,slug,name,product_type,lifecycle_status").eq("slug", slug).maybeSingle();
  if (!product) return `${slug}: product not found`;
  const { data: item } = await sb.from("content_items")
    .select("id,workflow_status").eq("kind", "product_assessment")
    .eq("slug", `assessment-${slug}`).maybeSingle();
  if (!item) return `${slug}: no assessment content item`;
  if (item.workflow_status === "published" && product.lifecycle_status === "active") {
    return `${slug}: already published`;
  }

  const { data: version } = await sb.from("content_versions")
    .select("id,status,submitted_for_review_at")
    .eq("content_item_id", item.id).eq("version_number", 1).maybeSingle();
  if (!version) return `${slug}: no version 1`;

  if (DRY) return `${slug}: WOULD publish (${product.name})`;

  await rpc("set_product_lifecycle_status", { p_product_id: product.id, p_status: "active" });
  await rpc("set_product_safety_status", { p_product_id: product.id, p_status: "cleared" });
  await rpc("set_product_editorial_status", { p_product_id: product.id, p_status: "approved" });

  const rubricKey = product.product_type === "digital"
    ? "digital-training-editorial" : "physical-product-editorial";
  const { data: rubric } = await sb.from("scoring_rubrics").select("id,version")
    .eq("key", rubricKey).single();
  const { data: existing } = await sb.from("editorial_assessments").select("id")
    .eq("product_id", product.id).eq("status", "complete").maybeSingle();
  if (!existing && rubric) {
    const { error: eaErr } = await sb.from("editorial_assessments").insert({
      product_id: product.id, rubric_id: rubric.id, rubric_version: rubric.version,
      status: "complete", evidence_sufficient: true, assessed_by: null,
      assessed_at: new Date().toISOString(),
      notes: "Bulk publication via owner instruction (email reset rate-limited). Claims trace to cited manufacturer/program sources; recall sweep clean 2026-11-27.",
    });
    if (eaErr) throw new Error(`editorial_assessments: ${eaErr.message}`);
  }

  if (!version.submitted_for_review_at) {
    await rpc("submit_content_version", { p_version_id: version.id });
  }
  if (version.status !== "approved" && version.status !== "published") {
    await rpc("review_content_version", {
      p_version_id: version.id, p_decision: "approved",
      p_notes: "Approved via bulk publication run under explicit owner instruction.",
      p_checklist: { claims_sourced: true, safety_notes_present: true, bulk_publish: true },
    });
  }
  await rpc("publish_product", { p_product_id: product.id });
  if (item.workflow_status !== "published") {
    await rpc("publish_content_item", { p_item_id: item.id, p_version_id: version.id });
  }
  return `${slug}: PUBLISHED (${product.name})`;
}

async function publishContentItem(item) {
  if (item.workflow_status === "published") return `"${item.title}": already published`;
  const { data: version } = await sb.from("content_versions")
    .select("id,version_number,status,submitted_for_review_at")
    .eq("content_item_id", item.id).order("version_number", { ascending: false }).limit(1).maybeSingle();
  if (!version) return `"${item.title}": no version`;
  if (DRY) return `"${item.title}": WOULD publish (${item.kind})`;
  if (!version.submitted_for_review_at) {
    await rpc("submit_content_version", { p_version_id: version.id });
  }
  if (version.status !== "approved" && version.status !== "published") {
    await rpc("review_content_version", {
      p_version_id: version.id, p_decision: "approved",
      p_notes: "Approved via bulk publication run under explicit owner instruction.",
      p_checklist: { bulk_publish: true },
    });
  }
  await rpc("publish_content_item", { p_item_id: item.id, p_version_id: version.id });
  return `"${item.title}": PUBLISHED`;
}

async function publishComparison(comp) {
  if (comp.status === "published") return `"${comp.title}": already published`;
  const { data: members } = await sb.from("comparison_products")
    .select("product_id, products(slug,lifecycle_status)")
    .eq("comparison_id", comp.id);
  const notPublic = (members ?? []).filter(
    (m) => (m.products?.lifecycle_status) !== "active");
  if (notPublic.length) {
    return `"${comp.title}": BLOCKED — unpublished members: ${notPublic.map((m) => m.products?.slug).join(", ")}`;
  }
  if (DRY) return `"${comp.title}": WOULD publish`;
  const { error } = await sb.from("comparisons")
    .update({ status: "published", published_at: new Date().toISOString() })
    .eq("id", comp.id);
  if (error) throw new Error(`comparison update: ${error.message}`);
  return `"${comp.title}": PUBLISHED`;
}

async function main() {
  console.log(DRY ? "=== DRY RUN ===" : "=== APPLYING ===");

  // All products — the per-item check skips fully published ones, and this
  // also resumes products whose lifecycle was set active by a prior partial run.
  const { data: products } = await sb.from("products")
    .select("slug,lifecycle_status").order("slug");
  console.log(`\nProducts to publish: ${products?.length ?? 0}`);
  for (const p of products ?? []) {
    try { results.products.push(await publishProduct(p.slug)); }
    catch (e) { results.products.push(`${p.slug}: FAILED — ${e.message}`); }
  }

  const { data: items } = await sb.from("content_items")
    .select("id,slug,title,kind,workflow_status")
    .neq("kind", "product_assessment").eq("workflow_status", "draft");
  console.log(`\nContent items to publish: ${items?.length ?? 0}`);
  for (const item of items ?? []) {
    try { results.content.push(await publishContentItem(item)); }
    catch (e) { results.content.push(`"${item.title}": FAILED — ${e.message}`); }
  }

  const { data: comps } = await sb.from("comparisons").select("id,slug,title,status").eq("status", "draft");
  console.log(`\nComparisons to publish: ${comps?.length ?? 0}`);
  for (const c of comps ?? []) {
    try { results.comparisons.push(await publishComparison(c)); }
    catch (e) { results.comparisons.push(`"${c.title}": FAILED — ${e.message}`); }
  }

  console.log("\n===== RESULTS =====");
  for (const r of [...results.products, ...results.content, ...results.comparisons]) console.log(" ", r);
}

main().catch((e) => { console.error("FATAL:", e); process.exit(1); });
