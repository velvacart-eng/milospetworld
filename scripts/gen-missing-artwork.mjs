// Generates the 12 GRAPHICS_MANIFEST assets missing from public/graphics.
// Original flat editorial SVG scenes rasterized to WebP via sharp.
// Run: node scripts/gen-missing-artwork.mjs
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const sharp = require("sharp");
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const C = {
  primary: "#245c46",
  primaryDark: "#1b4634",
  primarySoft: "#e8f0ea",
  honey: "#e7a936",
  honeyLight: "#fdf0d8",
  cream: "#fff8ec",
  charcoal: "#26332e",
  softGreen: "#f4f7f4",
  border: "#dde5df",
  muted: "#5d6b64",
  white: "#ffffff",
};

/* ---------- reusable flat-icon parts ---------- */

const dogFace = (cx, cy, s = 1, fill = C.primary) => `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <ellipse cx="-38" cy="-18" rx="16" ry="30" fill="${fill}" transform="rotate(-18 -38 -18)"/>
    <ellipse cx="38" cy="-18" rx="16" ry="30" fill="${fill}" transform="rotate(18 38 -18)"/>
    <circle r="52" fill="${fill}"/>
    <ellipse cx="0" cy="16" rx="26" ry="20" fill="${C.cream}"/>
    <circle cx="-20" cy="-8" r="6" fill="${C.charcoal}"/>
    <circle cx="20" cy="-8" r="6" fill="${C.charcoal}"/>
    <ellipse cx="0" cy="8" rx="7" ry="5" fill="${C.charcoal}"/>
  </g>`;

const ball = (cx, cy, r, fill = C.honey) => `
  <g transform="translate(${cx} ${cy})">
    <circle r="${r}" fill="${fill}"/>
    <path d="M ${-r * 0.7} ${-r * 0.7} Q 0 ${-r * 0.2} ${r * 0.7} ${-r * 0.7}" stroke="${C.white}" stroke-width="${r * 0.18}" fill="none" stroke-linecap="round"/>
    <path d="M ${-r * 0.7} ${r * 0.7} Q 0 ${r * 0.2} ${r * 0.7} ${r * 0.7}" stroke="${C.white}" stroke-width="${r * 0.18}" fill="none" stroke-linecap="round"/>
  </g>`;

const bowl = (cx, cy, s = 1) => `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <path d="M -60 -10 A 60 44 0 0 0 60 -10 Z" fill="${C.primary}"/>
    <ellipse cx="0" cy="-10" rx="60" ry="14" fill="${C.primaryDark}"/>
    <ellipse cx="0" cy="-12" rx="48" ry="9" fill="${C.honeyLight}"/>
    <rect x="-70" y="34" width="140" height="10" rx="5" fill="${C.muted}"/>
  </g>`;

const bed = (cx, cy, s = 1) => `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <rect x="-90" y="-30" width="180" height="70" rx="18" fill="${C.primary}"/>
    <rect x="-90" y="-30" width="34" height="70" rx="16" fill="${C.primaryDark}"/>
    <rect x="-78" y="-14" width="156" height="44" rx="12" fill="${C.primarySoft}"/>
    <rect x="-78" y="16" width="156" height="8" rx="4" fill="${C.honey}"/>
  </g>`;

const collar = (cx, cy, s = 1) => `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <path d="M -55 -10 A 60 60 0 0 1 55 -10" stroke="${C.charcoal}" stroke-width="16" fill="none" stroke-linecap="round"/>
    <circle cx="0" cy="52" r="16" fill="${C.honey}"/>
    <circle cx="0" cy="52" r="7" fill="${C.charcoal}"/>
  </g>`;

const signal = (cx, cy, s = 1) => `
  <g transform="translate(${cx} ${cy}) scale(${s})" stroke="${C.primary}" stroke-width="10" fill="none" stroke-linecap="round">
    <path d="M -30 20 A 40 40 0 0 1 30 20"/>
    <path d="M -48 6 A 62 62 0 0 1 48 6"/>
    <path d="M -66 -8 A 84 84 0 0 1 66 -8"/>
    <circle cx="0" cy="30" r="10" fill="${C.primary}" stroke="none"/>
  </g>`;

const phone = (cx, cy, s = 1) => `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <rect x="-34" y="-56" width="68" height="112" rx="12" fill="${C.charcoal}"/>
    <rect x="-26" y="-44" width="52" height="88" rx="6" fill="${C.softGreen}"/>
    <circle cx="0" cy="32" r="5" fill="${C.muted}"/>
    <path d="M -14 -20 l 8 8 l -8 8 M 2 -12 l 8 8 l -8 8" stroke="${C.primary}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;

const harness = (cx, cy, s = 1) => `
  <g transform="translate(${cx} ${cy}) scale(${s})" stroke-linecap="round">
    <path d="M -20 -60 L -34 20 L -10 60" stroke="${C.primary}" stroke-width="14" fill="none"/>
    <path d="M 20 -60 L 34 20 L 10 60" stroke="${C.primary}" stroke-width="14" fill="none"/>
    <path d="M -34 20 L 34 20" stroke="${C.honey}" stroke-width="12"/>
    <path d="M -10 60 L 10 60" stroke="${C.honey}" stroke-width="12"/>
    <circle cx="0" cy="-52" r="14" fill="${C.charcoal}"/>
  </g>`;

const feeder = (cx, cy, s = 1) => `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <path d="M -45 -50 L 45 -50 L 36 30 A 40 26 0 0 1 -36 30 Z" fill="${C.primary}"/>
    <rect x="-52" y="-62" width="104" height="16" rx="8" fill="${C.primaryDark}"/>
    <ellipse cx="0" cy="30" rx="40" ry="10" fill="${C.charcoal}"/>
    <circle cx="0" cy="-20" r="10" fill="${C.honey}"/>
    <path d="M -18 -20 h 36 M -18 -6 h 24" stroke="${C.primarySoft}" stroke-width="6" stroke-linecap="round"/>
  </g>`;

const puzzleCube = (cx, cy, s = 1) => `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <rect x="-55" y="-55" width="110" height="110" rx="18" fill="${C.honeyLight}" stroke="${C.honey}" stroke-width="6"/>
    <circle cx="-22" cy="-22" r="12" fill="${C.primary}"/>
    <rect x="6" y="-30" width="34" height="16" rx="8" fill="${C.primary}"/>
    <path d="M -34 30 v -18 a 12 12 0 0 1 24 0 v 18 Z" fill="${C.primary}"/>
    <rect x="8" y="14" width="34" height="34" rx="8" fill="${C.primary}"/>
  </g>`;

const brush = (cx, cy, s = 1, rot = 0) => `
  <g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${s})">
    <rect x="-14" y="-70" width="28" height="110" rx="12" fill="${C.primary}"/>
    <rect x="-30" y="36" width="60" height="34" rx="10" fill="${C.honey}"/>
    <path d="M -24 40 v 22 M -8 40 v 22 M 8 40 v 22 M 24 40 v 22" stroke="${C.charcoal}" stroke-width="6" stroke-linecap="round"/>
  </g>`;

const suitcase = (cx, cy, s = 1) => `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <rect x="-55" y="-40" width="110" height="90" rx="14" fill="${C.primary}"/>
    <rect x="-20" y="-58" width="40" height="22" rx="10" fill="none" stroke="${C.primaryDark}" stroke-width="10"/>
    <path d="M -55 -16 H 55" stroke="${C.primaryDark}" stroke-width="8"/>
    <circle cx="0" cy="8" r="12" fill="${C.honey}"/>
    <rect x="-8" y="2" width="16" height="12" rx="3" fill="${C.charcoal}"/>
  </g>`;

const clipboard = (cx, cy, s = 1) => `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <rect x="-45" y="-60" width="90" height="120" rx="10" fill="${C.cream}" stroke="${C.charcoal}" stroke-width="6"/>
    <rect x="-18" y="-70" width="36" height="22" rx="8" fill="${C.muted}"/>
    <path d="M -30 -34 h 60 M -30 -14 h 60 M -30 6 h 44 M -30 26 h 60" stroke="${C.muted}" stroke-width="8" stroke-linecap="round"/>
    <path d="M 22 -14 l 6 6 l 10 -12" stroke="${C.primary}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;

const graduation = (cx, cy, s = 1) => `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <path d="M -60 -10 L 0 -45 L 60 -10 L 0 25 Z" fill="${C.charcoal}"/>
    <path d="M -60 -10 v 30 c 0 12 27 22 60 22 c 33 0 60 -10 60 -22 v -30" fill="${C.muted}"/>
    <path d="M 0 25 v 30" stroke="${C.honey}" stroke-width="8"/>
    <circle cx="0" cy="60" r="9" fill="${C.honey}"/>
  </g>`;

const checkBadge = (cx, cy, r, fill = C.primary) => `
  <g transform="translate(${cx} ${cy})">
    <circle r="${r}" fill="${fill}"/>
    <path d="M ${-r * 0.45} 0 l ${r * 0.32} ${r * 0.34} l ${r * 0.58} ${-r * 0.62}" stroke="${C.white}" stroke-width="${r * 0.22}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;

const ground = (w, y = 0) => `
  <ellipse cx="${w / 2}" cy="${y}" rx="${w * 0.62}" ry="90" fill="${C.primarySoft}"/>`;

/* ---------- page scenes ---------- */

const infographic = (title, art, checks) => ({
  w: 1200, h: 800, bg: C.cream,
  svg: `
    <rect width="1200" height="800" fill="${C.cream}"/>
    <circle cx="1050" cy="120" r="200" fill="${C.primarySoft}"/>
    <circle cx="120" cy="700" r="160" fill="${C.honeyLight}"/>
    <text x="600" y="110" text-anchor="middle" font-family="Verdana, sans-serif" font-size="52" font-weight="bold" fill="${C.charcoal}">${title}</text>
    <text x="600" y="160" text-anchor="middle" font-family="Verdana, sans-serif" font-size="24" fill="${C.muted}">What to check before you buy</text>
    ${art}
    ${checks.map(([x, y, label]) => `
      <g>
        ${checkBadge(x, y, 30)}
        <text x="${x + 52}" y="${y + 9}" font-family="Verdana, sans-serif" font-size="26" font-weight="bold" fill="${C.charcoal}">${label}</text>
      </g>`).join("")}`,
});

const scenes = {
  // 1600x900 — seven category hero art; smart-tech joins the set
  "categories/smart-tech": {
    w: 1600, h: 900, bg: C.softGreen,
    svg: `
      ${ground(1600, 780)}
      ${dogFace(300, 560, 1.5)}
      ${collar(300, 590, 1.4)}
      ${signal(300, 430, 1.2)}
      ${phone(1250, 470, 1.6)}
      ${ball(1080, 640, 60)}
      <circle cx="1330" cy="240" r="120" fill="${C.honeyLight}"/>
      <circle cx="1330" cy="240" r="120" fill="none" stroke="${C.honey}" stroke-width="6" stroke-dasharray="4 14"/>
      <path d="M 120 700 q 200 -60 420 -10" stroke="${C.primary}" stroke-width="10" fill="none" stroke-linecap="round" opacity="0.25"/>
      <path d="M 1180 720 q -180 -50 -380 -6" stroke="${C.primary}" stroke-width="10" fill="none" stroke-linecap="round" opacity="0.25"/>`,
  },

  // 2000x1000 — homepage hero band (editorial illustration; owner photo can replace)
  "banners/home-hero": {
    w: 2000, h: 1000, bg: `url(#sky)`, defs: `
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${C.cream}"/><stop offset="1" stop-color="${C.softGreen}"/>
      </linearGradient>`,
    svg: `
      <circle cx="1650" cy="180" r="110" fill="${C.honey}"/>
      <circle cx="1650" cy="180" r="150" fill="${C.honeyLight}" opacity="0.7"/>
      <path d="M 0 760 Q 500 640 1000 720 T 2000 690 V 1000 H 0 Z" fill="${C.primarySoft}"/>
      <path d="M 0 860 Q 600 780 1200 830 T 2000 800 V 1000 H 0 Z" fill="${C.primary}" opacity="0.9"/>
      ${dogFace(620, 600, 2.6)}
      ${ball(1050, 640, 90, C.honey)}
      ${collar(620, 660, 2)}
      ${signal(1420, 560, 1.6)}
      <g opacity="0.5">${[0, 1, 2].map(i => `<circle cx="${180 + i * 90}" cy="${880 - i * 30}" r="${26 - i * 5}" fill="${C.primaryDark}"/>`).join("")}</g>`,
  },

  // 1200x630 — product finder header
  "banners/product-finder": {
    w: 1200, h: 630, bg: C.softGreen,
    svg: `
      ${ground(1200, 560)}
      <circle cx="290" cy="300" r="190" fill="none" stroke="${C.primary}" stroke-width="26"/>
      <line x1="430" y1="440" x2="560" y2="570" stroke="${C.primaryDark}" stroke-width="34" stroke-linecap="round"/>
      <g transform="translate(290 300) scale(0.9)">${dogFace(0, -10, 0.55)}</g>
      ${clipboard(940, 300, 1.1)}
      ${checkBadge(900, 350, 26)}
      ${ball(1020, 520, 44)}
      <circle cx="1050" cy="140" r="70" fill="${C.honeyLight}"/>`,
  },

};

const INFOGRAPHICS = [
  ["best-automatic-pet-feeders", "Automatic feeders", feeder(600, 380, 2.2),
    [[140, 620, "Portion control"], [140, 680, "Set schedules"], [640, 620, "Easy cleaning"]]],
  ["best-dog-puzzle-toys-for-mental-stimulation", "Puzzle toys", puzzleCube(600, 380, 2.4),
    [[140, 620, "Mental exercise"], [140, 680, "Slow eating"], [640, 620, "Durable build"]]],
  ["best-fetch-toys-for-dogs", "Fetch toys", ball(600, 380, 130) + `<g transform="translate(760 470) rotate(24) scale(0.9)">${ball(0, 0, 80, C.primary)}</g>`,
    [[140, 620, "Easy to throw"], [140, 680, "Built to last"], [640, 620, "Water friendly"]]],
  ["essential-dog-grooming-tools-for-home-use", "Grooming tools", brush(600, 360, 2.2, -18) + brush(790, 430, 1.7, 30),
    [[140, 620, "Match the brush"], [140, 680, "Nail care"], [640, 620, "Go gentle"]]],
  ["essential-puppy-supplies-new-dog-owners", "Puppy essentials", dogFace(600, 360, 1.8, C.honey) + bowl(880, 520, 0.9),
    [[140, 620, "Safe chews"], [140, 680, "Crate and bed"], [640, 620, "First-aid kit"]]],
  ["how-to-choose-a-comfortable-dog-bed", "Comfortable beds", bed(600, 380, 2.4),
    [[140, 620, "Measure your dog"], [140, 680, "Supportive foam"], [640, 620, "Washable cover"]]],
  ["how-to-choose-a-no-pull-dog-harness", "No-pull harnesses", harness(600, 400, 2.4),
    [[140, 620, "Front clip option"], [140, 680, "Padded fit"], [640, 620, "Reflective trim"]]],
  ["how-to-choose-an-online-dog-training-program", "Online training", graduation(600, 380, 2.4) + phone(880, 520, 0.9),
    [[140, 620, "Clear curriculum"], [140, 680, "Reward-based"], [640, 620, "Refund policy"]]],
  ["how-to-choose-the-right-dog-harness", "Choosing a harness", harness(600, 400, 2.2, ) + `<g transform="translate(820 300)">${clipboard(0, 0, 1)}</g>`,
    [[140, 620, "Measure first"], [140, 680, "Check clip points"], [640, 620, "Adjustable fit"]]],
];

for (const [slug, title, art, checks] of INFOGRAPHICS) {
  scenes[`infographics/${slug}`] = infographic(title, art, checks);
}

/* ---------- render ---------- */

const jobs = Object.entries(scenes);
for (const [rel, s] of jobs) {
  const defs = s.defs ?? "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${s.w}" height="${s.h}" viewBox="0 0 ${s.w} ${s.h}"><defs>${defs}</defs><rect width="${s.w}" height="${s.h}" fill="${typeof s.bg === "string" && s.bg.startsWith("url") ? C.softGreen : s.bg}"/>${typeof s.bg === "string" && s.bg.startsWith("url") ? `<rect width="${s.w}" height="${s.h}" fill="url(#sky)"/>` : ""}${s.svg}</svg>`;
  const out = join(root, "public/graphics", `${rel}.webp`);
  mkdirSync(dirname(out), { recursive: true });
  await sharp(Buffer.from(svg)).webp({ quality: 88 }).toFile(out);
  console.log("wrote", out);
}
console.log(`done: ${jobs.length} assets`);
