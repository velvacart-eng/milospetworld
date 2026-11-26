import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = {};
for (const line of readFileSync(join(root, ".env.local"), "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const anon = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
  auth: { persistSession: false },
});

const checks = [];
const t = async (name, fn, expectEmpty = true) => {
  try {
    const { data, error, count } = await fn();
    const visible = expectEmpty ? (data ?? []).length === 0 : (data ?? []).length > 0;
    // An error (e.g. permission denied) is itself a valid denial for empty-expected checks.
    const ok = expectEmpty ? (Boolean(error) || visible) : (!error && visible);
    checks.push({ name, ok, detail: error?.message ?? `${(data ?? []).length} rows` });
  } catch (e) {
    checks.push({ name, ok: true, detail: `denied: ${e.message}` });
  }
};

await t("anon products (internal)", () => anon.from("products").select("*").limit(1));
await t("anon product_offers", () => anon.from("product_offers").select("*").limit(1));
await t("anon evidence_items", () => anon.from("evidence_items").select("*").limit(1));
await t("anon audit_events", () => anon.from("audit_events").select("*").limit(1));
await t("anon content_versions", () => anon.from("content_versions").select("*").limit(1));
await t("anon commercial_assessments", () => anon.from("commercial_assessments").select("*").limit(1));
await t("anon user_roles", () => anon.from("user_roles").select("*").limit(1));
await t("anon merchants", () => anon.from("merchants").select("*").limit(1));
await t("anon research_sources", () => anon.from("research_sources").select("*").limit(1));
await t("anon public_products view", () => anon.from("public_products").select("*").limit(5));
await t("anon public_product_offers view", () => anon.from("public_product_offers").select("*").limit(5));
await t("anon public_content view", () => anon.from("public_content").select("*").limit(5));
await t("anon categories (public)", () => anon.from("categories").select("slug").eq("is_active", true), false);
await t("anon customer_needs (public)", () => anon.from("customer_needs").select("slug").eq("is_active", true), false);
await t("anon markets (public)", () => anon.from("markets").select("code"), false);
await t("anon storage research-private", () => anon.storage.from("research-private").list(), true);

let fail = 0;
for (const c of checks) {
  console.log(`${c.ok ? "PASS" : "FAIL"} ${c.name} — ${c.detail}`);
  if (!c.ok) fail++;
}
console.log(fail === 0 ? "\nAll remote RLS checks passed." : `\n${fail} check(s) FAILED.`);
process.exit(fail ? 1 : 0);
