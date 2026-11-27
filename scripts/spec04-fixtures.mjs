// SPEC-04 §24/§28: isolated screenshot fixtures.
//   node scripts/spec04-fixtures.mjs insert     seed tagged fixtures (slug prefix shot-)
//   node scripts/spec04-fixtures.mjs cleanup    remove every shot-* record
// Fixtures live only in the remote DB long enough to capture screenshots and
// MUST be removed afterwards. They are clearly tagged and never import real
// catalogue data.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = {};
for (const line of readFileSync(join(root, ".env.local"), "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const mode = process.argv[2] ?? "insert";

// Same manual URL parse as migrate-remote.mjs (password may contain @/#).
const m = (env.DATABASE_URL ?? "").match(/^postgres(?:ql)?:\/\/(.*)$/);
if (!m) {
  console.error("DATABASE_URL missing/invalid in .env.local");
  process.exit(1);
}
const rest = m[1];
const atIdx = rest.lastIndexOf("@");
const credentials = rest.slice(0, atIdx);
const hostPart = rest.slice(atIdx + 1);
const colonIdx = credentials.indexOf(":");
const user = decodeURIComponent(credentials.slice(0, colonIdx));
const password = decodeURIComponent(credentials.slice(colonIdx + 1));
const [hostPort, ...dbParts] = hostPart.split("/");
const [host, port] = hostPort.split(":");
const database = dbParts.join("/").split("?")[0] || "postgres";

const client = new pg.Client({
  host, port: Number(port) || 5432, user, password, database,
  ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000,
});
await client.connect();

if (mode === "cleanup") {
  // Delete in dependency order; everything is tagged shot-*.
  const steps = [
    `delete from public.product_offers where product_id in (select id from public.products where slug like 'shot-%')`,
    `delete from public.product_customer_needs where product_id in (select id from public.products where slug like 'shot-%')`,
    `delete from public.product_categories where product_id in (select id from public.products where slug like 'shot-%')`,
    `delete from public.product_variants where product_id in (select id from public.products where slug like 'shot-%')`,
    `delete from public.product_media where product_id in (select id from public.products where slug like 'shot-%')`,
    `delete from public.editorial_assessments where product_id in (select id from public.products where slug like 'shot-%')`,
    `delete from public.products where slug like 'shot-%'`,
    `delete from public.brands where slug like 'shot-%'`,
    `delete from public.merchants where slug like 'shot-%'`,
    `delete from public.affiliate_networks where key like 'shot-%'`,
    `delete from public.affiliate_programs where key like 'shot-%'`,
  ];
  for (const s of steps) {
    const r = await client.query(s);
    console.log(`${r.rowCount ?? 0}  ${s.slice(0, 80)}`);
  }
  await client.end();
  process.exit(0);
}

// ---------- insert ----------
await client.query("begin");
try {
  const pet = (await client.query("select id from public.pet_types where key='dog'")).rows[0].id;
  const cat = async (slug) => (await client.query("select id from public.categories where slug=$1", [slug])).rows[0].id;
  const need = async (slug) => (await client.query("select id from public.customer_needs where slug=$1", [slug])).rows[0].id;
  const market = (await client.query("select id from public.markets where code='US'")).rows[0].id;
  const rubric = (await client.query("select id from public.scoring_rubrics where key='physical-product-editorial' and status='active'")).rows[0].id;

  const brand = (await client.query(
    `insert into public.brands (slug,name,description) values ('shot-brand','Trailmark','Screenshot fixture brand') returning id`
  )).rows[0].id;

  const [m] = (await client.query(
    `insert into public.merchants (slug,name,status) values ('shot-merchant','ShotMerchant','approved') returning id`
  )).rows;
  const [net] = (await client.query(
    `insert into public.affiliate_networks (key,name,network_type,status) values ('shot-net','ShotNet','direct','approved') returning id`
  )).rows;
  const [prog] = (await client.query(
    `insert into public.affiliate_programs (merchant_id,network_id,key,name,status,partner_status)
     values ($1,$2,'shot-prog','Shot Program','active','approved') returning id`, [m.id, net.id]
  )).rows;

  const mk = async (slug, name, desc, type, cats, needs) => {
    const [p] = (await client.query(
      `insert into public.products (slug,name,short_description,product_type,pet_type_id,brand_id,
         lifecycle_status,editorial_status,safety_review_status,last_reviewed_at)
       values ($1,$2,$3,$4,$5,$6,'active','published','cleared', now() - interval '3 days') returning id`,
      [slug, name, desc, type, pet, brand]
    )).rows;
    for (const [i, c] of cats.entries()) {
      await client.query(
        `insert into public.product_categories (product_id,category_id,is_primary) values ($1,$2,$3)`,
        [p.id, await cat(c), i === 0]
      );
    }
    for (const n of needs) {
      await client.query(
        `insert into public.product_customer_needs (product_id,customer_need_id) values ($1,$2)`,
        [p.id, await need(n)]
      );
    }
    return p.id;
  };

  const offer = async (pid, minor) => client.query(
    `insert into public.product_offers (product_id,merchant_id,program_id,market_id,offer_status,
       price_amount_minor,price_currency,price_display_eligibility,availability,
       is_affiliate_eligible,last_verified_at)
     values ($1,$2,$3,$4,'active',$5,'USD','allowed','in_stock',false,now())`,
    [pid, m.id, prog.id, market, minor]
  );

  const p1 = await mk("shot-trail-harness", "Trailmark Alpine Harness", "Padded trail harness with reflective stitching for everyday hikes.", "physical",
    ["walking-travel", "training"], ["improve-leash-manners", "travel-with-my-dog"]);
  const p2 = await mk("shot-puzzle-feeder", "Trailmark Slow Feast Puzzle", "Interactive slow feeder that turns mealtime into enrichment.", "physical",
    ["feeding", "toys-enrichment"], ["improve-feeding-routines", "keep-my-dog-entertained"]);
  const p3 = await mk("shot-precision-course", "Trailmark Loose-Leash Mastery", "Self-paced video course covering loose-leash foundations.", "digital",
    ["training"], ["improve-leash-manners", "train-my-new-puppy"]);
  const p4 = await mk("shot-cooling-mat", "Trailmark CoolRest Mat", "Pressure-activated cooling mat for warm-weather rest.", "physical",
    ["beds-comfort"], ["comfortable-space"]);

  await client.query(
    `insert into public.product_variants (product_id,name,size_label,sku) values
     ($1,'Small','XS–S','SHOT-H-S'),($1,'Large','M–L','SHOT-H-L')`, [p1]);
  await client.query(
    `insert into public.product_variants (product_id,name,size_label) values ($1,'Standard','one size')`, [p2]);

  // editorial score on one product (evidence sufficient)
  await client.query(
    `insert into public.editorial_assessments (product_id,rubric_id,rubric_version,status,overall_score,evidence_sufficient,assessed_at)
     values ($1,$2,1,'complete',8.4,true,now())`, [p1, rubric]);

  await offer(p1, 4599);
  await offer(p2, 3299);
  await offer(p3, 4900);
  await offer(p4, 5999);

  await client.query("commit");
  console.log("fixtures inserted: shot-trail-harness, shot-puzzle-feeder, shot-precision-course, shot-cooling-mat");
} catch (e) {
  await client.query("rollback");
  console.error("insert failed:", e.message);
  process.exit(1);
}
await client.end();
