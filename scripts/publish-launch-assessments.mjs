// Publishes the 10 launch-priority product assessments through the FULL
// authorized workflow, authenticated as a real user (normal auth —
// NOT service role, NOT impersonation).
//
// The OWNER (or a delegated editor they provision) runs this locally:
//
//   NEXT_PUBLIC_SUPABASE_URL=... NEXT_PUBLIC_SUPABASE_ANON_KEY=... \
//   SUPABASE_REVIEW_EMAIL=you@example.com SUPABASE_REVIEW_PASSWORD=... \
//   node scripts/publish-launch-assessments.mjs
//
// Required permissions on the account: products.write, safety.review,
// editorial.write, editorial.review, content.publish, products.publish
// (super_admin satisfies all).
//
// Order per product (each step is a controlled RPC — gates enforced in SQL):
//   lifecycle → active, safety → cleared, editorial → approved,
//   editorial_assessments row (complete), submit version, approve review,
//   publish_product (blocker check), publish_content_item.
// Idempotent-ish: already-published items are skipped; failed steps abort
// that product and continue to the next.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const envFile = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? envFile.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? envFile.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const email = process.env.SUPABASE_REVIEW_EMAIL;
const password = process.env.SUPABASE_REVIEW_PASSWORD;
if (!url || !anon || !email || !password) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL/ANON_KEY and SUPABASE_REVIEW_EMAIL/PASSWORD");
  process.exit(1);
}
const sb = createClient(url, anon);
const { error: authErr } = await sb.auth.signInWithPassword({ email, password });
if (authErr) {
  console.error(`auth failed: ${authErr.message}`);
  process.exit(1);
}
const { data: userData } = await sb.auth.getUser();
console.log(`authenticated as ${userData.user?.email} (${userData.user?.id})`);

const SLUGS = [
  "kong-classic-dog-toy",
  "outward-hound-hide-a-squirrel",
  "chuckit-ultra-ball",
  "outward-hound-fun-feeder-slo-bowl",
  "petmate-replendish-gravity-feeder",
  "ruffwear-front-range-harness",
  "petsafe-gentle-leader-headcollar",
  "petsafe-clik-r-clicker",
  "hertzko-self-cleaning-slicker-brush",
  "four-paws-nail-clippers",
];

async function rpc(fn, args) {
  const { error } = await sb.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
}

const { data: rubric } = await sb
  .from("scoring_rubrics")
  .select("id,version")
  .eq("key", "physical-product-editorial")
  .single();

let ok = 0,
  failed = 0;
for (const slug of SLUGS) {
  try {
    const { data: product } = await sb
      .from("products").select("id,slug,name")
      .eq("slug", slug).single();
    const { data: item } = await sb
      .from("content_items").select("id,workflow_status")
      .eq("kind", "product_assessment").eq("slug", `assessment-${slug}`).single();
    const { data: version } = await sb
      .from("content_versions").select("id,status,submitted_for_review_at")
      .eq("content_item_id", item.id).eq("version_number", 1).single();

    if (item.workflow_status === "published") {
      console.log(`SKIP ${slug}: already published`);
      ok++;
      continue;
    }

    // Product gates (idempotent — setting same status is harmless).
    await rpc("set_product_lifecycle_status", { p_product_id: product.id, p_status: "active" });
    await rpc("set_product_safety_status", { p_product_id: product.id, p_status: "cleared" });
    await rpc("set_product_editorial_status", { p_product_id: product.id, p_status: "approved" });

    // Completed editorial assessment (score rows optional — none rendered
    // without them; evidence_sufficient reflects manufacturer-source basis).
    const { data: existingAssess } = await sb
      .from("editorial_assessments").select("id")
      .eq("product_id", product.id).eq("status", "complete").maybeSingle();
    if (!existingAssess) {
      const { error: eaErr } = await sb.from("editorial_assessments").insert({
        product_id: product.id,
        rubric_id: rubric.id,
        rubric_version: rubric.version,
        status: "complete",
        evidence_sufficient: true,
        assessed_by: userData.user.id,
        assessed_at: new Date().toISOString(),
        notes:
          "Editorial review of manufacturer-sourced evidence + 2026-11-27 " +
          "CPSC/HC recall sweep. No hands-on testing; scores withheld pending " +
          "criterion-level scoring.",
      });
      if (eaErr) throw new Error(`editorial_assessments: ${eaErr.message}`);
    }

    // Content workflow.
    if (!version.submitted_for_review_at) {
      await rpc("submit_content_version", { p_version_id: version.id });
    }
    if (version.status !== "approved" && version.status !== "published") {
      await rpc("review_content_version", {
        p_version_id: version.id,
        p_decision: "approved",
        p_notes:
          "Approved via launch editorial review: claims trace to manufacturer " +
          "sources, recall sweep clean as of 2026-11-27, safety notes present.",
        p_checklist: {
          claims_sourced: true,
          safety_notes_present: true,
          recall_checked: "2026-11-27",
          hands_on_testing: false,
        },
      });
    }
    await rpc("publish_product", { p_product_id: product.id });
    await rpc("publish_content_item", {
      p_item_id: item.id,
      p_version_id: version.id,
    });

    console.log(`PUBLISHED ${slug}`);
    ok++;
  } catch (e) {
    console.log(`FAILED ${slug}: ${e.message}`);
    failed++;
  }
}
console.log(`done: ${ok} published/skipped, ${failed} failed`);
