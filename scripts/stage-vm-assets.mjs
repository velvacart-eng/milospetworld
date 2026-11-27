// Stages the visual-MVP photos into the private media pipeline for human
// review — replicates stageManualUpload() via the service role:
// insert (manual_upload) → begin_generation → staging-bucket upload →
// mark_staged → submit_for_review. Nothing is published; assets sit in
// 'awaiting_review' until a media.approve holder approves + publishes.
// Usage: node scripts/stage-vm-assets.mjs [--dry-run]
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dryRun = process.argv.includes("--dry-run");

// --- env ------------------------------------------------------------------
const env = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)])
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("missing Supabase env vars");
const sb = createClient(url, key, { auth: { persistSession: false } });

const manifest = JSON.parse(readFileSync(join(root, "docs", "free-image-manifest.json"), "utf8"));

const PLACEMENT = {
  hero: "Homepage hero (right column)",
  training: "Category card + /dogs/training hero",
  "toys-enrichment": "Category card + /dogs/toys-enrichment hero",
  grooming: "Category card + /dogs/grooming hero",
  feeding: "Category card + /dogs/feeding hero",
  "walking-travel": "Category card + /dogs/walking-travel hero",
  "smart-tech": "Category card + /dogs/smart-tech hero",
  "beds-comfort": "Category card + /dogs/beds-comfort hero",
};

for (const a of manifest) {
  const category = a.key === "hero" ? "lifestyle" : "category";
  const stagingBucket = category === "category" ? "product-media-staging" : "editorial-media-staging";
  const fileBytes = readFileSync(join(root, a.file.replace(/^\//, "")));
  const dims = await sharp(fileBytes).metadata();
  const hash = createHash("sha256").update(fileBytes).digest("hex");
  const idem = `vm-${a.key}-${hash.slice(0, 12)}`;
  const attribution = `"${a.title}" by ${a.creator ?? "Unknown"} — ${a.license.toUpperCase()} (${a.sourceUrl})`;
  const license = a.licenseUrl ?? a.sourceUrl;
  const alt =
    a.key === "hero"
      ? "A happy golden retriever with a tennis ball"
      : `${a.key.replace(/-/g, " ")} — dog photography`;

  // Idempotent: skip if already staged.
  const { data: existing } = await sb
    .from("media_generation_assets")
    .select("id,status")
    .eq("idempotency_key", idem)
    .maybeSingle();
  if (existing) {
    console.log(`skip ${a.key}: already staged (${existing.status})`);
    continue;
  }
  if (dryRun) {
    console.log(`dry-run ${a.key}: ${category} ${fileBytes.length}b hash=${hash.slice(0, 12)}`);
    continue;
  }

  const { data: row, error: insErr } = await sb
    .from("media_generation_assets")
    .insert({
      category,
      source: "manual_upload",
      idempotency_key: idem,
      alt_text: alt,
      attribution,
      license_provenance: license,
      intended_placement: PLACEMENT[a.key] ?? null,
    })
    .select("id")
    .single();
  if (insErr) throw new Error(`insert ${a.key}: ${insErr.message}`);

  const { error: beginErr } = await sb.rpc("media_asset_begin_generation", {
    p_asset_id: row.id,
  });
  if (beginErr) throw new Error(`begin ${a.key}: ${beginErr.message}`);

  const stagingPath = `${category}/${row.id}/${randomUUID()}.jpg`;
  const { error: upErr } = await sb.storage
    .from(stagingBucket)
    .upload(stagingPath, fileBytes, { contentType: "image/jpeg", upsert: false });
  if (upErr) {
    await sb.rpc("media_asset_mark_failed", {
      p_asset_id: row.id,
      p_error_class: "storage_upload",
    });
    throw new Error(`upload ${a.key}: ${upErr.message}`);
  }

  const { error: stagedErr } = await sb.rpc("media_asset_mark_staged", {
    p_asset_id: row.id,
    p_staging_bucket: stagingBucket,
    p_staging_path: stagingPath,
    p_content_hash: hash,
    p_mime_type: "image/jpeg",
    p_byte_size: fileBytes.length,
    p_width_px: dims.width ?? null,
    p_height_px: dims.height ?? null,
    p_actual_cost_minor: null,
  });
  if (stagedErr) throw new Error(`staged ${a.key}: ${stagedErr.message}`);

  const { error: revErr } = await sb.rpc("media_asset_submit_for_review", {
    p_asset_id: row.id,
  });
  if (revErr) throw new Error(`review ${a.key}: ${revErr.message}`);

  console.log(`staged ${a.key}: asset ${row.id} → awaiting_review`);
}
console.log("done — all assets await human review; nothing published.");
