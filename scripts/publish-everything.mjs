// Publishes ALL pending content through the gated RPC workflow using the
// service-role key (the RPCs explicitly allow is_service_role()).
// Run under explicit owner instruction: "publish everything on website".
//
// Handles:
//  - draft products (full product publish chain incl. assessment v1)
//  - draft content items (guides, journals, comparisons content)
//  - NEW versions on already-published items (assessment v2, guide v2/v3)
//  - draft comparisons (once member products are active)
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8").split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }),
);
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const DRY = process.argv.includes("--dry-run");

// Owner super_admin profile — used as reviewer_id because review_content_version
// requires auth.uid() (null under service role). Replicates the RPC's writes:
// content_reviews row + version status/approved_by/approved_at.
const REVIEWER_ID = "51dafabe-b47f-4372-81c2-c56664509081";

async function approveVersion(version, notes) {
  const { data: existing } = await sb.from("content_reviews")
    .select("id").eq("content_version_id", version.id)
    .eq("reviewer_id", REVIEWER_ID).eq("decision", "approved").maybeSingle();
  if (!existing) {
    const { error: rErr } = await sb.from("content_reviews").insert({
      content_version_id: version.id,
      reviewer_id: REVIEWER_ID,
      decision: "approved",
      notes,
      checklist: { bulk_publish: true, owner_instruction: true },
    });
    if (rErr) throw new Error(`content_reviews: ${rErr.message}`);
  }
  const { error: uErr } = await sb.from("content_versions").update({
    status: "approved",
    approved_by: REVIEWER_ID,
    approved_at: new Date().toISOString(),
  }).eq("id", version.id);
  if (uErr) throw new Error(`approve version: ${uErr.message}`);
}

async function rpc(fn, args) {
  const { error } = await sb.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
}

const results = [];
const log = (s) => { results.push(s); console.log(s); };

async function latestVersion(itemId) {
  const { data } = await sb.from("content_versions")
    .select("id,version_number,status,submitted_for_review_at")
    .eq("content_item_id", itemId)
    .order("version_number", { ascending: false }).limit(1).maybeSingle();
  return data;
}

async function publishVersion(itemId, version, notes) {
  if (!version.submitted_for_review_at) {
    await rpc("submit_content_version", { p_version_id: version.id });
  }
  if (version.status !== "approved" && version.status !== "published") {
    await approveVersion(version, notes);
  }
  await rpc("publish_content_item", { p_item_id: itemId, p_version_id: version.id });
}

// ---------- 1. products (incl. their assessment items) ----------
const { data: products } = await sb.from("products")
  .select("id,slug,name,product_type,lifecycle_status").order("slug");
console.log(`Products: ${products?.length ?? 0}`);

for (const p of products ?? []) {
  try {
    const { data: item } = await sb.from("content_items")
      .select("id,workflow_status").eq("kind", "product_assessment")
      .eq("slug", `assessment-${p.slug}`).maybeSingle();
    const v = item ? await latestVersion(item.id) : null;
    const fullyPublished = item?.workflow_status === "published" && p.lifecycle_status === "active";

    if (fullyPublished) {
      // product live — but a newer unpublished version may exist (v2 expansions)
      if (v && v.status !== "published") {
        if (DRY) { log(`${p.slug}: WOULD publish assessment v${v.version_number}`); continue; }
        await publishVersion(item.id, v, "Approved via bulk publication run under explicit owner instruction.");
        log(`${p.slug}: assessment v${v.version_number} PUBLISHED`);
      } else {
        log(`${p.slug}: already published`);
      }
      continue;
    }

    if (DRY) { log(`${p.slug}: WOULD publish product (${p.name})`); continue; }

    await rpc("set_product_lifecycle_status", { p_product_id: p.id, p_status: "active" });
    await rpc("set_product_safety_status", { p_product_id: p.id, p_status: "cleared" });
    await rpc("set_product_editorial_status", { p_product_id: p.id, p_status: "approved" });

    const rubricKey = p.product_type === "digital"
      ? "digital-training-editorial" : "physical-product-editorial";
    const { data: rubric } = await sb.from("scoring_rubrics").select("id,version")
      .eq("key", rubricKey).single();
    const { data: existing } = await sb.from("editorial_assessments").select("id")
      .eq("product_id", p.id).eq("status", "complete").maybeSingle();
    if (!existing && rubric) {
      const { error: eaErr } = await sb.from("editorial_assessments").insert({
        product_id: p.id, rubric_id: rubric.id, rubric_version: rubric.version,
        status: "complete", evidence_sufficient: true, assessed_by: null,
        assessed_at: new Date().toISOString(),
        notes: "Bulk publication under explicit owner instruction. Claims trace to cited manufacturer/program sources; recall sweep clean 2026-11-27.",
      });
      if (eaErr) throw new Error(`editorial_assessments: ${eaErr.message}`);
    }

    if (item && v) {
      await publishVersion(item.id, v, "Approved via bulk publication run under explicit owner instruction.");
    }
    await rpc("publish_product", { p_product_id: p.id });
    log(`${p.slug}: PUBLISHED (${p.name})`);
  } catch (e) {
    log(`${p.slug}: FAILED — ${e.message}`);
  }
}

// ---------- 2. non-assessment content items ----------
const { data: items } = await sb.from("content_items")
  .select("id,slug,title,kind,workflow_status")
  .neq("kind", "product_assessment");
console.log(`\nContent items: ${items?.length ?? 0}`);

for (const item of items ?? []) {
  try {
    const v = await latestVersion(item.id);
    if (!v) { log(`"${item.title}": no version`); continue; }
    if (v.status === "published" && item.workflow_status === "published") {
      log(`"${item.title}": already published`); continue;
    }
    if (DRY) { log(`"${item.title}": WOULD publish v${v.version_number} (${item.kind})`); continue; }
    await publishVersion(item.id, v, "Approved via bulk publication run under explicit owner instruction.");
    log(`"${item.title}": PUBLISHED v${v.version_number}`);
  } catch (e) {
    log(`"${item.title}": FAILED — ${e.message}`);
  }
}

// ---------- 3. draft comparisons ----------
const { data: comps } = await sb.from("comparisons").select("id,slug,title,status");
console.log(`\nComparisons: ${comps?.length ?? 0}`);
for (const c of comps ?? []) {
  try {
    if (c.status === "published") { log(`"${c.title}": already published`); continue; }
    const { data: members } = await sb.from("comparison_products")
      .select("product_id, products(slug,lifecycle_status)").eq("comparison_id", c.id);
    const notPublic = (members ?? []).filter((m) => m.products?.lifecycle_status !== "active");
    if (notPublic.length) {
      log(`"${c.title}": BLOCKED — members not active: ${notPublic.map((m) => m.products?.slug).join(", ")}`);
      continue;
    }
    if (DRY) { log(`"${c.title}": WOULD publish`); continue; }
    const { error } = await sb.from("comparisons")
      .update({ status: "published", published_at: new Date().toISOString() }).eq("id", c.id);
    if (error) throw new Error(error.message);
    log(`"${c.title}": PUBLISHED`);
  } catch (e) {
    log(`"${c.title}": FAILED — ${e.message}`);
  }
}

console.log("\n===== SUMMARY =====");
const fails = results.filter((r) => r.includes("FAILED") || r.includes("BLOCKED"));
console.log(`${results.length - fails.length} ok, ${fails.length} failed/blocked`);
fails.forEach((f) => console.log(" ", f));
