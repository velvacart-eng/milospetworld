// Enriches store_products with the FULL CJ media set:
//   - images: complete gallery from productDetail.newImgList (fallback: img)
//   - videos: mp4 URLs from /product/queryVideosByProductId
//
// Usage: CJ_API_KEY=... node scripts/enrich-store-media.mjs [--dry-run]
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env.prod"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);
for (const [k, v] of Object.entries(process.env)) if (v) env[k] = v;

const CJ_KEY = env.CJ_API_KEY;
const CJ_BASE = env.CJ_API_BASE ?? "https://developers.cjdropshipping.com/api2.0/v1";
if (!CJ_KEY) {
  console.error("CJ_API_KEY missing");
  process.exit(1);
}
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const DRY = process.argv.includes("--dry-run");
const MAX_IMAGES = 15;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getToken() {
  const res = await fetch(`${CJ_BASE}/authentication/getAccessToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey: CJ_KEY }),
  });
  const j = await res.json();
  if (!j.result) throw new Error(`CJ auth failed: ${j.message}`);
  return j.data.accessToken;
}

let token;
async function cj(path, init, attempt = 0) {
  const res = await fetch(`${CJ_BASE}${path}`, {
    ...init,
    headers: {
      "CJ-Access-Token": token,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const j = await res.json();
  if ((j.code === 1600200) && attempt < 3) {
    await sleep(1500 * (attempt + 1));
    return cj(path, init, attempt + 1);
  }
  // CJ returns code 200 for most endpoints but code 0 for some (e.g. videos).
  if (j.code !== 200 && j.code !== 0) {
    throw new Error(`CJ ${path} -> ${j.code} ${j.message}`);
  }
  await sleep(1100); // CJ QPS: 1 req/sec
  return j.data;
}

/** Downloads a CJ video (Referer required) and re-uploads to Supabase storage. */
async function cacheVideo(slug, index, srcUrl) {
  const dl = await fetch(srcUrl, {
    headers: { Referer: "https://developers.cjdropshipping.com/" },
  });
  if (!dl.ok) throw new Error(`video download ${dl.status}`);
  const buf = Buffer.from(await dl.arrayBuffer());
  if (buf.length < 10000) throw new Error(`video too small (${buf.length}b)`);
  const path = `store/videos/${slug}-${index}.mp4`;
  const { error } = await sb.storage
    .from("store-media")
    .upload(path, buf, { contentType: "video/mp4", upsert: true });
  if (error) throw new Error(`storage upload: ${error.message}`);
  const { data } = sb.storage.from("store-media").getPublicUrl(path);
  return data.publicUrl;
}

async function main() {
  token = await getToken();
  console.log(`Mode: ${DRY ? "DRY RUN" : "LIVE"}`);

  const { data: products, error } = await sb
    .from("store_products")
    .select("id, slug, cj_pid")
    .eq("status", "active");
  if (error) throw error;
  console.log(`${products.length} products`);

  let imgTotal = 0, vidTotal = 0;
  for (const p of products) {
    let detail;
    try {
      detail = await cj(`/product/productDetail/query`, {
        method: "POST",
        body: JSON.stringify({ id: p.cj_pid }),
      });
    } catch (e) {
      console.log(`  ! detail failed ${p.slug}: ${e.message}`);
      continue;
    }

    const list = Array.isArray(detail.newImgList) && detail.newImgList.length
      ? detail.newImgList
      : String(detail.img ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const images = [...new Set(list)].filter((u) => /^https?:/.test(u)).slice(0, MAX_IMAGES);

    let videos = [];
    const videoIds = detail.videoList ?? [];
    if ((detail.isHaveVideo === "HAVE_VIDEO" || videoIds.length) && p.cj_pid) {
      try {
        const vdata = await cj(`/product/queryVideosByProductId`, {
          method: "POST",
          body: JSON.stringify({ productId: p.cj_pid }),
        });
        const arr = Array.isArray(vdata) ? vdata : (vdata?.list ?? vdata?.videoList ?? []);
        const srcs = arr
          .map((v) => v.videoUrl ?? v.url ?? v.mediaUrl ?? null)
          .filter((u) => typeof u === "string" && /^https?:/.test(u))
          .slice(0, 2);
        for (const [i, src] of srcs.entries()) {
          try {
            videos.push(await cacheVideo(p.slug, i, src));
          } catch (e) {
            console.log(`    ! video cache failed ${p.slug}#${i}: ${e.message}`);
          }
        }
      } catch (e) {
        console.log(`    ! videos failed ${p.slug}: ${e.message}`);
      }
    }

    imgTotal += images.length;
    vidTotal += videos.length;
    console.log(`  ${p.slug}: ${images.length} imgs${videos.length ? `, ${videos.length} videos` : ""}`);
    if (DRY) continue;

    const { error: uErr } = await sb
      .from("store_products")
      .update({ images, videos, updated_at: new Date().toISOString() })
      .eq("id", p.id);
    if (uErr) console.log(`    ! update: ${uErr.message}`);
  }
  console.log(`Done. ${imgTotal} images, ${vidTotal} videos ${DRY ? "(dry)" : "saved"}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
