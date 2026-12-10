import sharp from "sharp";
import { readdirSync, statSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";

const ROOT = "public/graphics";
const files = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith(".webp")) files.push(p);
  }
})(ROOT);

let saved = 0, done = 0, shrunk = 0, failed = 0;
for (const f of files) {
  const before = statSync(f).size;
  if (before < 120 * 1024) { done++; continue; }
  try {
    const buf = readFileSync(f);
    const img = sharp(buf);
    const meta = await img.metadata();
    const out = await img
      .resize({ width: Math.min(meta.width ?? 1200, 1200), withoutEnlargement: true })
      .webp({ quality: 78, effort: 5 })
      .toBuffer();
    if (out.length < before * 0.9) {
      writeFileSync(f, out);
      saved += before - out.length;
      shrunk++;
    }
  } catch { failed++; }
  if (++done % 50 === 0) console.log(`${done}/${files.length} saved ${(saved/1e6).toFixed(1)}MB`);
}
console.log(`DONE: ${files.length} files, ${shrunk} shrunk, ${failed} failed, saved ${(saved/1e6).toFixed(1)}MB`);
