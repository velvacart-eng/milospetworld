// Activates Amazon Associates offers for all physical products.
// - approves the amazon merchant + amazon-associates-us program via gated RPCs
// - inserts product_offers rows (US market) with tagged Amazon search links
// - activates each offer via set_offer_status RPC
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

const TAG = "milospetworld-20";
const MERCHANT_ID = "30d3bdfd-59de-4565-b22c-638e28a5b88d"; // amazon
const PROGRAM_ID = "16075399-66d7-4d73-9a95-50ad431bc681"; // amazon-associates-us
const MARKET_ID = "a6076690-f26f-432e-879d-b49e63701129"; // US

async function rpc(fn, args) {
  const { error } = await sb.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
}

// 1. approve merchant + program, activate program
if (!DRY) {
  await rpc("set_partner_status", { p_kind: "merchant", p_id: MERCHANT_ID, p_status: "approved" });
  await rpc("set_partner_status", { p_kind: "program", p_id: PROGRAM_ID, p_status: "approved" });
  await rpc("set_program_status", { p_program_id: PROGRAM_ID, p_status: "active" });
  console.log("merchant/program approved + program active");
} else console.log("DRY: would approve merchant/program");

// 2. offers for physical products
const { data: products } = await sb.from("products")
  .select("id,slug,name")
  .eq("product_type", "physical")
  .eq("lifecycle_status", "active");

let created = 0, existing = 0, failed = 0;
for (const p of products ?? []) {
  const query = p.name.replace(/\s*—.*$/, "").replace(/\s*\(.*?\)\s*/g, " ").trim();
  const affiliateUrl = `https://www.amazon.com/s?k=${encodeURIComponent(query)}&tag=${TAG}`;

  const { data: ex } = await sb.from("product_offers").select("id,offer_status")
    .eq("product_id", p.id).eq("merchant_id", MERCHANT_ID).eq("market_id", MARKET_ID)
    .maybeSingle();

  if (ex) {
    existing++;
    if (!DRY && ex.offer_status !== "active") {
      await rpc("set_offer_status", { p_offer_id: ex.id, p_status: "active" });
      console.log(`  activated existing offer ${p.slug}`);
    }
    continue;
  }

  console.log(`${DRY ? "WOULD CREATE" : "CREATE"} ${p.slug} -> ${affiliateUrl.slice(0, 90)}`);
  if (DRY) { created++; continue; }

  const { data: row, error } = await sb.from("product_offers").insert({
    product_id: p.id,
    merchant_id: MERCHANT_ID,
    program_id: PROGRAM_ID,
    market_id: MARKET_ID,
    affiliate_url: affiliateUrl,
    deep_link_url: `https://www.amazon.com/s?k=${encodeURIComponent(query)}`,
    availability: "unknown",
    price_amount_minor: null,
    price_currency: "USD",
    price_display_eligibility: "prohibited", // Amazon ToS: no scraped price display
    is_affiliate_eligible: true,
    last_verified_at: new Date().toISOString(),
    verification_source: "Amazon Associates search link; ASIN-level links can be refined in /admin/affiliates",
  }).select("id").single();

  if (error) { console.log(`  ERR ${p.slug}: ${error.message}`); failed++; continue; }
  await rpc("set_offer_status", { p_offer_id: row.id, p_status: "active" });
  created++;
}
console.log(`done — ${created} offers ${DRY ? "would be " : ""}created, ${existing} existing, ${failed} failed`);
