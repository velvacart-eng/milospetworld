// Fixes broken /compare/<slug> links inside published guide bodies.
// Versions are immutable, so this creates a new version per affected item
// with corrected links, then runs it through submit → approve → publish.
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
const DRY = process.argv.includes("--dry-run");

const MAP = {
  "/compare/no-pull-dog-harnesses": "/compare/best-dog-harnesses-compared",
  "/compare/dog-beds": "/compare/best-dog-beds-compared",
  "/compare/fetch-toys": "/compare/best-fetch-toys-compared",
  "/compare/grooming-tools": "/compare/best-dog-grooming-tools-compared",
  "/compare/slow-feeder-bowls": "/compare/best-slow-feeder-bowls-compared",
  "/compare/enrichment-toys": "/compare/durable-fetch-and-enrichment-toys",
};

function fixBody(body) {
  let out = body;
  for (const [bad, good] of Object.entries(MAP)) {
    const slug = bad.split("/").pop();
    out = out.replace(new RegExp("/compare/" + slug + "(?![a-z0-9-])", "g"), good);
  }
  return out;
}

async function rpc(fn, args) {
  const { error } = await sb.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
}

async function approveVersion(version) {
  const { data: existing } = await sb.from("content_reviews")
    .select("id").eq("content_version_id", version.id)
    .eq("reviewer_id", REVIEWER_ID).eq("decision", "approved").maybeSingle();
  if (!existing) {
    const { error } = await sb.from("content_reviews").insert({
      content_version_id: version.id,
      reviewer_id: REVIEWER_ID,
      decision: "approved",
      notes: "Link-rotation fix published under explicit owner instruction (site audit).",
      checklist: { audit_fix: true },
    });
    if (error) throw new Error(`content_reviews: ${error.message}`);
  }
  const { error: uErr } = await sb.from("content_versions").update({
    status: "approved",
    approved_by: REVIEWER_ID,
    approved_at: new Date().toISOString(),
  }).eq("id", version.id);
  if (uErr) throw new Error(`approve: ${uErr.message}`);
}

// Find published items whose published body contains a bad link.
const { data: items } = await sb.from("content_items")
  .select("id,slug,kind,workflow_status,published_version_id")
  .eq("workflow_status", "published").not("published_version_id", "is", null);

let fixed = 0;
for (const item of items ?? []) {
  const { data: pv } = await sb.from("content_versions")
    .select("id,version_number,title,excerpt,body_markdown")
    .eq("id", item.published_version_id).single();
  if (!pv?.body_markdown) continue;
  const fixedBody = fixBody(pv.body_markdown);
  if (fixedBody === pv.body_markdown) continue;

  console.log(`${item.slug}: needs link fix`);
  if (DRY) { fixed++; continue; }

  // next version number
  const { data: vers } = await sb.from("content_versions")
    .select("version_number").eq("content_item_id", item.id)
    .order("version_number", { ascending: false }).limit(1);
  const nextVersion = (vers?.[0]?.version_number ?? pv.version_number) + 1;
  const { data: ex } = await sb.from("content_versions").select("id")
    .eq("content_item_id", item.id).eq("version_number", nextVersion).maybeSingle();
  if (ex) { console.log(`  SKIP: v${nextVersion} exists`); continue; }

  const { data: nv, error: insErr } = await sb.from("content_versions").insert({
    content_item_id: item.id,
    version_number: nextVersion,
    title: pv.title,
    excerpt: pv.excerpt,
    body_markdown: fixedBody,
    status: "draft",
  }).select("id").single();
  if (insErr) { console.log(`  ERR insert: ${insErr.message}`); continue; }

  await rpc("submit_content_version", { p_version_id: nv.id });
  await approveVersion(nv);
  await rpc("publish_content_item", { p_item_id: item.id, p_version_id: nv.id });
  console.log(`  PUBLISHED v${nextVersion}`);
  fixed++;
}
console.log(`done — ${fixed} item(s) fixed`);
