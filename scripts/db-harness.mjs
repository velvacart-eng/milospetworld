// Applies all supabase/migrations/*.sql to an in-memory PGlite database
// with Supabase-compatible stubs (auth schema, API roles). Used by
// `npm run test:db` to validate migrations on real PostgreSQL semantics.
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const migDir = join(root, "supabase", "migrations");

export async function createTestDb() {
  const db = new PGlite();

  // --- Supabase platform stubs -------------------------------------
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;

    create schema auth;
    create table auth.users (
      id uuid primary key default gen_random_uuid(),
      email text,
      raw_user_meta_data jsonb default '{}'::jsonb,
      created_at timestamptz default now()
    );
    create table auth.refresh_tokens (id uuid primary key default gen_random_uuid());

    -- Test hook: tests set request.jwt.claims / request.jwt.claim.sub GUCs.
    create or replace function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    create or replace function auth.role() returns text language sql stable as $$
      select nullif(current_setting('request.jwt.claim.role', true), '')
    $$;
    create or replace function auth.jwt() returns jsonb language sql stable as $$
      select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb)
    $$;

    create schema storage;
    create table storage.buckets (
      id text primary key, name text not null, public boolean default false,
      file_size_limit bigint, allowed_mime_types text[]
    );
    create table storage.objects (
      id uuid primary key default gen_random_uuid(),
      bucket_id text references storage.buckets(id),
      name text, owner uuid, created_at timestamptz default now()
    );
    alter table storage.objects enable row level security;

    -- PGlite lacks contrib extensions; provide minimal stand-ins.
    -- gen_random_uuid() is built into PG13+ so pgcrypto is unneeded.
    create domain citext as text;

    -- pg_trgm stand-in: similarity() always returns 0 so trigram
    -- match/rank paths are deterministic no-ops under test. FTS and
    -- ILIKE paths remain fully exercised.
    create or replace function public.similarity(text, text)
      returns real language sql immutable as $$ select 0::real $$;
  `);

  const files = readdirSync(migDir).filter((f) => f.endsWith(".sql")).sort();
  const applied = [];
  for (const file of files) {
    const sql = readFileSync(join(migDir, file), "utf8")
      // Contrib extensions aren't available in PGlite; stubs above cover them.
      .replace(/^create extension[^;]*;/gim, "")
      // pg_trgm GIN opclass indexes can't build without the extension.
      .replace(/^create index[^;]*gin_trgm_ops[^;]*;/gim, "");
    try {
      await db.exec(sql);
      applied.push(file);
    } catch (err) {
      throw new Error(`Migration ${file} failed: ${err.message}`);
    }
  }
  return { db, applied };
}

// Helpers for tests ------------------------------------------------
export async function asUser(db, userId, role = "authenticated") {
  await db.exec(`reset role; set role ${role}`);
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [userId ?? ""]);
  await db.query("select set_config('request.jwt.claim.role', $1, false)", [role]);
}
export async function asAnon(db) {
  await db.exec("reset role; set role anon");
  await db.query("select set_config('request.jwt.claim.sub', '', false)");
  await db.query("select set_config('request.jwt.claim.role', 'anon', false)");
}
export async function asService(db) {
  await db.exec("reset role; set role service_role");
  await db.query("select set_config('request.jwt.claim.sub', '', false)");
  await db.query("select set_config('request.jwt.claim.role', 'service_role', false)");
}
