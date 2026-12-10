// FINAL comprehensive audit: crawl + APIs + security + boundaries + DB.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";

const env = Object.fromEntries(readFileSync(".env.prod","utf8").split(/\r?\n/)
  .filter(l=>l.includes("=")&&!l.trim().startsWith("#"))
  .map(l=>{const i=l.indexOf("=");return[l.slice(0,i).trim(),l.slice(i+1).trim().replace(/^"|"$/g,"")];}));
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const MAIN = "https://milospetworld.com";
const SHOP = "https://shop.milospetworld.com";
const issues = [];
const decode = s => s.replace(/&#x27;|&#39;|&apos;/g,"'").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&lt;/g,"<").replace(/&gt;/g,">");

async function fetchT(url, opts={}){
  try{
    const r = await fetch(url,{redirect:"manual",signal:AbortSignal.timeout(20000),...opts});
    const html = r.status===200?await r.text():"";
    return {status:r.status,html,headers:r.headers,loc:r.headers.get("location")};
  }catch(e){return{status:0,html:"",err:String(e).slice(0,100),headers:new Headers()};}
}

// ============ 1. SITEMAP CRAWL ============
console.log("== 1. sitemap crawl ==");
const urls = new Set();
for (const h of [MAIN,SHOP]){
  const {html} = await fetchT(h+"/sitemap.xml");
  [...html.matchAll(/<loc>([^<]+)<\/loc>/g)].forEach(m=>urls.add(m[1]));
}
console.log(`${urls.size} urls`);
let n=0; const pages=new Map();
for (const u of urls){
  const r = await fetchT(u);
  if (r.status!==200){ issues.push(`[${r.status}] ${u}`); pages.set(u,""); continue; }
  const html=r.html; pages.set(u,html);
  const h1=[...html.matchAll(/<h1[\s>]/g)].length;
  if(!h1)issues.push(`NOH1 ${u}`); if(h1>1)issues.push(`MULTIH1(${h1}) ${u}`);
  const t=decode((html.match(/<title>([^<]*)<\/title>/)||[])[1]??"");
  if(!t)issues.push(`NOTITLE ${u}`);else if(t.length>65)issues.push(`LONGTITLE(${t.length}) ${u}`);else if(t.length<15)issues.push(`SHORTTITLE(${t.length}) ${u}`);
  const d=decode((html.match(/name="description" content="([^"]*)"/)||[])[1]??"");
  if(!d)issues.push(`NODESC ${u}`);else if(d.length>175)issues.push(`LONGDESC(${d.length}) ${u}`);else if(d.length<40)issues.push(`THINDESC(${d.length}) ${u}`);
  for(const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)){
    try{JSON.parse(m[1]);}catch{issues.push(`BADJSONLD ${u}`);break;}
  }
  // canonical: must point at same host
  const can=(html.match(/rel="canonical" href="([^"]+)"/)||[])[1];
  if(can && new URL(can).host!==new URL(u).host) issues.push(`XHOST-CANON ${u} -> ${can}`);
  if(!can) issues.push(`NOCANON ${u}`);
  // viewport + charset
  if(!/name="viewport"/.test(html)) issues.push(`NOVIEWPORT ${u}`);
  if(++n%100===0)console.log(`${n}/${urls.size}`);
}
// every page should reference only its own host's assets in canonicals handled above

// ============ 2. INTERNAL LINKS ============
console.log("== 2. internal links ==");
const intern=new Set();
for(const[u,html]of [...pages.entries()].filter(([u,h])=>h).slice(0,50)){
  const host=new URL(u).host;
  for(const m of html.matchAll(/href="(\/[^"#?]*)/g)){
    if(m[1].startsWith("//")||m[1].startsWith("/_next")||m[1].startsWith("/api"))continue;
    intern.add(`https://${host}${m[1]}`);
  }
}
let badL=0;
for(const l of intern){
  const r=await fetchT(l);
  if(r.status>=400){issues.push(`INTLINK ${r.status} ${l}`);badL++;}
  if(r.status===308&&!(l.includes("shop.")||l.includes("/store"))) issues.push(`308-NONBOUNDARY ${l}`);
}
console.log(`${intern.size} links, ${badL} bad`);

// ============ 3. BOUNDARIES ============
console.log("== 3. domain boundaries ==");
const boundary=[
  [`${SHOP}/dogs`,"->apex (main path on shop must bounce)"],
  [`${SHOP}/admin`,"->apex admin"],
  [`${MAIN}/store`,"->shop"],
  [`${MAIN}/store/cart`,"->shop"],
  [`${SHOP}/sitemap.xml`,"shop sitemap"],
  [`${MAIN}/sitemap.xml`,"apex sitemap"],
];
for(const[u,note]of boundary){
  const r=await fetchT(u);
  if(u.includes("/dogs")&&r.status!==308&&r.status!==200)issues.push(`BOUNDARY ${r.status} ${u} (${note})`);
}
// robots per host
for(const h of [MAIN,SHOP]){
  const {html}=await fetchT(h+"/robots.txt");
  const sitemapHost=(html.match(/Sitemap:\s*(https?:\/\/[^\s]+)/i)||[])[1];
  if(sitemapHost&&new URL(sitemapHost).host!==new URL(h).host)issues.push(`ROBOTS-XHOST ${h} -> ${sitemapHost}`);
}

// ============ 4. SECURITY HEADERS ============
console.log("== 4. security headers ==");
for(const h of [MAIN,SHOP]){
  const r=await fetchT(h);
  const need=["strict-transport-security","x-frame-options","x-content-type-options","content-security-policy"];
  for(const hdr of need){
    if(!r.headers.get(hdr))issues.push(`HDR-MISSING ${hdr} on ${h}`);
  }
  if(r.headers.get("server")==="cloudflare"||r.headers.get("x-powered-by"))issues.push(`HDR-LEAK ${h}`);
}

// ============ 5. API SURFACE ============
console.log("== 5. api probes ==");
const api=[
  // [url, method, body, expectStatus(ish)]
  [`${SHOP}/api/store/bump`,"GET",null,j=>j===null||j.priceCents>0],
  [`${SHOP}/api/store/bundles`,"GET",null,j=>Array.isArray(j)],
  [`${SHOP}/api/store/recommend?exclude=`,"GET",null,j=>Array.isArray(j)],
  [`${SHOP}/api/store/sweep`,"GET",null,j=>j&&(j.ok||j.skipped)],
  [`${SHOP}/api/store/carts`,"GET",null,j=>j&&j.error],
  [`${SHOP}/api/store/newsletter`,"POST",{email:""}, j=>j&&j.error],
  [`${SHOP}/api/store/newsletter`,"POST",{bad:1}, j=>j&&j.error],
  [`${SHOP}/api/store/orders`,"POST",{}, j=>j&&j.error],
  [`${SHOP}/api/store/orders/track`,"POST",{orderNumber:"X",email:"x@x.com"}, j=>j&&j.error],
  [`${SHOP}/api/store/paypal/create-order`,"POST",{}, j=>j&&j.error],
  [`${SHOP}/api/store/paypal/capture-order`,"POST",{}, j=>j&&j.error],
  [`${MAIN}/api/leads`,"POST",{}, j=>j&&j.error],
];
for(const[url,method,body,check]of api){
  const r=await fetch(url,{method,headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)}).catch(()=>null);
  if(!r){issues.push(`API-DOWN ${url}`);continue;}
  let j;try{j=await r.json();}catch{issues.push(`API-NOTJSON ${r.status} ${url}`);continue;}
  if(!check(j))issues.push(`API-BADSHAPE ${r.status} ${url}: ${JSON.stringify(j).slice(0,80)}`);
}
// cron auth
for(const p of ["/api/cron/cart-recovery","/api/cron/lead-followup"]){
  const r=await fetch(MAIN+p,{signal:AbortSignal.timeout(10000)});
  if(r.status!==401)issues.push(`CRON-UNAUTH ${r.status} ${p}`);
}
// carts POST shape validation
{
  const r=await fetch(`${SHOP}/api/store/carts`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:"notanemail",items:[]}),signal:AbortSignal.timeout(10000)});
  if(r.status!==400)issues.push(`CARTS-VALIDATE ${r.status}`);
}
// carts token abuse
{
  const r=await fetch(`${SHOP}/api/store/carts?token=../../etc`,{signal:AbortSignal.timeout(10000)});
  if(r.status!==400&&r.status!==404)issues.push(`CARTS-TOKEN ${r.status}`);
}
// open redirect check
{
  const r=await fetchT(`${MAIN}/go/nonexistent`);
  if(r.status===302&&r.loc&&!r.loc.includes("milospetworld.com")&&!r.loc.startsWith("/"))issues.push(`GO-OPENREDIRECT ${r.loc}`);
}

// ============ 6. STORE FEATURE DATA ============
console.log("== 6. store feature data ==");
{
  const r=await fetch(`${SHOP}/api/store/bump`);
  const j=await r.json().catch(()=>null);
  if(!j)issues.push("BUMP-MISSING: no order bump configured");
  else{
    if(j.priceCents>=j.originalPriceCents)issues.push(`BUMP-PRICE ${j.priceCents}>=${j.originalPriceCents}`);
    const {data:v}=await sb.from("store_variants").select("id").eq("id",j.variantId).single();
    if(!v)issues.push("BUMP-VARIANT-GONE");
  }
  const {data:bund}=await sb.from("store_bundles").select("product_a_id,product_b_id").eq("active",true);
  const ids=new Set((bund??[]).flatMap(b=>[b.product_a_id,b.product_b_id]));
  const {data:alive}=await sb.from("store_products").select("id").in("id",[...ids]).eq("status","active");
  if((alive??[]).length!==ids.size)issues.push(`BUNDLE-DEAD-PRODUCT ${ids.size-(alive??[]).length} bundle refs point at inactive/missing products`);
  // duplicate slugs in any slug-bearing table
  for(const[t,col]of[["store_products","slug"],["categories","slug"],["customer_needs","slug"]]){
    const{data:rows}=await sb.from(t).select(col);
    const seen={};for(const r of rows??[])seen[r[col]]=(seen[r[col]]??0)+1;
    const dup=Object.entries(seen).filter(([,c])=>c>1);
    if(dup.length)issues.push(`DUP-SLUG ${t}: ${dup.map(([s,c])=>`${s}x${c}`).join(",")}`);
  }
  // variants sanity
  const {data:sv}=await sb.from("store_variants").select("id,price_cents,cj_vid,product_id");
  if((sv??[]).some(v=>!v.cj_vid))issues.push(`VARIANT-NOCJ ${sv.filter(v=>!v.cj_vid).length}`);
  if((sv??[]).some(v=>!v.price_cents||v.price_cents<=0))issues.push(`VARIANT-NOPRICE`);
  // reviews orphan check
  const{data:rv}=await sb.from("store_reviews").select("product_id");
  const prodIds=new Set((await sb.from("store_products").select("id")).data?.map(p=>p.id)??[]);
  const orphans=(rv??[]).filter(r=>!prodIds.has(r.product_id)).length;
  if(orphans)issues.push(`REVIEW-ORPHANS ${orphans}`);
  // abandoned carts sane state
  const{data:ac}=await sb.from("store_abandoned_carts").select("id,email,email1_sent_at,email2_sent_at,recovered_at");
  const weird=(ac??[]).filter(r=>r.email2_sent_at&&!r.email1_sent_at).length;
  if(weird)issues.push(`AC-EMAIL2-NO-EMAIL1 ${weird}`);
}

// ============ 7. PAGE WEIGHT / PERF ============
console.log("== 7. perf sample ==");
for(const u of [`${MAIN}`,`${MAIN}/products`,`${SHOP}`,`${SHOP}/product/remote-control-interactive-cat-car-toy-usb-charging-chasing--503744`]){
  const r=await fetchT(u);
  const kb=Math.round(r.html.length/1024);
  if(r.status===200)console.log(`  ${u} -> ${kb}KB html`);
  if(r.status===200&&r.html.length>500000)issues.push(`HEAVYHTML(${kb}KB) ${u}`);
}

// ============ 8. STORE-SPECIFIC PAGES ============
console.log("== 8. store pages ==");
for(const p of ["/store","/store/cart","/store/checkout","/store/track","/store/contact","/store/shipping-returns","/store/category/toys","/store/category/feeding","/store/product/remote-control-interactive-cat-car-toy-usb-charging-chasing--503744","/store/recover"]){
  const r=await fetchT(SHOP+p);
  if(r.status!==200)issues.push(`STORE ${r.status} ${p}`);
}
// recover noindex
{
  const r=await fetchT(`${SHOP}/store/recover?t=x`);
  if(r.status===200&&!/noindex/i.test(r.html))issues.push("RECOVER-INDEXABLE");
}
// cart/checkout noindex
for(const p of ["/store/cart","/store/checkout"]){
  const r=await fetchT(SHOP+p);
  if(r.status===200&&!/noindex/i.test(r.html))issues.push(`CARTPAGE-INDEXABLE ${p}`);
}

// ============ 9. AFFILIATE ============
console.log("== 9. affiliate ==");
{
  const{data:offers}=await sb.from("v_product_offers_public").select("id,url").limit(500);
  if(!offers?.length)issues.push("OFFERS-EMPTY public offers view returned 0");
  else console.log(`  ${offers.length} live offers`);
  // spot check 5 go-redirects resolve
  const{data:sample}=await sb.from("v_product_offers_public").select("id").limit(5);
  for(const o of sample??[]){
    const r=await fetchT(`${MAIN}/go/${o.id}`);
    if(r.status!==302)issues.push(`GO-BAD ${r.status} offer ${o.id}`);
  }
}

console.log("\n=== ISSUES ("+issues.length+") ===");
issues.forEach(i=>console.log(" "+i));
if(!issues.length)console.log("  all clean");
