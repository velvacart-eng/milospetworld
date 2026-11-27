// Temporary launch-fixture: flips 3 products + 2 guides to published so
// populated pages can be screenshotted locally, then reverts to draft.
// Usage: node scripts/fixture-populated.mjs publish|revert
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
const mode = process.argv[2];

const PRODUCTS = [
  "kong-classic-dog-toy",
  "outward-hound-fun-feeder-slo-bowl",
  "ruffwear-front-range-harness",
];
const GUIDES = [
  "essential-puppy-supplies-new-dog-owners",
  "how-to-choose-the-right-dog-harness",
];

if (mode === "publish") {
  for (const slug of PRODUCTS) {
    const { error } = await sb.from("products").update({
      editorial_status: "published",
      lifecycle_status: "active",
      safety_review_status: "cleared",
    }).eq("slug", slug);
    if (error) throw new Error(`product ${slug}: ${error.message}`);
  }
  for (const slug of GUIDES) {
    const { data: item } = await sb.from("content_items").select("id")
      .eq("slug", slug).single();
    const { data: ver } = await sb.from("content_versions").select("id")
      .eq("content_item_id", item.id).eq("version_number", 1).single();
    await sb.from("content_versions").update({ status: "published" }).eq("id", ver.id);
    const { error } = await sb.from("content_items").update({
      workflow_status: "published",
      published_version_id: ver.id,
      first_published_at: new Date().toISOString(),
    }).eq("id", item.id);
    if (error) throw new Error(`guide ${slug}: ${error.message}`);
  }
  console.log("fixture published:", PRODUCTS.length, "products,", GUIDES.length, "guides");
} else if (mode === "revert") {
  for (const slug of PRODUCTS) {
    await sb.from("products").update({
      editorial_status: "draft",
      lifecycle_status: "draft",
      safety_review_status: "not_started",
    }).eq("slug", slug);
  }
  for (const slug of GUIDES) {
    const { data: item } = await sb.from("content_items").select("id")
      .eq("slug", slug).single();
    const { data: ver } = await sb.from("content_versions").select("id")
      .eq("content_item_id", item.id).eq("version_number", 1).single();
    await sb.from("content_versions").update({ status: "draft" }).eq("id", ver.id);
    await sb.from("content_items").update({
      workflow_status: "draft",
      published_version_id: null,
      first_published_at: null,
    }).eq("id", item.id);
  }
  console.log("fixture reverted to draft");
} else {
  console.log("usage: publish|revert");
}
