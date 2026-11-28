// Public page + imagery audit dump for PAGE_VISUAL_CONTENT_AUDIT / GRAPHICS_MANIFEST.
// Read-only: queries public projections + base tables, HEAD-checks image URLs.
// Run: node scripts/audit-public-pages.mjs > docs/audit-dump.json
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync } from "node:fs";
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
const BASE = env.NEXT_PUBLIC_SITE_URL || "https://milospetworld.vercel.app";

async function head(url) {
  try {
    const r = await fetch(url, { method: "HEAD" });
    return r.status;
  } catch {
    return 0;
  }
}

const out = { generatedAt: new Date().toISOString(), base: BASE };

// ---- products (public projection + workflow/media fields) ----
const { data: products } = await sb
  .from("public_product_catalog")
  .select("id,slug,name,product_type,short_description,summary,primary_category_slug,primary_category_name,brand_name,brand_slug,last_reviewed_at,editorial_score,image_bucket,image_path,image_alt")
  .order("name");
out.products = products ?? [];

const { data: prodBase } = await sb
  .from("products")
  .select("id,slug,lifecycle_status,safety_status");
const prodMap = Object.fromEntries((prodBase ?? []).map((p) => [p.id, p]));
out.productWorkflow = (products ?? []).map((p) => ({
  slug: p.slug,
  lifecycle: prodMap[p.id]?.lifecycle_status ?? null,
  safety: prodMap[p.id]?.safety_status ?? null,
  hasImage: Boolean(p.image_bucket && p.image_path),
  image: p.image_bucket && p.image_path
    ? `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${p.image_bucket}/${p.image_path}`
    : null,
}));

// ---- content items ----
const { data: content, error: cErr } = await sb
  .from("public_content")
  .select("id,kind,slug,title,excerpt,first_published_at,last_substantive_update_at")
  .order("kind").order("slug");
if (cErr) console.log("public_content error:", cErr.message);
out.content = content ?? [];

const { data: contentBase } = await sb
  .from("content_items")
  .select("id,kind,slug,workflow_status");
const cMap = Object.fromEntries((contentBase ?? []).map((c) => [c.id, c]));
out.contentWorkflow = (content ?? []).map((c) => {
  const b = cMap[c.id] ?? {};
  // Covers are derived (GUIDE_CONTEXT → categoryImages), not stored per item.
  return { slug: c.slug, kind: c.kind, workflow: b.workflow_status ?? null };
});

// ---- comparisons ----
const { data: comparisons, error: cmpErr } = await sb
  .from("public_comparisons")
  .select("id,slug,title,summary,primary_category_slug")
  .order("slug");
if (cmpErr) console.log("public_comparisons error:", cmpErr.message);
out.comparisons = comparisons ?? [];

// ---- needs / brands / categories ----
const { data: needs } = await sb.from("customer_needs").select("slug,name,is_active").order("slug");
out.needs = needs ?? [];
const { data: brands } = await sb.from("public_brands").select("slug,name").order("slug");
out.brands = brands ?? [];
const { data: cats } = await sb.from("categories").select("slug,name").order("slug");
out.categories = cats ?? [];

// ---- media assets (approval states) ----
const { data: media, error: mErr } = await sb
  .from("media_generation_assets")
  .select("id,category,status,source,public_bucket,public_path,staging_bucket,staging_path,intended_placement,alt_text,width_px,height_px")
  .limit(500);
if (mErr) console.log("media_generation_assets error:", mErr.message);
out.media = media ?? [];

// ---- HEAD-check every referenced image ----
const urls = new Set();
for (const p of out.productWorkflow) if (p.image) urls.add(p.image);
for (const c of out.contentWorkflow) if (c.cover) urls.add(c.cover);
const checks = {};
for (const u of urls) checks[u] = await head(u);
out.imageChecks = checks;

writeFileSync(join(root, "docs/audit-dump.json"), JSON.stringify(out, null, 2));
console.log(`products=${out.products.length} content=${out.content.length} comparisons=${out.comparisons.length} needs=${out.needs.length} brands=${out.brands.length} media=${out.media.length} imagesChecked=${urls.size}`);
const bad = Object.entries(checks).filter(([, s]) => s !== 200);
console.log(`imageHttpFailures=${bad.length}`);
for (const [u, s] of bad.slice(0, 20)) console.log(`  ${s} ${u}`);
