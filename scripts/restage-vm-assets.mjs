// Restages vm-* manual_upload assets whose local file changed after the
// first staging pass (toys-enrichment, grooming). Removes the stale
// awaiting_review rows + storage objects, then reuses the stage-vm-assets
// flow for just those keys.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const manifest = JSON.parse(readFileSync(join(root, "docs/free-image-manifest.json"), "utf8"));
const KEYS = ["toys-enrichment", "grooming"];

for (const key of KEYS) {
  const a = manifest.find((m) => m.key === key);
  // Remove stale staged rows matching this placement/category.
  const { data: stale } = await sb
    .from("media_generation_assets")
    .select("id,status,staging_bucket,staging_path")
    .eq("source", "manual_upload")
    .eq("intended_placement", `${key.replace(/-/g, " ")} — dog photography`)
    .neq("status", "published");
  // placement text differs per key; fallback: match by alt_text pattern
  let rows = stale ?? [];
  if (!rows.length) {
    const { data: s2 } = await sb
      .from("media_generation_assets")
      .select("id,status,staging_bucket,staging_path")
      .eq("source", "manual_upload")
      .ilike("alt_text", `%${key.replace(/-/g, " ")}%`)
      .neq("status", "published");
    rows = s2 ?? [];
  }
  for (const r of rows) {
    if (r.staging_bucket && r.staging_path)
      await sb.storage.from(r.staging_bucket).remove([r.staging_path]);
    await sb.from("media_generation_assets").delete().eq("id", r.id);
    console.log(`removed stale ${key}: ${r.id}`);
  }

  const category = "category";
  const stagingBucket = "product-media-staging";
  const fileBytes = readFileSync(join(root, a.file.replace(/^\//, "")));
  const dims = await sharp(fileBytes).metadata();
  const hash = createHash("sha256").update(fileBytes).digest("hex");
  const idem = `vm-${a.key}-${hash.slice(0, 12)}`;
  const attribution = `"${a.title}" by ${a.creator ?? "Unknown"} — ${a.license.toUpperCase()} (${a.sourceUrl})`;
  const license = a.licenseUrl ?? a.sourceUrl;
  const alt = `${a.key.replace(/-/g, " ")} — dog photography`;

  const { data: row, error: insErr } = await sb
    .from("media_generation_assets")
    .insert({
      category,
      source: "manual_upload",
      idempotency_key: idem,
      alt_text: alt,
      attribution,
      license_provenance: license,
      intended_placement: `${key.replace(/-/g, " ")} — dog photography`,
    })
    .select("id")
    .single();
  if (insErr) throw new Error(`insert ${key}: ${insErr.message}`);
  const { error: beginErr } = await sb.rpc("media_asset_begin_generation", { p_asset_id: row.id });
  if (beginErr) throw new Error(`begin ${key}: ${beginErr.message}`);
  const stagingPath = `${category}/${row.id}/${randomUUID()}.jpg`;
  const { error: upErr } = await sb.storage
    .from(stagingBucket)
    .upload(stagingPath, fileBytes, { contentType: "image/jpeg", upsert: false });
  if (upErr) throw new Error(`upload ${key}: ${upErr.message}`);
  const { error: stagedErr } = await sb.rpc("media_asset_mark_staged", {
    p_asset_id: row.id,
    p_staging_bucket: stagingBucket,
    p_staging_path: stagingPath,
    p_content_hash: hash,
    p_mime_type: "image/jpeg",
    p_byte_size: fileBytes.length,
    p_width_px: dims.width ?? null,
    p_height_px: dims.height ?? null,
  });
  if (stagedErr) throw new Error(`staged ${key}: ${stagedErr.message}`);
  const { error: revErr } = await sb.rpc("media_asset_submit_for_review", { p_asset_id: row.id });
  if (revErr) throw new Error(`review ${key}: ${revErr.message}`);
  console.log(`restaged ${key}: ${row.id} hash=${hash.slice(0, 12)}`);
}
