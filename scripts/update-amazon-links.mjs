// Updates Amazon offer links from scripts/amazon-links.json.
// Accepts full amazon.com URLs or bare ASINs (e.g. B0002AR0II).
// Appends the Associates tag automatically; stores the clean URL as
// deep_link_url. Only touches offers on the amazon merchant.
// Run: node scripts/update-amazon-links.mjs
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
const TAG = "milospetworld-20";
const AMAZON_MERCHANT = "30d3bdfd-59de-4565-b22c-638e28a5b88d";

const links = JSON.parse(readFileSync(join(root, "scripts/amazon-links.json"), "utf8"));

function normalize(input) {
  const v = input.trim();
  if (!v) return null;
  // bare ASIN
  if (/^B0[A-Z0-9]{8}$/i.test(v) || /^[A-Z0-9]{10}$/i.test(v)) {
    return { deep: `https://www.amazon.com/dp/${v.toUpperCase()}`, asin: v.toUpperCase() };
  }
  try {
    const u = new URL(v);
    if (!u.hostname.includes("amazon.")) return null;
    u.searchParams.delete("tag");
    const asin = u.pathname.match(/\/(?:dp|gp\/product|product)\/([A-Z0-9]{10})/i)?.[1]
      ?? u.searchParams.get("asin");
    return { deep: u.toString(), asin: asin?.toUpperCase() ?? null };
  } catch {
    return null;
  }
}

let updated = 0, skipped = 0, failed = 0;
for (const [slug, raw] of Object.entries(links)) {
  if (slug.startsWith("_")) continue;
  const n = normalize(raw ?? "");
  if (!n) { skipped++; continue; }

  const { data: prod } = await sb.from("products").select("id,slug")
    .eq("slug", slug).maybeSingle();
  if (!prod) { console.log(`${slug}: product not found`); failed++; continue; }

  const { data: offer } = await sb.from("product_offers").select("id,offer_status")
    .eq("product_id", prod.id).eq("merchant_id", AMAZON_MERCHANT).maybeSingle();
  if (!offer) { console.log(`${slug}: no amazon offer`); failed++; continue; }

  const affiliateUrl = `${n.deep}${n.deep.includes("?") ? "&" : "?"}tag=${TAG}`;
  const { error } = await sb.from("product_offers").update({
    affiliate_url: affiliateUrl,
    deep_link_url: n.deep,
    last_verified_at: new Date().toISOString(),
    verification_source: n.asin
      ? `Amazon Associates direct link (ASIN ${n.asin})`
      : "Amazon Associates direct product link",
  }).eq("id", offer.id);
  if (error) { console.log(`${slug}: ${error.message}`); failed++; continue; }
  updated++;
  console.log(`${slug}: ${n.asin ? `ASIN ${n.asin}` : n.deep.slice(0, 80)}`);
}
console.log(`done — ${updated} updated, ${skipped} empty/skipped, ${failed} failed`);
