// Checks every public affiliate offer URL: HTTP status + whether the
// destination looks like a real product page.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env.prod"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const { data: offers } = await sb
  .from("public_product_offers")
  .select("id, affiliate_url, merchant_name");
console.log(offers.length, "public offers to check");

const results = { ok: 0, dead: [], redirected: [], error: [] };
for (const o of offers) {
  const url = o.affiliate_url;
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: { "User-Agent": UA, Accept: "text/html" },
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
    });
    const finalUrl = res.url;
    const text = res.status === 200 ? (await res.text()).slice(0, 300000) : "";
    const isAmazon404 =
      /Dogs of Amazon|page not found|couldn't find that page/i.test(text) ||
      res.status === 404;
    const offDomain = !finalUrl.includes("amazon.com") && url.includes("amazon.com");
    if (res.status >= 400 || isAmazon404) {
      results.dead.push({ url, status: res.status, merchant: o.merchant_name });
      console.log(" DEAD", res.status, url.slice(0, 80));
    } else if (offDomain || (finalUrl !== url && !finalUrl.startsWith(url.split("?")[0].split("/ref")[0]))) {
      results.redirected.push({ url, finalUrl: finalUrl.slice(0, 110) });
      console.log(" REDIR", res.status, url.slice(0, 60), "->", finalUrl.slice(0, 70));
    } else {
      results.ok++;
    }
  } catch (e) {
    results.error.push({ url, err: String(e).slice(0, 80) });
    console.log(" ERR", url.slice(0, 80), String(e).slice(0, 60));
  }
  await sleep(900);
}
console.log("\n=== SUMMARY ===");
console.log("OK:", results.ok);
console.log("Dead/404:", results.dead.length);
console.log("Redirected elsewhere:", results.redirected.length);
console.log("Fetch errors:", results.error.length);
if (results.dead.length) results.dead.forEach(d => console.log("  dead:", d.url.slice(0,100)));
if (results.error.length) results.error.forEach(d => console.log("  err:", d.url.slice(0,100)));
