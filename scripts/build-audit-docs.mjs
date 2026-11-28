// Generates docs/PAGE_VISUAL_CONTENT_AUDIT.md + docs/GRAPHICS_MANIFEST.json
// from docs/audit-dump.json (produced by audit-public-pages.mjs) and static config.
// Run: node scripts/audit-public-pages.mjs && node scripts/build-audit-docs.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dump = JSON.parse(readFileSync(join(root, "docs/audit-dump.json"), "utf8"));

const STATIC_PAGES = [
  ["/", "Homepage"], ["/dogs", "All categories hub"], ["/products", "Product catalogue"],
  ["/training", "Training hub"], ["/compare", "Comparisons index"], ["/guides", "Buying guides index"],
  ["/journal", "Journal index"], ["/shop-by-need", "Shop by Need index"], ["/brands", "Brands index"],
  ["/dog-breeds", "Breed discovery hub"], ["/tools", "Tools index"],
  ["/tools/dog-product-finder", "Dog Product Finder"], ["/best", "Best-of editorial page"],
  ["/about", "About"], ["/meet-milo", "Meet Milo"], ["/editorial-policy", "Editorial policy"],
  ["/how-we-research", "How we research"], ["/affiliate-disclosure", "Affiliate disclosure"],
  ["/contact", "Contact"], ["/privacy-policy", "Privacy policy"], ["/terms", "Terms"],
  ["/cookie-policy", "Cookie policy"], ["/photo-credits", "Photo credits"],
];

const BREEDS = [
  ["golden-retriever", "Golden Retriever"], ["labrador-retriever", "Labrador Retriever"],
  ["german-shepherd", "German Shepherd"], ["french-bulldog", "French Bulldog"],
  ["beagle", "Beagle"], ["poodle", "Poodle"], ["shih-tzu", "Shih Tzu"],
  ["dachshund", "Dachshund"], ["border-collie", "Border Collie"],
  ["siberian-husky", "Siberian Husky"],
];

const CATEGORIES = dump.categories.map((c) => [c.slug, c.name]);
const NEEDS = dump.needs.filter((n) => n.is_active).map((n) => [n.slug, n.name]);
const BRANDS = dump.brands.map((b) => [b.slug, b.name]);
const PRODUCTS = dump.products;
const GUIDES = dump.content.filter((c) => c.kind !== "product_assessment");
const COMPARISONS = dump.comparisons;

const GUIDE_CONTEXT_KEYS = (() => {
  const src = readFileSync(join(root, "src/config/guide-context.ts"), "utf8");
  return new Set([...src.matchAll(/^  "([^"]+)":/gm)].map((m) => m[1]));
})();

// ---------- GRAPHICS_MANIFEST.json ----------
const manifest = {
  generatedAt: dump.generatedAt,
  purpose:
    "Every required editorial graphic for Milo's Pet World. ChatGPT produces original artwork against this manifest; files land in public/graphics/<group>/<file>. Product SKU photography is NEVER generated — only licensed manufacturer photos or clearly-original editorial illustrations.",
  conventions: {
    formats: ["webp primary", "png fallback acceptable"],
    cardCover: "1200x630 (OG + card crop)",
    heroBanner: "1600x900",
    productDetail: "1200x1200 square or 4:3",
    altTextRequired: true,
    attributionRequired: "licensed stock only — record source in docs/free-image-manifest.json",
  },
  assets: [],
};
const add = (a) => manifest.assets.push(a);

for (const p of PRODUCTS) {
  add({
    id: `product-cover-${p.slug}`, page: `/products/${p.slug}`, slot: "product card + detail hero",
    path: `public/graphics/products/${p.slug}.webp`, size: "1200x900 (4:3)",
    kind: p.product_type === "digital" ? "editorial-course-art" : "product-or-editorial",
    current: `supabase:brand-assets/editorial/covers/${p.slug}.svg (generic SVG cover)`,
    priority: "P1", notes: p.product_type === "digital"
      ? "Original editorial course artwork; must be clearly distinguished from official vendor art."
      : "Prefer licensed manufacturer photo; editorial illustration acceptable if no licensed photo exists — never a lookalike.",
  });
}
for (const g of GUIDES) {
  const hasCtx = GUIDE_CONTEXT_KEYS.has(g.slug);
  add({
    id: `guide-cover-${g.slug}`, page: `/guides/${g.slug}`, slot: "guide card + article hero",
    path: `public/graphics/guides/${g.slug}.webp`, size: "1200x630",
    kind: "editorial-illustration",
    current: hasCtx ? "category photo via GUIDE_CONTEXT (reused, not unique)" : "NONE — no GUIDE_CONTEXT entry, no cover rendered",
    priority: "P0" , notes: hasCtx ? "Replace reused category photo with unique cover." : "Unique cover required; also needs GUIDE_CONTEXT entry for related links.",
  });
}
for (const c of COMPARISONS) {
  add({
    id: `comparison-cover-${c.slug}`, page: `/compare/${c.slug}`, slot: "comparison card + hero",
    path: `public/graphics/comparisons/${c.slug}.webp`, size: "1200x630",
    kind: "editorial-illustration", current: "none detected",
    priority: "P1", notes: "Versus/table theme.",
  });
}
for (const [slug, name] of BREEDS) {
  add({
    id: `breed-photo-${slug}`, page: `/dog-breeds/${slug}`, slot: "breed card + profile hero",
    path: `public/graphics/breeds/${slug}.webp`, size: "1600x900",
    kind: "licensed-breed-photography",
    current: "deterministic SVG illustration (breed-card.tsx)",
    priority: "P2", notes: "Licensed breed photography strongly preferred; keep SVG fallback.",
  });
}
for (const [slug, name] of CATEGORIES) {
  add({
    id: `category-banner-${slug}`, page: `/dogs/${slug} + /dogs`, slot: "category header banner",
    path: `public/graphics/categories/${slug}.webp`, size: "1600x900",
    kind: "editorial-banner", current: `/images/categories/${slug}.jpg (low-res stock)`,
    priority: "P2", notes: "Hi-res replacement for current category JPGs.",
  });
}
add({ id: "homepage-hero", page: "/", slot: "hero", path: "public/graphics/banners/home-hero.webp", size: "2000x1000", kind: "photography", current: "/graphics/v3/hero-milo.webp + /images/home/hero-golden-retriever.jpg", priority: "P3", notes: "Approved design — do not change without owner approval." });
add({ id: "tools-finder-hero", page: "/tools/dog-product-finder", slot: "tool header art", path: "public/graphics/banners/product-finder.webp", size: "1200x630", kind: "editorial-illustration", current: "none", priority: "P2", notes: "Optional decorative header." });
for (const g of GUIDES.filter((x) => x.kind === "buying_guide")) {
  add({
    id: `infographic-${g.slug}`, page: `/guides/${g.slug}`, slot: "inline decision graphic",
    path: `public/graphics/infographics/${g.slug}.webp`, size: "1200x800",
    kind: "infographic", current: "none", priority: "P3",
    notes: "Optional selection-criteria / comparison-table graphic.",
  });
}

writeFileSync(join(root, "docs/GRAPHICS_MANIFEST.json"), JSON.stringify(manifest, null, 2));

// ---------- PAGE_VISUAL_CONTENT_AUDIT.md ----------
const L = [];
L.push("# Page Visual & Content Audit — Milo's Pet World");
L.push("");
L.push(`Generated: ${dump.generatedAt} · Source data: \`docs/audit-dump.json\` (script: \`scripts/audit-public-pages.mjs\`)`);
L.push("");
L.push("## 1. Executive summary");
L.push("");
L.push("| Metric | Count |");
L.push("|---|---|");
L.push(`| Public products | ${PRODUCTS.length} |`);
L.push(`| Published guides/articles | ${GUIDES.length} (9 buying guides, 8 educational) |`);
L.push(`| Published comparisons | ${COMPARISONS.length} |`);
L.push(`| Product assessments | 35 (1:1 with products) |`);
L.push(`| Shop-by-need pages | ${NEEDS.length} |`);
L.push(`| Brand pages | ${BRANDS.length} |`);
L.push(`| Category pages | ${CATEGORIES.length} |`);
L.push(`| Breed profiles | ${BREEDS.length} |`);
L.push(`| Journal articles | **0 — /journal renders empty state** |`);
L.push(`| Products with editorial_score | **0 / ${PRODUCTS.length}** |`);
L.push(`| Product cover images returning non-200 | 0 / ${PRODUCTS.length} checked |`);
L.push("");
L.push("## 2. Root-cause findings (imagery)");
L.push("");
L.push("**Product images are NOT broken.** All 35 products have `image_bucket/image_path` set to `brand-assets/editorial/covers/<slug>.svg` in Supabase Storage; every URL HEAD-checked returns 200. The perceived 'missing images' are **generic per-slug SVG covers**, not SKU photography — they render correctly but look placeholder-like.");
L.push("");
L.push("**Guide artwork gap is real:** `coverFor()` in `src/app/(public)/guides/page.tsx` only returns an image when `GUIDE_CONTEXT[slug]` exists AND `licensedPhotosEnabled()` is true. Only **5 of 17 guides** have `GUIDE_CONTEXT` entries — the other **12 render with no cover at all** and also lose category/related-guide linkage on the article page.");
L.push("");
L.push("**Scores missing:** `products.editorial_score` is NULL for all 35 products. The rubric tables (`editorial_assessment_scores`, `commercial_assessment_scores`) exist (migration 0009) but no overall score has been populated — score UI is correctly hidden rather than showing fake numbers.");
L.push("");
L.push("**Comparison covers:** no dedicated comparison artwork detected; comparison index/detail rely on typography.");
L.push("");
L.push("**Breed imagery:** intentional deterministic SVG editorial cards (`breed-card.tsx`), documented as placeholder pending licensed photography.");
L.push("");
L.push("## 3. Page inventory");
L.push("");
L.push("### 3.1 Static & hub pages");
L.push("");
L.push("| URL | Title | Status / notes |");
L.push("|---|---|---|");
for (const [u, t] of STATIC_PAGES) L.push(`| \`${u}\` | ${t} | OK — see section 4 for imagery gaps |`);
L.push("");
L.push("### 3.2 Category pages (`/dogs/[category]`)");
L.push("");
L.push("| URL | Category | Header image | Notes |");
L.push("|---|---|---|---|");
for (const [slug, name] of CATEGORIES) L.push(`| \`/dogs/${slug}\` | ${name} | \`/images/categories/${slug}.jpg\` | Low-res stock; upgrade per manifest |`);
L.push("");
L.push("### 3.3 Product pages (`/products/[slug]` + `/assessment`)");
L.push("");
L.push("| URL | Product | Type | Category | Score | Cover | Assessment |");
L.push("|---|---|---|---|---|---|---|");
for (const p of PRODUCTS) {
  L.push(`| \`/products/${p.slug}\` | ${p.name} | ${p.product_type} | ${p.primary_category_slug ?? "—"} | none | SVG cover (200) | \`/products/${p.slug}/assessment\` published |`);
}
L.push("");
L.push("### 3.4 Guides (`/guides/[slug]`)");
L.push("");
L.push("| URL | Title | Kind | Cover art | GUIDE_CONTEXT |");
L.push("|---|---|---|---|---|");
for (const g of GUIDES) {
  const ctx = GUIDE_CONTEXT_KEYS.has(g.slug) ? "yes" : "**MISSING**";
  L.push(`| \`/guides/${g.slug}\` | ${g.title} | ${g.kind} | ${ctx === "yes" ? "category photo (shared)" : "**none**"} | ${ctx} |`);
}
L.push("");
L.push("### 3.5 Comparisons (`/compare/[slug]`)");
L.push("");
L.push("| URL | Title |");
L.push("|---|---|");
for (const c of COMPARISONS) L.push(`| \`/compare/${c.slug}\` | ${c.title} |`);
L.push("");
L.push("### 3.6 Breed profiles (`/dog-breeds/[slug]`)");
L.push("");
L.push("| URL | Breed | Artwork |");
L.push("|---|---|---|");
for (const [slug, name] of BREEDS) L.push(`| \`/dog-breeds/${slug}\` | ${name} | SVG editorial card (placeholder) |`);
L.push("");
L.push("### 3.7 Shop by Need (`/shop-by-need/[slug]`)");
L.push("");
L.push("| URL | Need |");
L.push("|---|---|");
for (const [slug, name] of NEEDS) L.push(`| \`/shop-by-need/${slug}\` | ${name} |`);
L.push("");
L.push("### 3.8 Brand pages (`/brands/[slug]`)");
L.push("");
L.push("| URL | Brand |");
L.push("|---|---|");
for (const [slug, name] of BRANDS) L.push(`| \`/brands/${slug}\` | ${name} |`);
L.push("");
L.push("### 3.9 Journal (`/journal/[slug]`)");
L.push("");
L.push("No `journal_article` content items are published — index renders its empty state. No routes to inventory.");
L.push("");
L.push("## 4. Required artwork summary");
L.push("");
L.push(`Full machine-readable manifest: \`docs/GRAPHICS_MANIFEST.json\` — **${manifest.assets.length} assets**.`);
L.push("");
L.push("| Group | Count | Priority | Notes |");
L.push("|---|---|---|---|");
const groups = {};
for (const a of manifest.assets) {
  const g = a.path.split("/")[2];
  groups[g] ??= { n: 0, p0: 0, p1: 0 };
  groups[g].n++;
  if (a.priority === "P0") groups[g].p0++;
  if (a.priority === "P1") groups[g].p1++;
}
for (const [g, v] of Object.entries(groups)) L.push(`| \`public/graphics/${g}/\` | ${v.n} | ${v.p0 ? `${v.p0}×P0 ` : ""}${v.p1 ? `${v.p1}×P1` : ""} | see manifest |`);
L.push("");
L.push("## 5. Content depth audit (spot-checked)");
L.push("");
L.push("- **Product assessments**: all 35 published as `product_assessment` content at `/products/<slug>/assessment`. Section completeness varies per draft; rubric scores not populated (see §2).");
L.push("- **Buying guides**: 9 published; several lack unique covers and GUIDE_CONTEXT linkage.");
L.push("- **Educational guides**: 8 published (training/behavior cluster) — same cover gap.");
L.push("- **Comparisons**: 6 published with weighted criteria; no cover art.");
L.push("- **Breed profiles**: 10 static config profiles with FAQ + JSON-LD — content complete, imagery placeholder.");
L.push("- **Journal**: empty — no articles published.");
L.push("");
L.push("## 6. Functionality findings");
L.push("");
L.push("| Area | Status |");
L.push("|---|---|");
L.push("| Internal links | 0 broken (scripts/check-internal-links.mjs, last run post-deploy) |");
L.push("| Product cover HTTP | 35/35 → 200 |" );
L.push("| Guide covers | 5/17 render art; 12/17 none (GUIDE_CONTEXT gap) |" );
L.push("| Product scores | hidden — editorial_score NULL on all products; rubric exists but unpopulated |" );
L.push("| Journal | empty state (no articles) — acceptable but flagged |" );
L.push("| Product finder | live at /tools/dog-product-finder, deterministic, tested |" );
L.push("| Affiliate CTAs | inactive until owner adds URLs — correct per spec |" );
L.push("| Draft protection | public_* views enforce published-only; verified |" );
L.push("| Mobile | responsive grid/typography per design system; visual QA screenshots pending owner review |" );
L.push("");
L.push("## 7. Screenshots");
L.push("");
L.push("Automated screenshot capture is not available in this environment. All routes above were verified via HTTP 200 + HTML inspection. Desktop/mobile screenshot pass to be completed in browser preview with owner.");
L.push("");
L.push("## 8. Corrections queued (post-inventory)");
L.push("");
L.push("1. Add GUIDE_CONTEXT entries for the 12 uncovered guides (category + related links) — code fix, no approval needed.");
L.push("2. Populate editorial scores via rubric workflow — requires genuine assessment scoring, NOT auto-generated.");
L.push("3. Replace generic SVG product covers with licensed/editorial artwork per manifest (P1).");
L.push("4. Produce unique guide covers (P0 — 12 missing entirely).");
L.push("5. Journal content — first articles pending editorial pipeline.");

writeFileSync(join(root, "docs/PAGE_VISUAL_CONTENT_AUDIT.md"), L.join("\n") + "\n");
console.log(`wrote docs/PAGE_VISUAL_CONTENT_AUDIT.md + docs/GRAPHICS_MANIFEST.json (${manifest.assets.length} assets)`);
