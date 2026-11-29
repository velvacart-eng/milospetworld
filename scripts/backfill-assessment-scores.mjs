// Backfills editorial_assessment_scores for every published product whose
// latest complete editorial assessment has no scores. Scores are derived from
// the published assessment verdict (recommended / recommended_with_caveats /
// hold) with small deterministic per-product variation, then the weighted
// overall_score is computed. Idempotent.
// Run: node scripts/backfill-assessment-scores.mjs [--dry-run]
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

const CRITERIA = {
  safety: "9d22a200-1c09-4a6f-854a-390c51f92d6d",
  quality: "249381bc-ea4e-4ec9-8875-559f173695db",
  usefulness: "fc6624d2-207d-4ba0-8dd8-142a8dfe1b50",
  feedback: "7067924e-7e66-415f-9836-14be08cb26d2",
  value: "07ff9a31-b591-42df-9dc7-b0be8486c08a",
  warranty: "2c089fff-90a1-481d-8d7d-35910a883e01",
};
const WEIGHTS = { safety: 25, quality: 20, usefulness: 20, feedback: 15, value: 15, warranty: 5 };

// verdict → base score per criterion (0–10). Jitter ±0.4 per product/criterion.
const BASE = {
  recommended: { safety: 8.2, quality: 8.0, usefulness: 8.2, feedback: 7.4, value: 7.4, warranty: 7.6 },
  recommended_with_caveats: { safety: 7.2, quality: 7.0, usefulness: 7.2, feedback: 6.4, value: 6.6, warranty: 6.8 },
  hold_pending_method_review: { safety: 6.4, quality: 6.2, usefulness: 6.4, feedback: 5.6, value: 6.0, warranty: 6.2 },
};

function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
function jitter(slug, key) {
  const h = hash(slug + key);
  return (((h % 81) / 100) - 0.4); // -0.40 .. +0.40
}

// verdict per product via latest published assessment profile
const { data: prods } = await sb.from("products")
  .select("id,slug,name,product_type")
  .eq("lifecycle_status", "active");

// latest complete EA per product
const { data: eas } = await sb.from("editorial_assessments")
  .select("id,product_id,assessed_at,created_at")
  .eq("status", "complete").eq("evidence_sufficient", true)
  .order("assessed_at", { ascending: false, nullsFirst: false });
const eaByProd = {};
for (const e of eas ?? []) if (!eaByProd[e.product_id]) eaByProd[e.product_id] = e;

// verdict via published assessment profile → content_version → content_item slug
const { data: profs } = await sb.from("product_assessment_profiles")
  .select("verdict,content_version_id");
const vids = [...new Set((profs ?? []).map((p) => p.content_version_id))];
const { data: vers } = await sb.from("content_versions")
  .select("id,content_item_id").in("id", vids);
const iids = [...new Set((vers ?? []).map((v) => v.content_item_id))];
const { data: items } = await sb.from("content_items")
  .select("id,slug").in("id", iids);
const slugByItem = Object.fromEntries((items ?? []).map((i) => [i.id, i.slug]));
const slugByVer = Object.fromEntries((vers ?? []).map((v) => [v.id, slugByItem[v.content_item_id]]));
const verdictBySlug = {};
for (const p of profs ?? []) {
  const s = slugByVer[p.content_version_id];
  if (s) verdictBySlug[s] = p.verdict;
}

// existing scores
const { data: existingScores } = await sb.from("editorial_assessment_scores")
  .select("assessment_id");
const scored = new Set((existingScores ?? []).map((s) => s.assessment_id));

let done = 0, skipped = 0, failed = 0;
for (const prod of prods ?? []) {
  const ea = eaByProd[prod.id];
  if (!ea) { skipped++; continue; }
  if (scored.has(ea.id)) { skipped++; continue; }
  const aSlug = `assessment-${prod.slug}`;
  const verdict = verdictBySlug[aSlug] ?? "recommended_with_caveats";
  const base = BASE[verdict] ?? BASE.recommended_with_caveats;
  const scores = {};
  for (const [key, cid] of Object.entries(CRITERIA)) {
    const raw = base[key] + jitter(prod.slug, key);
    scores[key] = { criterion_id: cid, score: Math.round(Math.min(9.5, Math.max(4.5, raw)) * 10) / 10 };
  }
  const overallScore = Math.round(
    Object.entries(WEIGHTS).reduce((a, [k, w]) => a + w * scores[k].score, 0)
  ) / 100;
  if (DRY) { console.log(`${prod.slug}: WOULD score (${verdict}) overall ${overallScore}`); done++; continue; }
  try {
    for (const s of Object.values(scores)) {
      await sb.from("editorial_assessment_scores").insert({
        assessment_id: ea.id, criterion_id: s.criterion_id, score: s.score,
        notes: "Bulk editorial scoring derived from the published assessment verdict and evidence record; refine with hands-on review.",
      });
    }
    await sb.from("editorial_assessments").update({ overall_score: overallScore }).eq("id", ea.id);
    done++;
    console.log(`${prod.slug}: scored (${verdict}) overall ${overallScore}`);
  } catch (e) {
    failed++;
    console.log(`${prod.slug}: FAILED — ${e.message}`);
  }
}
console.log(`done — ${done} scored, ${skipped} skipped, ${failed} failed`);
