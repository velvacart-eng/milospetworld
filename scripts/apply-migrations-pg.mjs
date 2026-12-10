// Applies supabase/migrations/*.sql to a Postgres database via pg.
// Used when the Supabase dashboard/CLI account isn't accessible but the
// database password is known.
//
// Usage:
//   DATABASE_URL="postgres://postgres:<pw>@db.<ref>.supabase.co:5432/postgres" \
//     node scripts/apply-migrations-pg.mjs [--from 0032]
import { Client } from "pg";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL required");
  process.exit(1);
}
const fromIdx = process.argv.indexOf("--from");
const from = fromIdx >= 0 ? process.argv[fromIdx + 1] : null;

const dir = join(root, "supabase", "migrations");
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const selected = from ? files.filter((f) => f >= from) : files;

const client = new Client({ connectionString: url });
await client.connect();
console.log(`Connected. Applying ${selected.length} migrations`);

for (const f of selected) {
  const sql = readFileSync(join(dir, f), "utf8");
  try {
    await client.query("begin");
    await client.query(sql);
    await client.query("commit");
    console.log(`  ok ${f}`);
  } catch (e) {
    await client.query("rollback").catch(() => {});
    console.error(`  FAIL ${f}: ${e.message}`);
    process.exitCode = 1;
    break;
  }
}
await client.end();
console.log(process.exitCode ? "Stopped on first failure" : "All migrations applied");
