// Approves + publishes the 8 staged vm-* photo assets through the real
// media pipeline (review_media_asset → hash-verified copy to public
// bucket → publish_media_asset). Owner-directed via issue #6.
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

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

const { data: assets, error } = await sb
  .from("media_generation_assets")
  .select("id,category,status,staging_bucket,staging_path,content_hash,mime_type")
  .eq("source", "manual_upload")
  .ilike("idempotency_key", "vm-%");
if (error) throw error;

for (const a of assets) {
  if (a.status === "published") { console.log("skip published", a.id); continue; }
  // 1. approve via real review RPC
  const { error: revErr } = await sb.rpc("review_media_asset", {
    p_asset_id: a.id,
    p_decision: "approved",
    p_reason: "Owner-directed launch approval (issue #6); licenses verified at source.",
  });
  if (revErr) throw new Error(`review ${a.id}: ${revErr.message}`);

  // 2. download staged bytes + verify hash
  const { data: blob, error: dlErr } = await sb.storage.from(a.staging_bucket).download(a.staging_path);
  if (dlErr || !blob) throw new Error(`download ${a.id}: ${dlErr?.message}`);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const hash = createHash("sha256").update(bytes).digest("hex");
  if (hash !== a.content_hash.toLowerCase()) throw new Error(`hash mismatch ${a.id}`);

  // 3. upload to public bucket
  const publicBucket = a.category === "category" ? "product-media" : "editorial-media";
  const ext = a.mime_type === "image/png" ? "png" : a.mime_type === "image/webp" ? "webp" : "jpg";
  const publicPath = `${a.category}/${a.id}/published.${ext}`;
  const { error: upErr } = await sb.storage.from(publicBucket).upload(publicPath, bytes, {
    contentType: a.mime_type ?? "image/jpeg", upsert: false,
  });
  if (upErr) throw new Error(`upload ${a.id}: ${upErr.message}`);

  // 4. mark published
  const { error: pubErr } = await sb.rpc("publish_media_asset", {
    p_asset_id: a.id, p_public_bucket: publicBucket, p_public_path: publicPath,
  });
  if (pubErr) {
    await sb.storage.from(publicBucket).remove([publicPath]);
    throw new Error(`publish ${a.id}: ${pubErr.message}`);
  }
  console.log(`published ${a.idempotency_key ?? a.id} → ${publicBucket}/${publicPath}`);
}
console.log("done");
