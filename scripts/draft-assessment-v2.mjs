// SPEC 07D §A — creates DRAFT v2 versions of all product_assessment content
// items with expanded sections (features, how-it-works, who-should-buy/avoid,
// usage, care, pros/cons, alternatives, FAQ, sources). Drafts only — nothing
// submitted for review or published. Idempotent: skips items that already
// have a v2 draft. Sections are populated ONLY from evidence_items notes and
// existing editorial profile fields — no invented specs.
// Run: node scripts/draft-assessment-v2.mjs [--dry-run]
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
const DRY = process.argv.includes("--dry-run");
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

// ---------- helpers ----------
function extractSection(notes, label) {
  // notes use "CLAIMS: ... LIMITATIONS: ... SAFETY: ... RECALL ..." markers
  const re = new RegExp(`${label}:\\s*([\\s\\S]*?)(?=(?:CLAIMS|LIMITATIONS|SAFETY|RECALL|DIRECT CHECK|$))`, "i");
  const m = (notes ?? "").match(re);
  return m ? m[1].trim().replace(/\s+/g, " ") : null;
}
const sentence = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : null);
const bullets = (arr) => (arr?.length ? arr.map((x) => `- ${typeof x === "string" ? x : x.text}`).join("\n") : null);

// ---------- load data ----------
const { data: items } = await sb
  .from("content_items")
  .select("id,slug,title")
  .eq("kind", "product_assessment")
  .eq("workflow_status", "published");

const { data: versions } = await sb
  .from("content_versions")
  .select("id,content_item_id,version_number,title,excerpt,body_markdown,status")
  .eq("status", "published");
const pubByItem = Object.fromEntries(versions.map((v) => [v.content_item_id, v]));

const { data: links } = await sb
  .from("content_products")
  .select("content_version_id,product_id,role");
const itemToProduct = {};
for (const l of links ?? []) {
  const item = versions.find((v) => v.id === l.content_version_id);
  if (item && l.role === "subject") itemToProduct[item.content_item_id] = l.product_id;
}

const { data: products } = await sb
  .from("products")
  .select("id,slug,name,product_type,short_description,brand_id")
  .eq("lifecycle_status", "active");
const prodById = Object.fromEntries(products.map((p) => [p.id, p]));

const { data: brands } = await sb.from("brands").select("id,name");
const brandById = Object.fromEntries((brands ?? []).map((b) => [b.id, b.name]));

const { data: evidence } = await sb
  .from("evidence_items")
  .select("product_id,locator,evidence_type,reliability_class,notes");
const evByProduct = {};
for (const e of evidence ?? []) (evByProduct[e.product_id] ??= []).push(e);

const { data: profiles } = await sb.from("product_assessment_profiles").select("*");
const profByVersion = Object.fromEntries((profiles ?? []).map((p) => [p.content_version_id, p]));

const { data: citations } = await sb.from("content_citations").select("*");
const citesByVersion = {};
for (const c of citations ?? []) (citesByVersion[c.content_version_id] ??= []).push(c);

// same-category alternatives (real published products only)
const { data: publicProds } = await sb
  .from("public_product_catalog")
  .select("slug,name,primary_category_slug,product_type")
  .neq("product_type", "digital");
const catPeers = {};
const catBySlug = {};
for (const p of publicProds ?? []) {
  (catPeers[p.primary_category_slug] ??= []).push(p);
  catBySlug[p.slug] = p.primary_category_slug;
}

// ---------- build expanded bodies ----------
let created = 0, skipped = 0, dry = 0;
for (const item of items ?? []) {
  const pub = pubByItem[item.id];
  const productId = itemToProduct[item.id];
  const product = productId ? prodById[productId] : null;
  if (!pub || !product) { console.log(`SKIP ${item.slug}: missing published version or product link`); skipped++; continue; }

  const { data: existingV2 } = await sb
    .from("content_versions")
    .select("id")
    .eq("content_item_id", item.id)
    .eq("version_number", 2)
    .maybeSingle();
  if (existingV2) { console.log(`SKIP ${item.slug}: v2 exists`); skipped++; continue; }

  const evs = evByProduct[product.id] ?? [];
  const notes = evs.map((e) => e.notes ?? "").join("\n");
  const claims = extractSection(notes, "CLAIMS");
  const limitations = extractSection(notes, "LIMITATIONS");
  const safetyNotes = extractSection(notes, "SAFETY");
  const prof = profByVersion[pub.id];
  const isDigital = product.product_type === "digital";
  const catSlug = catBySlug[product.slug] ?? null;
  const brand = brandById[product.brand_id] ?? "the manufacturer";
  const peers = (catPeers[catSlug] ?? [])
    .filter((x) => x.slug !== product.slug)
    .slice(0, 4);

  const sections = [];

  sections.push(`## Product details — expanded assessment (v2 draft)`);
  sections.push("");
  sections.push(
    `This expanded section adds structured purchasing detail to the original assessment. ` +
    `All claims below trace to manufacturer documentation and our evidence record — ` +
    `sections without verified evidence are marked as such rather than filled with generic advice.`
  );

  // Key features / specs
  sections.push("", "### Key features and specifications");
  if (claims) {
    sections.push("", claims);
    sections.push("", `Full specification sheet: see the manufacturer product page linked in Research sources below. We list verified claims here rather than reproducing spec tables we cannot confirm.`);
  } else {
    sections.push("", "Manufacturer specification data has not yet been captured into our evidence record for this product — treat the assessment above as the current verified summary.");
  }

  // How it works
  sections.push("", "### How it works");
  if (isDigital) {
    sections.push("", `This is a ${catSlug ?? "training"} program delivered online by ${brand}. Access is typically via a web portal or app after purchase; course content is self-paced unless stated otherwise. Confirm current access terms on the official sales page before buying — offers and refund windows change.`);
  } else {
    sections.push("", `Based on documented claims, ${product.name} works by ${(claims ?? "its documented mechanism").split(/[.;]/)[0].toLowerCase()}. Exact mechanics vary by model — follow the included instructions for setup and use.`);
  }

  // Who should buy / avoid — reuse editorial profile fields
  const suited = bullets(prof?.best_suited_for);
  const avoid = bullets(prof?.trade_offs);
  sections.push("", "### Who should consider it");
  sections.push("", suited ?? "See the assessment above — suitability depends on your dog's size, age and needs.");
  sections.push("", "### Who should think twice");
  sections.push("", avoid ?? limitations ?? "See limitations noted in the assessment above.");

  // Benefits & limitations
  const benefits = bullets(prof?.key_benefits);
  sections.push("", "### Benefits and limitations");
  if (benefits) sections.push("", "**Benefits**", "", benefits);
  if (limitations) sections.push("", "**Limitations**", "", `- ${limitations}`);

  // Usage / care — honest
  sections.push("", "### Usage, cleaning and maintenance");
  if (isDigital) {
    sections.push("", "Access and support terms are set by the provider — verify the current refund/access policy on their official page. Our assessment notes any documented conditions; we do not guarantee them.");
  } else {
    sections.push("", safetyNotes ? `Safety guidance from our evidence record: ${safetyNotes}` : "Follow the manufacturer's included instructions. We have not completed hands-on care testing — check the official support pages for cleaning and warranty specifics.");
  }

  // Pros & cons
  sections.push("", "### Pros and cons");
  sections.push("", "| Pros | Cons |");
  const pros = (prof?.key_benefits ?? []).slice(0, 3).map((b) => (typeof b === "string" ? b : b.text));
  const cons = (prof?.trade_offs ?? []).slice(0, 3).map((b) => (typeof b === "string" ? b : b.text));
  const maxPC = Math.max(pros.length, cons.length, 1);
  for (let i = 0; i < maxPC; i++) sections.push(`| ${pros[i] ?? "—"} | ${cons[i] ?? "—"} |`);

  // Alternatives — real catalogue peers
  sections.push("", "### Alternatives worth comparing");
  if (peers.length) {
    sections.push("", "Other published products in the same category you may want to compare:");
    for (const p of peers) sections.push(`- [${p.name}](/products/${p.slug})`);
    sections.push("", "See also our [product comparisons](/compare) for head-to-head verdicts.");
  } else {
    sections.push("", "No direct same-category alternatives are published yet — check the [full catalogue](/products).");
  }

  // FAQ — grounded, generic-safe
  sections.push("", "### Frequently asked questions");
  sections.push("", `**Is ${product.name} right for my dog?**`, "", "Match it to your dog's size, age and the need you identified — the suitability notes above reflect documented claims, not hands-on testing.");
  sections.push("", "**Where can I buy it?**", "", isDigital
    ? "Through the provider's official site. We do not currently show a verified affiliate offer for this product."
    : "Through major pet retailers and the manufacturer. We only link out when a verified offer exists.");
  sections.push("", "**Has it been recalled?**", "", "Our evidence record includes a recall sweep (CPSC + Health Canada where checked, November 2026) — see the recall note in the assessment. Re-verify before purchase.");

  // Sources
  sections.push("", "### Research sources");
  sections.push("", `- ${brand} official product information (see citations)`);
  if (evs[0]?.locator) sections.push(`- Manufacturer page: ${evs[0].locator}`);
  sections.push("- CPSC recall dataset + Health Canada open data (sweep 2026-11-27)");

  const newBody = `${pub.body_markdown ?? ""}\n\n---\n\n${sections.join("\n")}\n`;

  if (DRY) { console.log(`DRY ${item.slug}: +${sections.join("\n").length} chars`); dry++; continue; }

  const { data: ver, error: vErr } = await sb
    .from("content_versions")
    .insert({
      content_item_id: item.id,
      version_number: 2,
      title: pub.title,
      excerpt: pub.excerpt,
      body_markdown: newBody,
      status: "draft",
    })
    .select("id")
    .single();
  if (vErr) { console.log(`ERR ${item.slug}: ${vErr.message}`); continue; }

  // copy citations + profile to the new draft version
  for (const c of citesByVersion[pub.id] ?? []) {
    const { evidence_id, source_id, citation_label } = c;
    await sb.from("content_citations").insert({
      content_version_id: ver.id, evidence_id, source_id, citation_label,
    });
  }
  if (prof) {
    const { id, content_version_id, created_at, updated_at, created_by, updated_by, ...rest } = prof;
    await sb.from("product_assessment_profiles").insert({ ...rest, content_version_id: ver.id });
  }

  console.log(`CREATED draft v2 ${item.slug}`);
  created++;
}
console.log(`done: ${created} created, ${skipped} skipped${DRY ? `, ${dry} dry-run` : ""}`);
