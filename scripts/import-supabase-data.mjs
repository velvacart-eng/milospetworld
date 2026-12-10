// Imports .tmp-export/*.jsonl into the NEW Supabase Postgres via pg.
// Uses session_replication_role=replica so FK/trigger order doesn't matter.
// Afterwards resets all owned sequences to max(id).
//
// Usage: NEW_DATABASE_URL="postgres://..." node scripts/import-supabase-data.mjs [--only table1,table2]
import { Client } from "pg";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const url = process.env.NEW_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) {
  console.error("NEW_DATABASE_URL required");
  process.exit(1);
}
const onlyIdx = process.argv.indexOf("--only");
const only = onlyIdx >= 0 ? process.argv[onlyIdx + 1].split(",") : null;

const dir = join(root, ".tmp-export");
const files = readdirSync(dir).filter((f) => f.endsWith(".jsonl"));
const client = new Client({ connectionString: url });
await client.connect();
await client.query("set session_replication_role = replica");

// Generated columns can't be inserted — strip them from payloads.
const genRes = await client.query(`
  select c.table_name, c.column_name, c.is_generated
  from information_schema.columns c
  join information_schema.tables t
    on t.table_schema=c.table_schema and t.table_name=c.table_name
  where c.table_schema='public' and t.table_type='BASE TABLE'
`);
const allCols = new Map();
for (const r of genRes.rows) {
  if (!allCols.has(r.table_name)) allCols.set(r.table_name, []);
  allCols.get(r.table_name).push(r.column_name);
}
const genOnly = new Set(
  genRes.rows.filter((r) => r.is_generated === "ALWAYS").map((r) => `${r.table_name}.${r.column_name}`),
);
// explicit insertable column lists (generated columns excluded)
const insertCols = new Map();
for (const [t, cols] of allCols) {
  insertCols.set(t, cols.filter((c) => !genOnly.has(`${t}.${c}`)));
}

let total = 0;
for (const f of files) {
  const table = f.replace(/\.jsonl$/, "");
  if (only && !only.includes(table)) continue;
  const path = join(dir, f);
  const rows = readFileSync(path, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
  if (rows.length === 0) continue;

  const cols = insertCols.get(table) ?? Object.keys(rows[0]);
  const colList = cols.map((c) => `"${c}"`).join(", ");
  const { rowCount } = await client.query(
    `insert into public."${table}" (${colList}) select ${colList} from jsonb_populate_recordset(null::public."${table}", $1::jsonb) on conflict do nothing`,
    [JSON.stringify(rows)],
  );
  total += rowCount ?? rows.length;
  console.log(`${table}: ${rowCount ?? rows.length}`);
}

// Reset sequences owned by table columns.
const seqs = await client.query(`
  select pg_get_serial_sequence('public.'||table_name, column_name) as seq,
         table_name, column_name
  from information_schema.columns c
  join information_schema.tables t using (table_schema, table_name)
  where c.table_schema='public' and t.table_type='BASE TABLE'
    and pg_get_serial_sequence('public.'||c.table_name, c.column_name) is not null
`);
for (const s of seqs.rows) {
  await client.query(
    `select setval('${s.seq}', coalesce((select max("${s.column_name}") from public."${s.table_name}"),1))`,
  );
}
console.log(`sequences reset: ${seqs.rows.length}`);
await client.query("set session_replication_role = origin");
await client.end();
console.log(`Imported ${total} rows total`);
