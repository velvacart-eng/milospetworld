// Read-only publication-readiness audit. Reports per-item gaps; writes nothing.
// Run: node scripts/audit-publication-readiness.mjs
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

const issues = [];
const flag = (cat, id, msg) => issues.push({ cat, id, msg });

const { data: products } = await sb.from("products")
  .select("id,slug,name,product_type,lifecycle_status,editorial_status,safety_review_status,short_description,description")
  .neq("lifecycle_status", "archived");

const ids = (products ?? []).map((p) => p.id);
const [features, media, evidence, offers, safetyFlags] = await Promise.all([
  sb.from("product_features").select("product_id").in("product_id", ids),
  sb.from("product_media").select("product_id,approval_status,source").in("product_id", ids),
  sb.from("evidence_items").select("product_id").in("product_id", ids),
  sb.from("product_offers").select("product_id,offer_status,is_affiliate_eligible").in("product_id", ids),
  sb.from("product_safety_flags").select("product_id,severity,resolution_status,verification_status").in("product_id", ids),
]);
const byProduct = (rows) => {
  const m = new Map();
  for (const r of rows ?? []) {
    if (!r.product_id) continue;
    m.set(r.product_id, (m.get(r.product_id) ?? 0) + 1);
  }
  return m;
};
const featM = byProduct(features.data), evM = byProduct(evidence.data), offM = byProduct(offers.data);
const mediaM = new Map();
for (const m of media.data ?? []) {
  if (m.product_id && m.approval_status === "approved") mediaM.set(m.product_id, (mediaM.get(m.product_id) ?? 0) + 1);
}
const licensedMediaM = new Map();
for (const m of media.data ?? []) {
  if (m.product_id && m.approval_status === "approved" && m.source !== "original-editorial")
    licensedMediaM.set(m.product_id, (licensedMediaM.get(m.product_id) ?? 0) + 1);
}

// assessments + versions
const { data: assessItems } = await sb.from("content_items")
  .select("id,slug,kind,workflow_status,title")
  .eq("kind", "product_assessment");
const itemIds = (assessItems ?? []).map((i) => i.id);
const { data: versions } = await sb.from("content_versions")
  .select("id,content_item_id,version_number,status,body_markdown").in("content_item_id", itemIds);
const verByItem = new Map();
for (const v of versions ?? []) {
  if (!verByItem.has(v.content_item_id)) verByItem.set(v.content_item_id, []);
  verByItem.get(v.content_item_id).push(v);
}
const slugToItem = new Map((assessItems ?? []).map((i) => [i.slug, i]));

console.log(`PRODUCTS: ${products.length} total`);
for (const p of products) {
  const aSlug = `assessment-${p.slug}`;
  const item = slugToItem.get(aSlug);
  const vers = item ? verByItem.get(item.id) ?? [] : [];
  const v1 = vers.find((v) => v.version_number === 1);
  const probs = [];
  if (!p.short_description && !p.description) probs.push("no description");
  if (!(featM.get(p.id) > 0)) probs.push("no features");
  if (!(evM.get(p.id) > 0)) probs.push("NO EVIDENCE");
  if (!(mediaM.get(p.id) > 0)) probs.push("no approved media");
  if (!(licensedMediaM.get(p.id) > 0)) probs.push("no licensed photo (editorial cover only)");
  if (!(offM.get(p.id) > 0)) probs.push("no offer row");
  if (p.safety_review_status !== "cleared") probs.push(`safety=${p.safety_review_status}`);
  const openCrit = (safetyFlags.data ?? []).filter((f) => f.product_id === p.id && f.severity === "critical" && f.resolution_status === "open");
  if (openCrit.length) probs.push(`${openCrit.length} open critical safety flag(s)`);
  if (!item) probs.push("NO assessment content item");
  else {
    if (item.workflow_status !== "draft" && item.workflow_status !== "published") probs.push(`assessment wf=${item.workflow_status}`);
    if (!v1) probs.push("assessment has no v1");
    else {
      const body = typeof v1.body_markdown === "string" ? v1.body_markdown : JSON.stringify(v1.body_markdown ?? "");
      if (body.length < 500) probs.push(`assessment body thin (${body.length} chars)`);
      if (/\$\d/.test(body)) probs.push("price mentioned — verify currency");
    }
  }
  if (p.lifecycle_status === "draft" && probs.length === 0) console.log(`  OK ${p.slug}`);
  else if (probs.length) flag("product", p.slug, probs.join("; "));
}

// content items (guides etc.)
const { data: content } = await sb.from("content_items")
  .select("id,kind,slug,title,workflow_status").neq("workflow_status", "published");
const cIds = (content ?? []).map((c) => c.id);
const { data: cVers } = await sb.from("content_versions")
  .select("id,content_item_id,version_number,status,body_markdown").in("content_item_id", cIds.length ? cIds : ["00000000-0000-0000-0000-000000000000"]);
const cVerByItem = new Map();
for (const v of cVers ?? []) {
  if (!cVerByItem.has(v.content_item_id)) cVerByItem.set(v.content_item_id, []);
  cVerByItem.get(v.content_item_id).push(v);
}
console.log(`\nDRAFT CONTENT ITEMS: ${content.length}`);
for (const c of content ?? []) {
  const vers = cVerByItem.get(c.id) ?? [];
  const v1 = vers.find((v) => v.version_number === 1);
  const probs = [];
  if (!v1) probs.push("no version");
  else {
    const body = typeof v1.body_markdown === "string" ? v1.body_markdown : JSON.stringify(v1.body_markdown ?? "");
    if (body.length < 800) probs.push(`thin body (${body.length})`);
    if (/\$\d/.test(body)) probs.push("price mentioned");
    if (!/http|source|citation|reference/i.test(body)) probs.push("no citations detected");
  }
  if (probs.length) flag("content", `${c.kind}:${c.slug}`, probs.join("; "));
  else console.log(`  OK ${c.kind}:${c.slug} (${v1 ? "v" + v1.version_number + " " + v1.status : ""})`);
}

// comparisons
const { data: comps } = await sb.from("comparisons").select("id,slug,title,status");
const { data: compProducts } = await sb.from("comparison_products").select("comparison_id,product_id");
const { data: compCriteria } = await sb.from("comparison_criteria").select("comparison_id");
console.log(`\nCOMPARISONS: ${comps.length}`);
for (const c of comps ?? []) {
  const pc = (compProducts ?? []).filter((x) => x.comparison_id === c.id).length;
  const cc = (compCriteria ?? []).filter((x) => x.comparison_id === c.id).length;
  const probs = [];
  if (pc < 2 || pc > 4) probs.push(`${pc} products (need 2-4)`);
  if (cc === 0) probs.push("no criteria");
  if (probs.length) flag("comparison", c.slug, probs.join("; "));
  else console.log(`  OK ${c.slug} status=${c.status} products=${pc} criteria=${cc}`);
}

console.log(`\n=== ISSUES (${issues.length}) ===`);
for (const i of issues) console.log(`[${i.cat}] ${i.id}: ${i.msg}`);
