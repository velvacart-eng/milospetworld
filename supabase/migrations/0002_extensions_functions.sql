-- 0002: extensions and shared database functions (SPEC-03 §4, §21, §24)
-- Supabase-provided auth/storage schemas are never created here — they
-- exist on the platform; local test harnesses provide stubs.

create extension if not exists "pgcrypto";
create extension if not exists "citext";
create extension if not exists "pg_trgm";

-- ============ Generic triggers ============
-- set_updated_at() already exists from 0001_init.sql and is reused by all
-- tables below via `create trigger ... execute function set_updated_at()`.

-- Prevent circular category hierarchies (SPEC-03 §6).
-- Raises on any update/insert that would make a category its own ancestor.
create or replace function public.categories_no_cycle()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  ancestor uuid;
  depth int := 0;
begin
  ancestor := new.parent_id;
  while ancestor is not null loop
    if ancestor = new.id then
      raise exception 'category hierarchy cannot contain cycles (category %)', new.id;
    end if;
    select parent_id into ancestor from public.categories where id = ancestor;
    depth := depth + 1;
    if depth > 100 then
      raise exception 'category hierarchy too deep or cyclic near %', new.id;
    end if;
  end loop;
  return new;
end;
$$;

revoke all on function public.categories_no_cycle() from public, anon, authenticated;
