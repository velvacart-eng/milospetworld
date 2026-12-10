// Deep audit: per-URL renders — h1, title len, meta desc, JSON-LD parse,
// img alts, internal links, broken images (sampled).
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";

const env = Object.fromEntries(readFileSync(".env.prod","utf8").split(/\r?\n/)
  .filter(l=>l.includes("=")&&!l.trim().startsWith("#"))
  .map(l=>{const i=l.indexOf("=");return[l.slice(0,i).trim(),l.slice(i+1).trim().replace(/^"|"$/g,"")];}));
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const HOSTS = ["https://milospetworld.com","https://shop.milospetworld.com"];
const issues = [];

async function fetchText(url) {
  try {
    const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(20000) });
    return { status: r.status, html: r.status===200 ? await r.text() : "" };
  } catch(e){ return { status: 0, html:"", err:String(e).slice(0,80) }; }
}

function sitemapUrls(xml){
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
}

async function auditPage(url){
  const {status, html, err} = await fetchText(url);
  const tag = `[${status}]`;
  if (status!==200){ issues.push(`${tag} BAD ${url} ${err??""}`); return {html:"",status}; }
  const h1s = [...html.matchAll(/<h1[\s>]/g)].length;
  if (h1s===0) issues.push(`NOH1 ${url}`);
  if (h1s>1) issues.push(`MULTI-H1(${h1s}) ${url}`);
  const decode = (s) => s.replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  const title = decode((html.match(/<title>([^<]*)<\/title>/)||[])[1]??"");
  if (!title) issues.push(`NOTITLE ${url}`);
  else if (title.length>65) issues.push(`LONG-TITLE(${title.length}) ${url}`);
  else if (title.length<15) issues.push(`SHORT-TITLE(${title.length}) ${url}`);
  const desc = decode((html.match(/name="description" content="([^"]*)"/)||[])[1]??"");
  if (!desc) issues.push(`NODESC ${url}`);
  else if (desc.length>170) issues.push(`LONG-DESC(${desc.length}) ${url}`);
  else if (desc.length<40) issues.push(`THIN-DESC(${desc.length}) ${url}`);
  // JSON-LD validity
  for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)){
    try { JSON.parse(m[1]); } catch { issues.push(`BADJSONLD ${url}`); break; }
  }
  // img alts
  const imgs = [...html.matchAll(/<img [^>]*>/g)];
  const noAlt = imgs.filter(t=>!/alt="[^"]*"/.test(t[0]) || /alt=""/.test(t[0])).length;
  if (noAlt>0) issues.push(`IMG-NOALT(${noAlt}/${imgs.length}) ${url}`);
  return {html, status};
}

async function checkImg(url){
  const r = await fetchText(url);
  return r.status;
}

// ---- sitemap crawl ----
const urls = new Set();
for (const h of HOSTS){
  const {html} = await fetchText(h+"/sitemap.xml");
  sitemapUrls(html).forEach(u=>urls.add(u));
}
console.log(`crawling ${urls.size} sitemap URLs`);
const pages = new Map();
let n=0;
for (const u of urls){
  const r = await auditPage(u);
  pages.set(u, r.html);
  if(++n%60===0) console.log(`${n}/${urls.size}`);
}

// ---- internal links found in HTML (sample of pages, depth 1) ----
console.log("checking internal links on sampled pages...");
const sampled = [...pages.entries()].filter(([u,h])=>h).slice(0, 40);
const intern = new Set();
for (const [u, html] of sampled){
  const host = new URL(u).host;
  for (const m of html.matchAll(/href="(\/[^"#?]*)/g)){
    if (m[1].startsWith("//")||m[1].startsWith("/_next")||m[1].startsWith("/api")) continue;
    intern.add(`https://${host}${m[1]}`);
  }
}
let bad=0;
for (const l of intern){
  const r = await fetchText(l);
  if (r.status>=400){ issues.push(`INTLINK ${r.status} ${l}`); bad++; }
}
console.log(`internal links checked: ${intern.size}, bad: ${bad}`);

// ---- broken images (all imgs on sampled pages) ----
console.log("checking image URLs...");
const imgUrls = new Set();
for (const [u, html] of sampled){
  for (const m of html.matchAll(/<img [^>]*src="([^"]+)"/g)){
    const s=m[1];
    if (s.startsWith("data:")) continue;
    imgUrls.add(s.startsWith("/") ? new URL(u).origin+s : s);
  }
}
let badImg=0;
for (const i of imgUrls){
  const s = await checkImg(i);
  if (s>=400||s===0){ issues.push(`IMG ${s} ${i}`); badImg++; }
}
console.log(`images checked: ${imgUrls.size}, bad: ${badImg}`);

// ---- DB integrity ----
console.log("DB checks...");
const {data:sp} = await sb.from("store_products").select("id,slug,name,category_slug,status,images").eq("status","active");
const {data:sv} = await sb.from("store_variants").select("product_id,price_cents,image_url");
const {data:offers} = await sb.from("v_product_offers_public").select("product_id,url").limit(500).catch?.(()=>({data:null})) ?? {data:null};
issues.push(`DB store_products active: ${sp?.length}`);
console.log(`store products without images: ${sp?.filter(p=>!Array.isArray(p.images)||p.images.length===0).length??"?"}`);

console.log("\n=== ISSUES ("+issues.length+") ===");
issues.forEach(i=>console.log(" "+i));
