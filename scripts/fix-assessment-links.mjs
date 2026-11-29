// Repairs public_product_assessments for products whose published assessment
// version lacks a content_products 'subject' link row. The view joins on
// cp.content_version_id = published version id, so v2 republishes that never
// re-linked the product dropped out of the view → /products/<slug>/assessment 404s.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8").split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }),
);
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const DRY = process.argv.includes("--dry-run");

const { data: items } = await sb.from("content_items")
  .select("id,slug,published_version_id")
  .eq("kind", "product_assessment")
  .eq("workflow_status", "published")
  .not("published_version_id", "is", null);

let fixed = 0, skipped = 0;
for (const item of items ?? []) {
  const productSlug = item.slug.replace(/^assessment-/, "");
  const { data: product } = await sb.from("products")
    .select("id,slug").eq("slug", productSlug).maybeSingle();
  if (!product) { console.log(`NO PRODUCT for ${item.slug}`); continue; }

  const { data: link } = await sb.from("content_products")
    .select("product_id")
    .eq("content_version_id", item.published_version_id)
    .eq("product_id", product.id)
    .eq("role", "subject")
    .maybeSingle();
  if (link) { skipped++; continue; }

  console.log(`LINK ${item.slug} v=${item.published_version_id} -> ${product.slug}`);
  if (DRY) { fixed++; continue; }
  const { error } = await sb.from("content_products").insert({
    content_version_id: item.published_version_id,
    product_id: product.id,
    role: "subject",
  });
  if (error) console.log(`  ERR: ${error.message}`);
  else fixed++;
}
console.log(`done — ${fixed} linked, ${skipped} already ok`);
