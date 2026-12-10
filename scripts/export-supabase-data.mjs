// Exports every BASE TABLE from the OLD Supabase project (public schema)
// via PostgREST into .tmp-export/<table>.jsonl — one JSON object per line.
// Views (public_*) are skipped; they regenerate on the new project.
//
// Usage: node scripts/export-supabase-data.mjs
// Env: reads .env.prod (NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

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
for (const [k, v] of Object.entries(process.env)) if (v) env[k] = v;

const OLD_URL = env.OLD_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
const OLD_KEY = env.OLD_SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
const NEW_DB = process.env.NEW_DATABASE_URL;
if (!OLD_URL || !OLD_KEY) {
  console.error("Missing old Supabase credentials in .env.prod");
  process.exit(1);
}

const PAGE = 1000;
const outDir = join(root, ".tmp-export");
mkdirSync(outDir, { recursive: true });

// Base tables = the ones that exist in the NEW project's schema.
const pg = new Client({ connectionString: NEW_DB });
await pg.connect();
const { rows } = await pg.query(
  "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by table_name",
);
await pg.end();
const tables = rows.map((r) => r.table_name).filter((t) => !t.startsWith("store_"));
console.log(`${tables.length} base tables to export`);

const sb = createClient(OLD_URL, OLD_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

let grand = 0;
for (const t of tables) {
  const file = join(outDir, `${t}.jsonl`);
  if (existsSync(file)) {
    console.log(`skip ${t} (exists)`);
    continue;
  }
  let offset = 0;
  let count = 0;
  const chunks = [];
  for (;;) {
    const { data, error } = await sb
      .from(t)
      .select("*")
      .range(offset, offset + PAGE - 1);
    if (error) {
      console.log(`  ! ${t}: ${error.message}`);
      break;
    }
    if (!data || data.length === 0) break;
    chunks.push(data.map((r) => JSON.stringify(r)).join("\n"));
    count += data.length;
    offset += PAGE;
    if (data.length < PAGE) break;
  }
  writeFileSync(file, chunks.join("\n") + (count ? "\n" : ""));
  grand += count;
  console.log(`  ${t}: ${count}`);
}
console.log(`Total rows exported: ${grand}`);
