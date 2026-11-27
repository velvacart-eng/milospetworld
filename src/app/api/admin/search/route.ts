import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getPermissions } from "@/lib/admin/permissions";
import type { DbClient } from "@/lib/db/client";

export const dynamic = "force-dynamic";

interface SearchResults {
  products: { id: string; name: string; slug: string; href: string }[];
  brands: { id: string; name: string; slug: string; href: string }[];
  categories: { id: string; name: string; slug: string; href: string }[];
  needs: { id: string; name: string; slug: string; href: string }[];
}

const EMPTY: SearchResults = { products: [], brands: [], categories: [], needs: [] };

function esc(s: string) {
  return s.replace(/[%_\\]/g, (c) => `\\${c}`);
}

/**
 * Permission-aware admin search (SPEC-06 §23). Bounded server-side
 * queries only — every section is gated by the caller's permissions and
 * results never leak records the user couldn't open directly.
 */
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 2) return NextResponse.json(EMPTY);
  if (!isSupabaseConfigured()) return NextResponse.json(EMPTY);

  const supabase = await createClient();
  if (!supabase) return NextResponse.json(EMPTY);
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json(EMPTY, { status: 401 });

  const db = supabase as unknown as DbClient;
  const perms = await getPermissions(db);
  const like = `%${esc(q)}%`;
  const out: SearchResults = { ...EMPTY };

  const jobs: PromiseLike<void>[] = [];

  if (perms.has("products.read_internal")) {
    jobs.push(
      db
        .from("products")
        .select("id, name, slug")
        .or(`name.ilike.${like},slug.ilike.${like}`)
        .order("name")
        .limit(8)
        .then(({ data }) => {
          out.products = (data ?? []).map((p) => ({
            id: p.id, name: p.name, slug: p.slug, href: `/admin/products/${p.id}`,
          }));
        }),
    );
  }
  if (perms.has("taxonomy.manage") || perms.has("products.read_internal")) {
    jobs.push(
      db.from("brands").select("id, name, slug").ilike("name", like).order("name").limit(5)
        .then(({ data }) => {
          out.brands = (data ?? []).map((b) => ({
            id: b.id, name: b.name, slug: b.slug, href: "/admin/brands",
          }));
        }),
      db.from("categories").select("id, name, slug").ilike("name", like).order("name").limit(5)
        .then(({ data }) => {
          out.categories = (data ?? []).map((c) => ({
            id: c.id, name: c.name, slug: c.slug, href: "/admin/categories",
          }));
        }),
      db.from("customer_needs").select("id, name, slug").ilike("name", like).order("name").limit(5)
        .then(({ data }) => {
          out.needs = (data ?? []).map((n) => ({
            id: n.id, name: n.name, slug: n.slug, href: "/admin/needs",
          }));
        }),
    );
  }

  await Promise.all(jobs);
  return NextResponse.json(out);
}
