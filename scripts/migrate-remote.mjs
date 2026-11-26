// Applies supabase/migrations/*.sql to the remote Supabase project using
// DATABASE_URL from .env.local.
//   node scripts/migrate-remote.mjs                 apply all pending migrations
//   node scripts/migrate-remote.mjs --only=0017     apply only matching file(s)
//   node scripts/migrate-remote.mjs --baseline      record all files as applied
//                                                   WITHOUT running them (use once
//                                                   on a DB that already has the
//                                                   schema, BEFORE --only for new
//                                                   files — run --only FIRST for
//                                                   pending migrations)
//   node scripts/migrate-remote.mjs --verify-only   skip migrations, verify only
// Never prints secrets — only the project ref and per-file status.
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// --- minimal .env.local parser (keeps '#'/'@' inside values) ---
const env = {};
for (const line of readFileSync(join(root, ".env.local"), "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}

const supaUrl = env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const projectRef = supaUrl.match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1] ?? "unknown";
console.log(`Target project ref: ${projectRef}`);

const dbUrl = env.DATABASE_URL;
if (!dbUrl) {
  console.error("DATABASE_URL missing from .env.local");
  process.exit(1);
}

// Parse postgres:// URL manually — password may contain raw @/#.
const m = dbUrl.match(/^postgres(?:ql)?:\/\/(.*)$/);
if (!m) {
  console.error("DATABASE_URL is not a postgres:// URL");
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
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000,
});

await client.connect();
console.log("Connected.");

const args = process.argv.slice(2);
const verifyOnly = args.includes("--verify-only");
const baseline = args.includes("--baseline");
const onlyArg = args.find((a) => a.startsWith("--only="));
const onlyFilter = onlyArg ? onlyArg.slice(7) : null;

if (!verifyOnly) {
  const dir = join(root, "supabase", "migrations");
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

  // Migration tracking table (created on first managed run).
  await client.query(`
    create table if not exists public._migrations (
      filename text primary key,
      applied_at timestamptz not null default now()
    )`);
  const applied = new Set(
    (await client.query("select filename from public._migrations")).rows.map((r) => r.filename)
  );

  if (baseline) {
    for (const file of files) {
      if (!applied.has(file)) {
        await client.query("insert into public._migrations (filename) values ($1) on conflict do nothing", [file]);
      }
    }
    console.log(`baseline recorded ${files.length} migration file(s)`);
  } else {
    for (const file of files) {
      if (onlyFilter && !file.includes(onlyFilter)) continue;
      if (applied.has(file) && !onlyFilter) {
        console.log(`skip ${file} (already applied)`);
        continue;
      }
      const sql = readFileSync(join(dir, file), "utf8");
      const t0 = Date.now();
      try {
        await client.query(sql);
        await client.query(
          "insert into public._migrations (filename) values ($1) on conflict (filename) do update set applied_at = now()",
          [file]
        );
        console.log(`applied ${file} (${Date.now() - t0}ms)`);
      } catch (err) {
        console.error(`FAILED ${file}: ${err.message}`);
        process.exit(1);
      }
    }
  }
}

// --- verification ---
const q = async (sql) => (await client.query(sql)).rows;
const tables = await q("select count(*)::int c from pg_tables where schemaname='public'");
const views = await q("select count(*)::int c from pg_views where schemaname='public'");
const policies = await q("select count(*)::int c from pg_policies where schemaname='public'");
const funcs = await q(`select count(*)::int c from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'`);
const cats = await q("select count(*)::int c from public.categories where is_active");
const needs = await q("select count(*)::int c from public.customer_needs where is_active");
const markets = await q("select count(*)::int c from public.markets");
const flags = await q("select count(*)::int c from public.feature_flags where enabled");
const buckets = await q("select count(*)::int c from storage.buckets");
console.log("\n=== verification ===");
console.log({ tables: tables[0].c, views: views[0].c, policies: policies[0].c, functions: funcs[0].c });
console.log({ categories: cats[0].c, needs: needs[0].c, markets: markets[0].c, enabledFlags: flags[0].c, buckets: buckets[0].c });

await client.end();
