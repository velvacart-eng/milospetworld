// Generates original branded SVG cover art for every published guide into
// public/graphics/guides/<slug>.svg (GRAPHICS_MANIFEST integration path).
// Deterministic per-slug palette rotation within the Milo brand system.
// Run: node scripts/generate-guide-covers.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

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
const { data: guides } = await sb
  .from("public_content")
  .select("slug,title")
  .in("kind", ["buying_guide", "educational_guide", "journal_article"]);

const OUT = join(root, "public/graphics/guides");
mkdirSync(OUT, { recursive: true });

// Brand palette rotations — forest green base, honey accents, cream/charcoal text.
const PALETTES = [
  ["#245C46", "#1B4234", "#E7A936"],
  ["#2E6B50", "#1E4A38", "#F2B84B"],
  ["#1E4A38", "#143326", "#E7A936"],
  ["#35705A", "#245C46", "#FFD98A"],
];

// simple paw print path (decorative, original)
const PAW = `M60 78c-8 0-14 6-14 13s6 13 14 13 14-6 14-13-6-13-14-13zm-22-14c-5 0-9 4-9 9s4 9 9 9 9-4 9-9-4-9-9-9zm44 0c-5 0-9 4-9 9s4 9 9 9 9-4 9-9-4-9-9-9zm-11-22c-5 0-9 4-9 9s4 9 9 9 9-4 9-9-4-9-9-9zm-22 0c-5 0-9 4-9 9s4 9 9 9 9-4 9-9-4-9-9-9z`;

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function cover(slug, title, i) {
  const [c1, c2, accent] = PALETTES[i % PALETTES.length];
  const short = title.length > 52 ? title.slice(0, 49).trimEnd() + "…" : title;
  // naive word wrap into <=2 lines of ~34 chars
  const words = short.split(" ");
  const lines = ["", ""];
  let li = 0;
  for (const w of words) {
    if ((lines[li] + " " + w).trim().length > 34 && li === 0) { li = 1; lines[li] = w; }
    else lines[li] = (lines[li] + " " + w).trim();
  }
  const seed = [...slug].reduce((a, c) => a + c.charCodeAt(0), 0);
  const cx = 140 + (seed % 380), cy = 60 + (seed % 90);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="${esc(title)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.8" cy="0.2" r="0.9">
      <stop offset="0" stop-color="${accent}" stop-opacity="0.25"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <circle cx="${cx}" cy="${cy}" r="180" fill="none" stroke="${accent}" stroke-opacity="0.18" stroke-width="2"/>
  <circle cx="${cx + 60}" cy="${cy + 40}" r="120" fill="none" stroke="${accent}" stroke-opacity="0.12" stroke-width="2"/>
  <g transform="translate(1010,470) scale(1.6)" opacity="0.9">
    <path d="${PAW}" fill="${accent}"/>
  </g>
  <text x="72" y="120" font-family="Nunito, 'Segoe UI', sans-serif" font-size="26" font-weight="800" letter-spacing="4" fill="${accent}">MILO'S PET WORLD</text>
  <text x="70" y="250" font-family="Nunito, 'Segoe UI', sans-serif" font-size="52" font-weight="900" fill="#FFF8EC">${esc(lines[0])}</text>
  ${lines[1] ? `<text x="70" y="315" font-family="Nunito, 'Segoe UI', sans-serif" font-size="52" font-weight="900" fill="#FFF8EC">${esc(lines[1])}</text>` : ""}
  <rect x="72" y="360" width="120" height="6" rx="3" fill="${accent}"/>
  <text x="72" y="540" font-family="Nunito, 'Segoe UI', sans-serif" font-size="24" font-weight="700" fill="#FFF8EC" opacity="0.75">Research-backed guides for dog owners</text>
</svg>
`;
}

// Journal drafts (not yet published — covers pre-generated so artwork is
// ready the moment articles pass editorial review).
const JOURNAL = [
  ["your-dogs-first-vet-visit-what-to-expect", "Your Dog's First Vet Visit: What to Expect"],
  ["introducing-two-dogs-safely", "Introducing Two Dogs Safely"],
  ["keeping-dogs-cool-in-summer-heat", "Keeping Dogs Cool in Summer Heat"],
  ["winter-walk-safety-for-dogs", "Winter Walk Safety for Dogs"],
  ["car-safety-for-dogs", "Car Safety for Dogs"],
  ["signs-your-dog-is-in-pain", "Signs Your Dog Is in Pain"],
  ["holiday-food-hazards-for-dogs", "Holiday Food Hazards for Dogs"],
  ["senior-dog-care-basics", "Senior Dog Care Basics"],
  ["at-home-dental-care-for-dogs", "At-Home Dental Care for Dogs"],
  ["helping-dogs-cope-with-fireworks", "Helping Dogs Cope With Fireworks"],
];
const all = [
  ...(guides ?? []).map((g) => ({ slug: g.slug, title: g.title })),
  ...JOURNAL.map(([slug, title]) => ({ slug, title })),
];

let n = 0;
for (const [i, g] of all.entries()) {
  if (!g.slug || !g.title) continue;
  writeFileSync(join(OUT, `${g.slug}.svg`), cover(g.slug, g.title, i));
  n++;
}
console.log(`generated ${n} guide covers in public/graphics/guides/`);
