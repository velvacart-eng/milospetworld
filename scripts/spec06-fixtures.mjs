// SPEC-06 §30 fixtures: temporary admin user + tagged shot06-* products
// for admin screenshots. MUST be removed afterwards — zero residue.
//   node scripts/spec06-fixtures.mjs insert
//   node scripts/spec06-fixtures.mjs cleanup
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

const SUPA = env.NEXT_PUBLIC_SUPABASE_URL;
const SVC = env.SUPABASE_SERVICE_ROLE_KEY;
const ADMIN_EMAIL = "shot06-admin@fixtures.milospetworld.dev";
const ADMIN_PASSWORD = "Shot06!fixture-pass";

async function findAuthUser() {
  const res = await fetch(`${SUPA}/auth/v1/admin/users?per_page=200`, {
    headers: { apikey: SVC, Authorization: `Bearer ${SVC}` },
  });
  const body = await res.json();
  const users = body.users ?? body ?? [];
  return users.find((u) => u.email === ADMIN_EMAIL) ?? null;
}

async function deleteAuthUser(id) {
  await fetch(`${SUPA}/auth/v1/admin/users/${id}`, {
    method: "DELETE",
    headers: { apikey: SVC, Authorization: `Bearer ${SVC}` },
  });
}

if (mode === "cleanup") {
  // products + dependents
  const steps = [
    `delete from public.product_internal_notes where product_id in (select id from public.products where slug like 'shot06-%')`,
    `delete from public.product_identifiers where product_id in (select id from public.products where slug like 'shot06-%')`,
    `delete from public.product_variants where product_id in (select id from public.products where slug like 'shot06-%')`,
    `delete from public.product_features where product_id in (select id from public.products where slug like 'shot06-%')`,
    `delete from public.product_specifications where product_id in (select id from public.products where slug like 'shot06-%')`,
    `delete from public.product_attribute_values where product_id in (select id from public.products where slug like 'shot06-%')`,
    `delete from public.product_offers where product_id in (select id from public.products where slug like 'shot06-%')`,
    `delete from public.product_media where product_id in (select id from public.products where slug like 'shot06-%')`,
    `delete from public.product_categories where product_id in (select id from public.products where slug like 'shot06-%')`,
    `delete from public.product_customer_needs where product_id in (select id from public.products where slug like 'shot06-%')`,
    `delete from public.products where slug like 'shot06-%'`,
    `delete from public.brands where slug like 'shot06-%'`,
  ];
  for (const s of steps) {
    const r = await client.query(s);
    console.log(`${r.rowCount ?? 0}  ${s.slice(0, 80)}`);
  }
  // temp admin user + role
  const u = await findAuthUser();
  if (u) {
    await client.query(`delete from public.user_roles where user_id = $1`, [u.id]);
    await deleteAuthUser(u.id);
    console.log(`deleted auth user ${u.id}`);
  } else {
    console.log("no fixture auth user found");
  }
  await client.end();
  process.exit(0);
}

// ---------- insert ----------
await client.query("begin");
try {
  const pet = (await client.query("select id from public.pet_types where key='dog'")).rows[0].id;
  const cat = async (slug) =>
    (await client.query("select id from public.categories where slug=$1", [slug])).rows[0].id;
  const need = async (slug) =>
    (await client.query("select id from public.customer_needs where slug=$1", [slug])).rows[0].id;

  const brand = (
    await client.query(
      `insert into public.brands (slug,name,description) values ('shot06-brand','Shot06 Outfitters','Screenshot fixture brand') returning id`
    )
  ).rows[0].id;

  const mk = async (slug, name, desc, cats, needs) => {
    const [p] = (
      await client.query(
        `insert into public.products (slug,name,short_description,product_type,pet_type_id,brand_id,
           lifecycle_status,editorial_status,safety_review_status,research_status)
         values ($1,$2,$3,'physical',$4,$5,'draft','draft','not_started','not_started') returning id`,
        [slug, name, desc, pet, brand]
      )
    ).rows;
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

  const p1 = await mk(
    "shot06-trail-pack",
    "Shot06 Alpine Pack",
    "Fixture draft product for admin screenshots.",
    ["walking-travel", "beds-comfort"],
    ["travel-with-my-dog"]
  );
  const p2 = await mk(
    "shot06-city-harness",
    "Shot06 City Harness",
    "Fixture draft product for admin screenshots.",
    ["walking-travel", "training"],
    ["improve-leash-manners"]
  );
  const p3 = await mk(
    "shot06-cooling-vest",
    "Shot06 Cooling Vest",
    "Fixture draft product for admin screenshots.",
    ["grooming", "toys-enrichment"],
    ["keep-my-dog-entertained"]
  );
  console.log("products:", p1, p2, p3);

  // temp super_admin auth user
  let authUser = await findAuthUser();
  if (!authUser) {
    const res = await fetch(`${SUPA}/auth/v1/admin/users`, {
      method: "POST",
      headers: {
        apikey: SVC,
        Authorization: `Bearer ${SVC}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        email_confirm: true,
      }),
    });
    if (!res.ok) throw new Error(`auth user create failed: ${res.status} ${await res.text()}`);
    authUser = await res.json();
  }
  await client.query(
    `insert into public.user_roles (user_id, role_id)
     select $1, id from public.roles where key = 'super_admin'
     on conflict do nothing`,
    [authUser.id]
  );
  console.log("admin user:", authUser.id, ADMIN_EMAIL);

  await client.query("commit");
  console.log("inserted shot06 fixtures");
} catch (e) {
  await client.query("rollback");
  throw e;
} finally {
  await client.end();
}
