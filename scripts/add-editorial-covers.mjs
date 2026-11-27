// Generates ORIGINAL editorial cover graphics (SVG) for catalogue products —
// branded cards, explicitly NOT product photographs. Digital programs get a
// "Digital training program" cover; physical products get an honest
// "photography coming soon" branded placeholder until licensed images arrive.
// Uploads to the public brand-assets bucket (allows image/svg+xml) and
// registers approved product_media rows. Idempotent. Run:
//   node scripts/add-editorial-covers.mjs
import { createClient } from "@supabase/supabase-js";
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

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function wrapText(name, maxChars = 34) {
  const words = name.split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars && cur) { lines.push(cur); cur = w; }
    else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

function paw(cx, cy, s, color) {
  // simple paw: 1 pad + 4 toes
  const toes = [[-14, -10], [-5, -16], [5, -16], [14, -10]];
  return toes.map(([dx, dy]) => `<ellipse cx="${cx + dx * s}" cy="${cy + dy * s}" rx="${5.5 * s}" ry="${7 * s}" fill="${color}"/>`).join("") +
    `<ellipse cx="${cx}" cy="${cy + 6 * s}" rx="${11 * s}" ry="${9 * s}" fill="${color}"/>`;
}

function coverSvg({ name, kind, brand }) {
  const isDigital = kind === "digital";
  const lines = wrapText(name);
  const lineEls = lines.map((l, i) =>
    `<text x="400" y="${330 + i * 52}" text-anchor="middle" font-family="Roboto, Arial, sans-serif" font-weight="800" font-size="${lines.length > 2 ? 40 : 46}" fill="#faf5ed">${esc(l)}</text>`
  ).join("");
  const label = isDigital ? "DIGITAL TRAINING PROGRAM" : "PRODUCT PHOTO COMING SOON";
  const sub = isDigital
    ? "Online course &amp; academy reviews — reward-based methods"
    : "Licensed product photography pending — editorial placeholder";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#124d2c"/><stop offset="1" stop-color="#0e3d25"/>
    </linearGradient>
    <linearGradient id="card" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff8ec"/><stop offset="1" stop-color="#faead5"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg)"/>
  <circle cx="700" cy="90" r="180" fill="#e7a936" opacity="0.08"/>
  <circle cx="90" cy="520" r="140" fill="#e7a936" opacity="0.06"/>
  <rect x="60" y="60" width="680" height="480" rx="28" fill="url(#card)"/>
  <rect x="60" y="60" width="680" height="480" rx="28" fill="none" stroke="#124d2c" stroke-opacity="0.15" stroke-width="2"/>
  ${paw(400, 150, 1.6, "#124d2c")}
  <text x="400" y="225" text-anchor="middle" font-family="Roboto Condensed, Arial, sans-serif" font-weight="700" font-size="22" letter-spacing="6" fill="#124d2c">${esc(brand ?? "MILO'S PET WORLD")}</text>
  ${lineEls}
  <rect x="210" y="470" width="380" height="44" rx="22" fill="#124d2c"/>
  <text x="400" y="499" text-anchor="middle" font-family="Roboto, Arial, sans-serif" font-weight="700" font-size="17" letter-spacing="2" fill="#e7a936">${label}</text>
  <text x="400" y="548" text-anchor="middle" font-family="Roboto, Arial, sans-serif" font-size="15" fill="#5c6b63">${sub}</text>
  <text x="400" y="34" text-anchor="middle" font-family="Roboto Condensed, Arial, sans-serif" font-weight="700" font-size="20" letter-spacing="4" fill="#faf5ed" opacity="0.85">MILOS PET WORLD</text>
</svg>`;
}

const { data: products } = await sb.from("products").select("id,slug,name,product_type,brands(name)");
let uploaded = 0, mediaCreated = 0, skipped = 0;

for (const p of products ?? []) {
  const path = `editorial/covers/${p.slug}.svg`;
  const svg = coverSvg({ name: p.name, kind: p.product_type, brand: p.brands?.name });
  const { error: upErr } = await sb.storage.from("brand-assets").upload(path, svg, {
    contentType: "image/svg+xml", upsert: true,
  });
  if (upErr && !upErr.message?.includes("already exists")) {
    // upsert:true should prevent this; log and continue
    console.log(`UPLOAD FAIL ${p.slug}: ${upErr.message}`);
    continue;
  }
  uploaded++;
  const { data: ex } = await sb.from("product_media").select("id")
    .eq("product_id", p.id).eq("storage_path", path).maybeSingle();
  if (ex) { skipped++; continue; }
  const isDigital = p.product_type === "digital";
  const { error: mErr } = await sb.from("product_media").insert({
    product_id: p.id, storage_bucket: "brand-assets", storage_path: path,
    kind: "image",
    alt_text: isDigital
      ? `Editorial cover graphic for ${p.name} — branded digital-program illustration, not a product photograph`
      : `Branded placeholder card for ${p.name} — product photography pending`,
    source: "original-editorial",
    owner: "Milo's Pet World",
    license: "original work — site editorial",
    permitted_usage: "milospetworld.com editorial catalogue",
    approval_status: "approved",
    sort_order: 0,
  });
  if (mErr) { console.log(`MEDIA FAIL ${p.slug}: ${mErr.message}`); continue; }
  mediaCreated++;
}
console.log(`done: ${uploaded} uploaded, ${mediaCreated} media rows, ${skipped} skipped`);
