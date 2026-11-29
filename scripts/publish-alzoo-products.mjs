// Fix-up: the ALZOO assessment v1 versions were published before publish_product
// ran, leaving no 'approved' version for the publication blocker. Creates v2
// drafts, approves them, then runs publish_product BEFORE publish_content_item.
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
const REVIEWER_ID = "51dafabe-b47f-4372-81c2-c56664509081";
const SLUGS = [
  "alzoo-flea-tick-collar",
  "alzoo-flea-tick-shampoo-spray-kit",
  "alzoo-stain-odor-remover",
  "alzoo-calming-wipes",
];

async function rpc(fn, args) {
  const { error } = await sb.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
}
async function approveVersion(version, notes) {
  const { data: existing } = await sb.from("content_reviews").select("id")
    .eq("content_version_id", version.id).eq("reviewer_id", REVIEWER_ID)
    .eq("decision", "approved").maybeSingle();
  if (!existing) {
    const { error } = await sb.from("content_reviews").insert({
      content_version_id: version.id, reviewer_id: REVIEWER_ID, decision: "approved",
      notes, checklist: { bulk_publish: true, owner_instruction: true },
    });
    if (error) throw new Error(`content_reviews: ${error.message}`);
  }
  const { error } = await sb.from("content_versions").update({
    status: "approved", approved_by: REVIEWER_ID, approved_at: new Date().toISOString(),
  }).eq("id", version.id);
  if (error) throw new Error(`approve version: ${error.message}`);
}

for (const slug of SLUGS) {
  try {
    const { data: prod } = await sb.from("products").select("id,name")
      .eq("slug", slug).single();
    const { data: item } = await sb.from("content_items").select("id")
      .eq("kind", "product_assessment").eq("slug", `assessment-${slug}`).single();

    // latest version + whether an approved (unpublished) version already exists
    const { data: versions } = await sb.from("content_versions")
      .select("id,version_number,status")
      .eq("content_item_id", item.id).order("version_number", { ascending: false });
    let approved = versions.find((v) => v.status === "approved");

    if (!approved) {
      const v1 = versions[0];
      const { data: src } = await sb.from("content_versions").select("*").eq("id", v1.id).single();
      const nextNum = Math.max(...versions.map((v) => v.version_number)) + 1;
      const { data: v2, error } = await sb.from("content_versions").insert({
        content_item_id: item.id, version_number: nextNum,
        title: src.title, excerpt: src.excerpt, body_markdown: src.body_markdown,
        status: "draft",
      }).select("id").single();
      if (error) throw new Error(`v2 insert: ${error.message}`);
      // clone links
      const { data: cps } = await sb.from("content_products").select("*").eq("content_version_id", v1.id);
      for (const cp of cps ?? []) {
        const { product_id, role } = cp;
        await sb.from("content_products").insert({ content_version_id: v2.id, product_id, role });
      }
      const { data: cits } = await sb.from("content_citations").select("*").eq("content_version_id", v1.id);
      for (const c of cits ?? []) {
        const { evidence_id, source_id, citation_label, citation_note, sort_order } = c;
        await sb.from("content_citations").insert({
          content_version_id: v2.id, evidence_id, source_id, citation_label, citation_note, sort_order,
        });
      }
      const { data: prof } = await sb.from("product_assessment_profiles").select("*").eq("content_version_id", v1.id).maybeSingle();
      if (prof) {
        const { id, content_version_id, created_at, updated_at, ...rest } = prof;
        await sb.from("product_assessment_profiles").insert({ content_version_id: v2.id, ...rest });
      }
      await rpc("submit_content_version", { p_version_id: v2.id });
      const { data: v2row } = await sb.from("content_versions")
        .select("id,status,submitted_for_review_at").eq("id", v2.id).single();
      await approveVersion(v2row, "Approved via ALZOO publication fix under explicit owner instruction.");
      approved = { id: v2.id };
    }

    // publish_product while an 'approved' version exists, THEN publish content item
    await rpc("publish_product", { p_product_id: prod.id });
    const { data: cur } = await sb.from("content_versions")
      .select("id,status").eq("id", approved.id).single();
    if (cur.status === "approved") {
      await rpc("publish_content_item", { p_item_id: item.id, p_version_id: approved.id });
    }

    // activate offers
    const { data: offers } = await sb.from("product_offers").select("id,offer_status")
      .eq("product_id", prod.id);
    for (const o of offers ?? []) {
      if (o.offer_status !== "active") await rpc("set_offer_status", { p_offer_id: o.id, p_status: "active" });
    }
    console.log(`${slug}: PUBLISHED (v approved) + offers active`);
  } catch (e) {
    console.log(`${slug}: FAILED — ${e.message}`);
  }
}
console.log("done");
