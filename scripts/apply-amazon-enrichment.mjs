// Applies scripts/amazon-enrichment/<slug>.json to the catalogue:
//   - main product image -> brand-assets storage + product_media (replaces
//     the editorial placeholder cover, keeps gallery slots for extras)
//   - Amazon USD price -> product_offers (price_amount_minor, availability,
//     last_verified_at, verification_source)
//   - real short_description / summary / description from title + bullets
//     where the current text is a draft placeholder
// Run: node scripts/apply-amazon-enrichment.mjs [--dry]
import { createClient } from "@supabase/supabase-js";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, extname } from "node:path";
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
const DRY = process.argv.includes("--dry");
const TODAY = new Date().toISOString().slice(0, 10);
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0";

const dir = join(root, "scripts/amazon-enrichment");
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")) : [];

function clean(s) {
  return String(s ?? "")
    .replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&")
    .replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}
function clip(s, n) {
  s = clean(s);
  return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…";
}
let imgOk = 0, priceOk = 0, descOk = 0, skipped = 0, failed = 0;
for (const file of files) {
  const d = JSON.parse(readFileSync(join(dir, file), "utf8"));
  const slug = d.slug;
  try {
    const { data: prod } = await sb.from("products").select("id,name,summary,short_description,description")
      .eq("slug", slug).maybeSingle();
    if (!prod) { console.log(`${slug}: product not found`); failed++; continue; }

    // ---------- images ----------
    const imgDir = join(dir, "img");
    const local = ["-1.jpg", "-1.png", "-1.webp", ".jpg", ".png", ".webp"]
      .map((s) => join(imgDir, slug + s)).find((p) => existsSync(p) && statSync(p).size > 5000);
    let imagePath = null;
    if (local) {
      imagePath = `products/amazon/${slug}-1${extname(local)}`;
      imgOk++;
    } else if (d.image_url) {
      // try downloading now
      const dest = join(imgDir, `${slug}-1.jpg`);
      if (!DRY) {
        const res = await fetch(d.image_url, { headers: { "user-agent": UA, accept: "image/*" } });
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length > 5000) { (await import("node:fs")).writeFileSync(dest, buf); imagePath = `products/amazon/${slug}-1.jpg`; imgOk++; }
        }
      }
    }
    if (imagePath && !DRY) {
      const buf = readFileSync(local ?? join(imgDir, `${slug}-1.jpg`));
      const ext = extname(local ?? join(imgDir, `${slug}-1.jpg`));
      const upPath = `products/amazon/${slug}-1${ext}`;
      const up = await sb.storage.from("brand-assets").upload(upPath, buf, {
        contentType: ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg",
        upsert: true,
      });
      if (up.error) console.log(`  ${slug}: image upload failed ${up.error.message}`);
      else {
        // replace the sort_order=0 cover row (editorial placeholder) or insert
        const { data: covers } = await sb.from("product_media").select("id,sort_order")
          .eq("product_id", prod.id).order("sort_order").limit(1);
        const title = clean(d.title) || prod.name;
        if (covers?.length) {
          await sb.from("product_media").update({
            storage_path: upPath, alt_text: clip(title, 120),
            source: "manufacturer", owner: clean(d.title)?.split("|")[0]?.trim() || "Amazon listing",
            license: "manufacturer image via Amazon listing — affiliate promotional use",
            attribution: "Amazon product listing", approval_status: "approved",
          }).eq("id", covers[0].id);
        } else {
          await sb.from("product_media").insert({
            product_id: prod.id, storage_bucket: "brand-assets", storage_path: upPath,
            kind: "image", alt_text: clip(title, 120), source: "manufacturer",
            owner: "Amazon listing", license: "manufacturer image via Amazon listing — affiliate promotional use",
            permitted_usage: "milospetworld.com editorial catalogue",
            attribution: "Amazon product listing", approval_status: "approved", sort_order: 0,
          });
        }
      }
    }

    // ---------- offer price ----------
    if (d.currency === "USD" && typeof d.price_amount === "number" && d.price_amount > 0) {
      const minor = Math.round(d.price_amount * 100);
      const { data: offers } = await sb.from("product_offers").select("id")
        .eq("product_id", prod.id);
      for (const o of offers ?? []) {
        await sb.from("product_offers").update({
          price_amount_minor: minor, price_currency: "USD",
          availability: d.in_stock === false ? "out_of_stock" : "in_stock",
          price_display_eligibility: "allowed",
          last_verified_at: new Date().toISOString(),
          verification_source: `Amazon.com product page (${d.asin}), checked ${TODAY}`,
        }).eq("id", o.id);
      }
      priceOk++;
    }

    // ---------- descriptions ----------
    const isDraft = (s) => !s || /draft record|pending editorial/i.test(s);
    const title = clean(d.title);
    const bullets = (d.bullets ?? []).map(clean).filter(Boolean);
    const updates = {};
    if (isDraft(prod.short_description) || isDraft(prod.summary)) {
      updates.short_description = clip(title || prod.name, 160);
      updates.summary = clip(
        [title, bullets[0]].filter(Boolean).join(" — ") || prod.summary, 500);
      descOk++;
    }
    if (isDraft(prod.description) && bullets.length) {
      updates.description = bullets.map((b) => `• ${b}`).join("\n\n");
    }
    if (Object.keys(updates).length && !DRY) {
      await sb.from("products").update(updates).eq("id", prod.id);
    }
    console.log(`${slug}: img=${imagePath ? "yes" : "no"} price=${d.currency === "USD" ? d.price_amount : "n/a"} desc=${Object.keys(updates).length ? "yes" : "skip"}`);
  } catch (e) {
    console.log(`${slug}: ERROR ${e.message}`); failed++;
  }
}
console.log(`\ndone — images:${imgOk} prices:${priceOk} descs:${descOk} failed:${failed}`);
