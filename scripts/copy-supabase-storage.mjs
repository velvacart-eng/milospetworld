// Copies all objects between two Supabase projects' storage buckets.
// Usage:
//   OLD_URL=... OLD_KEY=... NEW_URL=... NEW_KEY=... node scripts/copy-supabase-storage.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const OLD_URL = process.env.OLD_URL;
const OLD_KEY = process.env.OLD_KEY;
const NEW_URL = process.env.NEW_URL;
const NEW_KEY = process.env.NEW_KEY;
for (const [k, v] of Object.entries({ OLD_URL, OLD_KEY, NEW_URL, NEW_KEY })) {
  if (!v) {
    console.error(`${k} required`);
    process.exit(1);
  }
}

const headers = (key) => ({ apikey: key, Authorization: `Bearer ${key}` });

async function listBuckets(base, key) {
  const r = await fetch(`${base}/storage/v1/bucket`, { headers: headers(key) });
  return r.json();
}

async function createBucket(base, key, b) {
  const r = await fetch(`${base}/storage/v1/bucket`, {
    method: "POST",
    headers: { ...headers(key), "Content-Type": "application/json" },
    body: JSON.stringify({ id: b.id, name: b.id, public: b.public }),
  });
  if (!r.ok) console.log(`  bucket ${b.id}: ${r.status} ${await r.text()}`);
}

async function listObjects(base, key, bucket, prefix = "") {
  const r = await fetch(`${base}/storage/v1/object/list/${bucket}`, {
    method: "POST",
    headers: { ...headers(key), "Content-Type": "application/json" },
    body: JSON.stringify({ prefix, limit: 1000, offset: 0, sortBy: { column: "name", order: "asc" } }),
  });
  if (!r.ok) throw new Error(`list ${bucket}/${prefix}: ${r.status}`);
  return r.json();
}

async function* walk(base, key, bucket, prefix = "") {
  const items = await listObjects(base, key, bucket, prefix);
  for (const it of items) {
    const p = prefix ? `${prefix}/${it.name}` : it.name;
    if (it.id) yield p; // file
    else yield* walk(base, key, bucket, p); // folder
  }
}

async function download(base, key, bucket, path) {
  const r = await fetch(
    `${base}/storage/v1/object/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`,
    { headers: headers(key) },
  );
  if (!r.ok) throw new Error(`dl ${bucket}/${path}: ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

async function upload(base, key, bucket, path, buf, contentType) {
  const r = await fetch(
    `${base}/storage/v1/object/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`,
    {
      method: "POST",
      headers: { ...headers(key), "Content-Type": contentType || "application/octet-stream", "x-upsert": "true" },
      body: buf,
    },
  );
  return r.ok;
}

const buckets = await listBuckets(OLD_URL, OLD_KEY);
console.log(`${buckets.length} buckets`);
let copied = 0,
  failed = 0;

for (const b of buckets) {
  await createBucket(NEW_URL, NEW_KEY, b);
  let n = 0;
  for await (const path of walk(OLD_URL, OLD_KEY, b.id)) {
    try {
      const buf = await download(OLD_URL, OLD_KEY, b.id, path);
      const ext = path.split(".").pop()?.toLowerCase() ?? "";
      const ct =
        ext === "svg" ? "image/svg+xml" :
        ext === "png" ? "image/png" :
        ext === "webp" ? "image/webp" :
        ext === "jpg" || ext === "jpeg" ? "image/jpeg" :
        ext === "mp4" ? "video/mp4" :
        "application/octet-stream";
      const ok = await upload(NEW_URL, NEW_KEY, b.id, path, buf, ct);
      if (ok) {
        copied++;
        n++;
      } else failed++;
    } catch (e) {
      failed++;
      console.log(`  ! ${b.id}/${path}: ${e.message}`);
    }
  }
  console.log(`${b.id}: ${n} objects`);
}
console.log(`Done. copied=${copied} failed=${failed}`);
