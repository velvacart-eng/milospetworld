// Restores held/excluded products to unpublished status (SPEC-07C P0 §7).
// Uses the gated archive_product + unpublish_content_item RPCs — both write
// audit events. Service role is permitted by design for these functions.
//
// doggy-dan-online-trainer: held pending method review (owner decision).
// zak-george-dog-training: free resource — excluded from the commercial
//   affiliate catalogue; must not sit among paid partner products.
//
// Run: node scripts/restore-held-products.mjs [--dry-run]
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

const HELD = [
  { slug: "doggy-dan-online-trainer", reason: "Held pending method review (owner decision 2026-11)" },
  { slug: "zak-george-dog-training", reason: "Free resource — excluded from commercial affiliate catalogue" },
];

for (const h of HELD) {
  const { data: product } = await sb.from("products")
    .select("id,slug,name,lifecycle_status").eq("slug", h.slug).maybeSingle();
  if (!product) { console.log(`${h.slug}: not found`); continue; }
  if (product.lifecycle_status !== "active") { console.log(`${h.slug}: already ${product.lifecycle_status}`); continue; }

  const { data: item } = await sb.from("content_items")
    .select("id,workflow_status").eq("kind", "product_assessment")
    .eq("slug", `assessment-${h.slug}`).maybeSingle();

  if (DRY) {
    console.log(`DRY: would archive ${h.slug} + unpublish assessment ${item?.id ?? "none"}`);
    continue;
  }

  const { error: aErr } = await sb.rpc("archive_product", {
    p_product_id: product.id, p_reason: h.reason,
  });
  if (aErr) { console.log(`${h.slug}: archive FAILED — ${aErr.message}`); continue; }

  if (item) {
    const { error: uErr } = await sb.rpc("unpublish_content_item", {
      p_item_id: item.id, p_reason: h.reason,
    });
    if (uErr) console.log(`${h.slug}: archived but assessment unpublish FAILED — ${uErr.message}`);
  }
  console.log(`${h.slug}: restored to unpublished (${h.reason})`);
}
