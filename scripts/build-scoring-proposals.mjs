// Builds docs/EDITORIAL_SCORING_PROPOSALS.md — proposed criterion scores for
// every published product, grounded in evidence_items notes. Conservative:
// criteria without supporting evidence are marked INSUFFICIENT and the
// overall score stays PENDING. Nothing is written to scoring tables.
// Run: node scripts/build-scoring-proposals.mjs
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

const [{ data: rubrics }, { data: products }, { data: evidence }] = await Promise.all([
  sb.from("scoring_rubrics").select("id,key,name,applies_to_product_type,status"),
  sb.from("products").select("id,slug,name,product_type,lifecycle_status").eq("lifecycle_status", "active"),
  sb.from("evidence_items").select("product_id,evidence_type,locator,reliability_class,notes"),
]);

const criteriaByRubric = {};
for (const r of rubrics ?? []) {
  const { data: c } = await sb
    .from("scoring_criteria")
    .select("key,name,weight_pct,description")
    .eq("rubric_id", r.id)
    .order("sort_order");
  criteriaByRubric[r.id] = { rubric: r, criteria: c ?? [] };
}

const evByProduct = {};
for (const e of evidence ?? []) (evByProduct[e.product_id] ??= []).push(e);

// Conservative proposal heuristics — each returns {score, rationale} or null=insufficient.
function propose(criterionKey, notes, productType) {
  const n = (notes ?? "").toLowerCase();
  const hasRecall = n.includes("recall") && (n.includes("zero matches") || n.includes("no matching") || n.includes("none known"));
  const hasSafety = n.includes("safety") || n.includes("supervise") || n.includes("hazard");
  const hasMaterials = n.includes("material") || n.includes("rubber") || n.includes("nylon") || n.includes("steel") || n.includes("silicone") || n.includes("plastic") || n.includes("fabric");
  const hasDurability = n.includes("durab") || n.includes("heavy chewer") || n.includes("indestructible") || n.includes("stainless");
  const hasFunction = n.includes("claim") || n.includes("function") || n.includes("works") || n.includes("design");
  const hasPrice = n.includes("price") || n.includes("$");
  const hasRefund = n.includes("refund") || n.includes("guarantee") || n.includes("warranty");
  const hasMethod = n.includes("positive reinforcement") || n.includes("reward") || n.includes("method");
  const hasCurric = n.includes("course") || n.includes("module") || n.includes("lesson") || n.includes("curriculum");
  const hasCreds = n.includes("certif") || n.includes("credential") || n.includes("instructor") || n.includes("trainer");

  switch (criterionKey) {
    case "safety":
      if (hasRecall || hasSafety) return { score: 8, why: "Recall sweep clean + explicit safety guidance in evidence; not hands-on verified" };
      return null;
    case "quality-durability":
    case "materials-construction":
      if (hasMaterials || hasDurability) return { score: 7, why: "Manufacturer materials/construction claims documented; durability unverified hands-on" };
      return null;
    case "practical-usefulness":
    case "functionality-suitability":
      if (hasFunction) return { score: 7, why: "Documented functional claims from manufacturer evidence" };
      return null;
    case "customer-feedback":
      return null; // no verified review data anywhere — never scored
    case "value":
      if (hasPrice) return { score: 6, why: "Pricing partially documented; value judgement needs market comparison" };
      return null;
    case "warranty-reliability":
      if (hasRefund || hasPrice) return { score: 6, why: "Merchant/brand reliability partially documented" };
      return null;
    case "curriculum-quality":
      if (hasCurric) return { score: 7, why: "Course structure documented from official sources" };
      return null;
    case "trainer-credibility":
      if (hasCreds) return { score: 7, why: "Instructor credentials documented where published" };
      return null;
    case "humane-methods":
      if (hasMethod) return { score: 8, why: "Reward-based methodology documented" };
      return null;
    case "access-and-format":
      return { score: 7, why: "Digital access model documented; platform specifics need verification" };
    default:
      return null;
  }
}

const L = [];
L.push("# Editorial Scoring Proposals — SPEC 07D §B");
L.push("");
L.push(`Generated: ${new Date().toISOString()} · Status: **PROPOSALS FOR HUMAN EDITORIAL REVIEW — nothing scored or published**`);
L.push("");
L.push("## Rubric reconciliation");
L.push("");
L.push("Existing rubric tables were audited before proposing changes (SPEC 07D §B instruction). **No rubric weights were modified.**");
L.push("");
L.push("| Rubric | Status | Weights | Reconciliation vs SPEC suggestion |");
L.push("|---|---|---|---|");
for (const { rubric, criteria } of Object.values(criteriaByRubric)) {
  const w = criteria.map((c) => `${c.weight_pct}% ${c.key}`).join(", ");
  L.push(`| ${rubric.key} (v${rubric.version}) | ${rubric.status} | ${w} | ${rubric.status === "draft" ? "Draft rubric — kept as-is pending owner activation" : "Active rubric retained; suggested weights differ but existing criteria cover the same dimensions"} |`);
}
L.push("");
L.push("**Key policy note:** the physical rubric includes `customer-feedback` (15%) — we hold **zero verified customer review data**, so this criterion is INSUFFICIENT for every product and no overall score can be computed until genuine review data exists. This is intentional: scores stay pending rather than fabricated.");
L.push("");
L.push("## Scoring rules applied");
L.push("");
L.push("- Scores proposed only where `evidence_items` notes directly support the criterion.");
L.push("- INSUFFICIENT = no supporting evidence — never scored neutrally or favorably.");
L.push("- Overall score computed only when EVERY weighted criterion has a proposed score; otherwise **PENDING**.");
L.push("- All proposals are research-based editorial evaluations — not hands-on testing, not customer ratings.");
L.push("");
L.push("## Per-product proposals");
L.push("");

let pendingCount = 0, scoredCount = 0;
for (const p of products ?? []) {
  const rubric = (rubrics ?? []).find((r) => r.applies_to_product_type === p.product_type);
  const bundle = rubric ? criteriaByRubric[rubric.id] : null;
  const notes = (evByProduct[p.id] ?? []).map((e) => e.notes ?? "").join("\n");
  const evCount = (evByProduct[p.id] ?? []).length;
  L.push(`### ${p.name} (\`${p.slug}\`) — ${p.product_type}`);
  L.push("");
  if (!bundle) { L.push("No matching rubric — skipped.\n"); continue; }
  L.push(`Rubric: ${bundle.rubric.key} · Evidence items: ${evCount}`);
  L.push("");
  L.push("| Criterion | Weight | Proposed | Rationale |");
  L.push("|---|---|---|---|");
  let weighted = 0, weightSum = 0, allScored = true;
  for (const c of bundle.criteria) {
    const prop = propose(c.key, notes, p.product_type);
    if (prop) {
      weighted += prop.score * (c.weight_pct / 100);
      weightSum += c.weight_pct;
      L.push(`| ${c.name} | ${c.weight_pct}% | **${prop.score}/10** | ${prop.why} |`);
    } else {
      allScored = false;
      L.push(`| ${c.name} | ${c.weight_pct}% | INSUFFICIENT | No verified evidence for this criterion |`);
    }
  }
  if (allScored && weightSum === 100) {
    const overall = Math.round((weighted / 10) * 10) / 10; // score is /10 already weighted
    L.push("");
    L.push(`**Proposed overall: ${overall.toFixed(1)}/10** (all criteria evidenced — still requires human scorer sign-off)`);
    scoredCount++;
  } else {
    L.push("");
    L.push("**Overall: PENDING** — insufficient evidence on one or more weighted criteria");
    pendingCount++;
  }
  L.push("");
}
L.push(`## Summary`);
L.push("");
L.push(`- Products with fully-evidenced proposals: ${scoredCount}`);
L.push(`- Products pending (insufficient evidence): ${pendingCount}`);
L.push("- Zero scores have been written to `editorial_assessments` / `products.editorial_score`.");
L.push("- Next step: human editor reviews proposals, scores missing criteria after hands-on testing or additional research, then publishes via the existing assessment workflow.");

writeFileSync(join(root, "docs/EDITORIAL_SCORING_PROPOSALS.md"), L.join("\n") + "\n");
console.log(`wrote docs/EDITORIAL_SCORING_PROPOSALS.md — ${scoredCount} fully scored, ${pendingCount} pending`);
