// Comprehensive two-site audit: milospetworld.com + shop.milospetworld.com
// Checks every page for status errors, wrong-host links, canonical conflicts.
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
const UA = { "User-Agent": "Mozilla/5.0 (audit-bot)" };
const MAIN = "https://milospetworld.com";
const SHOP = "https://shop.milospetworld.com";

async function head(url) {
  try {
    const res = await fetch(url, { headers: UA, redirect: "manual", signal: AbortSignal.timeout(20000) });
    let html = "";
    if (res.status === 200 && (res.headers.get("content-type") || "").includes("html")) {
      html = await res.text();
    }
    return { status: res.status, location: res.headers.get("location"), html };
  } catch (e) {
    return { status: 0, error: String(e).slice(0, 60) };
  }
}

// ---------- collect all URLs ----------
const urls = [];

// static main-site routes
["/","/products","/brands","/compare","/dog-breeds","/guides","/journal","/free","/tools","/about","/contact","/training","/shop-by-need","/meet-milo","/how-we-research","/editorial-policy","/affiliate-disclosure","/privacy-policy","/terms","/cookie-policy","/photo-credits","/sitemap.xml","/robots.txt",
 "/dogs/training","/dogs/toys-enrichment","/dogs/grooming","/dogs/feeding","/dogs/walking-travel","/dogs/smart-tech","/dogs/beds-comfort","/dogs/gifts-keepsakes",
 "/tools/dog-age-calculator","/tools/dog-body-condition","/tools/dog-feeding-calculator","/tools/dog-product-finder",
 "/free/new-puppy-checklist","/free/dog-food-safety","/free/first-30-days","/free/vet-visit-prep",
].forEach(p => urls.push({ host: MAIN, path: p, expect: 200 }));

// dynamic main-site slugs
const { data: prods } = await sb.from("public_products").select("slug");
(prods || []).forEach(p => urls.push({ host: MAIN, path: `/products/${p.slug}`, expect: 200 }));
const { data: guides } = await sb.from("public_content").select("slug,kind");
(guides || []).forEach(g => urls.push({ host: MAIN, path: `/${g.kind === "guide" ? "guides" : g.kind === "journal" ? "journal" : "free"}/${g.slug}`, expect: 200 }));
const { data: comps } = await sb.from("public_comparisons").select("slug");
(comps || []).forEach(c => urls.push({ host: MAIN, path: `/compare/${c.slug}`, expect: 200 }));

// store routes
["/","/cart","/checkout","/track","/contact","/shipping-returns","/sitemap.xml","/robots.txt",
 "/category/feeding","/category/walking","/category/toys","/category/training","/category/grooming","/category/comfort","/category/tech",
].forEach(p => urls.push({ host: SHOP, path: p, expect: 200 }));
const { data: storeProds } = await sb.from("store_products").select("slug");
(storeProds || []).forEach(p => urls.push({ host: SHOP, path: `/product/${p.slug}`, expect: 200 }));

// host-boundary expectations
urls.push(
  { host: SHOP, path: "/about", expect: 308, expectLocation: `${MAIN}/about` },
  { host: MAIN, path: "/store", expect: 308, expectLocation: `${SHOP}/` },
  { host: MAIN, path: "/store/product/x", expect: 308, expectLocation: `${SHOP}/product/x` },
  { host: SHOP, path: "/products", expect: 308, expectLocation: `${MAIN}/products` },
);

console.log(`Auditing ${urls.length} URLs...`);

// ---------- crawl ----------
const issues = [];
let checked = 0;
const CONCURRENCY = 6;
async function worker(queue) {
  while (queue.length) {
    const u = queue.shift();
    const full = u.host + u.path;
    const r = await head(full);
    checked++;
    if (r.status === 0) { issues.push(`DOWN ${full} — ${r.error}`); continue; }
    if (u.expect === 200 && r.status !== 200) {
      issues.push(`BAD ${r.status} ${full}`);
      continue;
    }
    if (u.expect === 308) {
      const loc = r.location?.replace(/\/$/, "");
      const want = u.expectLocation?.replace(/\/$/, "");
      if (r.status !== 308 && r.status !== 307) issues.push(`NO-REDIRECT ${r.status} ${full} (want 308 -> ${want})`);
      else if (want && loc !== want) issues.push(`WRONG-REDIRECT ${full} -> ${loc} (want ${want})`);
    }
    if (r.html) {
      // wrong-host internal links
      if (u.host === SHOP) {
        const badLinks = [...r.html.matchAll(/href="https:\/\/milospetworld\.com(\/store[^"]*)"/g)];
        if (badLinks.length) issues.push(`CROSS-LINK ${full} links to milospetworld.com${badLinks[0][1]}`);
        // canonical must be shop host
        const canon = r.html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
        if (canon && !canon.startsWith(SHOP)) issues.push(`CANON-HOST ${full} canonical -> ${canon}`);
      } else {
        const storeLinks = [...r.html.matchAll(/href="https:\/\/milospetworld\.com\/store[^"]*"/g)];
        if (storeLinks.length) issues.push(`CROSS-LINK ${full} links to apex /store path`);
        const canon = r.html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
        if (canon && canon.startsWith(SHOP)) issues.push(`CANON-HOST ${full} canonical -> ${canon}`);
      }
      // detect error pages served with 200
      if (/page you.re looking for doesn.t exist/i.test(r.html) && r.status === 200) {
        issues.push(`SOFT-404 ${full}`);
      }
    }
  }
}
const queue = [...urls];
await Promise.all(Array.from({ length: CONCURRENCY }, () => worker(queue)));
console.log(`checked ${checked} URLs\n=== ISSUES (${issues.length}) ===`);
issues.forEach((i) => console.log(" ", i));
if (!issues.length) console.log("  none — all clean");
