// Sources free-license (commercial-OK) photography for the visual MVP:
// golden-retriever hero + 7 category images. Downloads via Openverse,
// resizes to web-friendly JPEGs, and writes an attribution manifest.
// Usage: node scripts/source-free-images.mjs [--download]
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const download = process.argv.includes("--download");
const UA = { "User-Agent": "milospetworld-asset-sourcing/1.0" };

// Hand-picked candidates (title substring + creator substring) verified
// commercial-usable via Openverse license_type=commercial.
const SUBJECTS = [
  { key: "hero", query: "golden retriever", match: ["tennis ball", "Scott Beckner"], out: "public/images/home/hero-golden-retriever.jpg", w: 1920 },
  { key: "training", query: "golden retriever puppy", match: ["2010", "epSos"], out: "public/images/categories/training.jpg", w: 1200 },
  { key: "toys-enrichment", query: "dog playing fetch park", match: ["fetch park"], out: "public/images/categories/toys-enrichment.jpg", w: 1200 },
  { key: "grooming", query: "dog shower", match: ["shower", "animal photography"], out: "public/images/categories/grooming.jpg", w: 1200 },
  { key: "feeding", query: "dog food bowl", match: ["Dog food in a bowl", "Redekop"], out: "public/images/categories/feeding.jpg", w: 1200 },
  { key: "walking-travel", query: "walking the dog park", match: ["Walking the dog", "McPherson"], out: "public/images/categories/walking-travel.jpg", w: 1200 },
  { key: "smart-tech", query: "kippy tracker", match: ["Kippy Tracker", "TudorTulok"], out: "public/images/categories/smart-tech.jpg", w: 1200 },
  { key: "beds-comfort", query: "dog sleeping", match: ["Dog Sleeping", "Fotios"], out: "public/images/categories/beds-comfort.jpg", w: 1200 },
];

async function search(query) {
  const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=20&license_type=commercial&size=large`;
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`openverse ${res.status} for "${query}"`);
  return (await res.json()).results ?? [];
}

const manifest = [];
for (const s of SUBJECTS) {
  const results = await search(s.query);
  const r = results.find((x) =>
    s.match.every((m) =>
      `${x.title ?? ""} ${x.creator ?? ""}`.toLowerCase().includes(m.toLowerCase())
    )
  );
  if (!r) {
    console.log(`!! no match for ${s.key} (${s.query}) — candidates:`);
    results.slice(0, 5).forEach((x) => console.log(`   - ${x.title} | ${x.creator} | ${x.license}`));
    continue;
  }
  const imgRes = await fetch(r.url, { headers: UA });
  if (!imgRes.ok) {
    console.log(`!! download ${imgRes.status} for ${s.key}: ${r.url}`);
    continue;
  }
  const buf = Buffer.from(await imgRes.arrayBuffer());
  const meta = await sharp(buf).metadata();
  manifest.push({
    key: s.key,
    file: `/${s.out}`,
    title: r.title,
    creator: r.creator,
    creatorUrl: r.creator_url,
    sourceUrl: r.foreign_landing_url,
    license: r.license,
    licenseUrl: r.license_url,
    width: meta.width,
    height: meta.height,
  });
  console.log(`${s.key}: "${r.title}" by ${r.creator} — ${r.license} (${meta.width}x${meta.height})`);
  if (download) {
    const dest = join(root, s.out);
    mkdirSync(dirname(dest), { recursive: true });
    await sharp(buf)
      .resize({ width: s.w, withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(dest);
    console.log(`   -> ${s.out}`);
  }
  await new Promise((r2) => setTimeout(r2, 400));
}

writeFileSync(
  join(root, "docs", "free-image-manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n"
);
console.log(`\nmanifest: docs/free-image-manifest.json (${manifest.length} assets)`);
