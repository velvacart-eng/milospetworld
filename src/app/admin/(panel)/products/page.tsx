import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { listAdminProducts, listAdminReferenceData } from "@/lib/admin/products";
import { PageHeader, DataTable, Td, StatusBadge } from "@/components/admin/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export const dynamic = "force-dynamic";

/** Pagination that preserves the current filter query string. */
function AdminPagination({
  page,
  totalPages,
  hrefFor,
}: {
  page: number;
  totalPages: number;
  hrefFor: (p: number) => string;
}) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1,
  );
  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1">
      {page > 1 && (
        <Link href={hrefFor(page - 1)} className="rounded-md px-3 py-1.5 text-sm text-charcoal hover:bg-soft-green">
          ← Prev
        </Link>
      )}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center">
          {i > 0 && pages[i - 1] !== undefined && p - pages[i - 1]! > 1 && (
            <span className="px-1 text-charcoal/40">…</span>
          )}
          <Link
            href={hrefFor(p)}
            aria-current={p === page ? "page" : undefined}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-sm font-medium ${
              p === page ? "bg-primary text-white" : "text-charcoal hover:bg-soft-green"
            }`}
          >
            {p}
          </Link>
        </span>
      ))}
      {page < totalPages && (
        <Link href={hrefFor(page + 1)} className="rounded-md px-3 py-1.5 text-sm text-charcoal hover:bg-soft-green">
          Next →
        </Link>
      )}
    </nav>
  );
}

const LIFECYCLES = ["all", "draft", "active", "discontinued", "archived"] as const;
const EDITORIAL = [
  "all", "not_started", "in_research", "draft", "in_review",
  "approved", "published", "changes_requested", "archived",
] as const;
const SAFETY = ["all", "not_started", "in_review", "cleared", "flagged", "blocked"] as const;
const RESEARCH = [
  "all", "not_started", "queued", "in_progress", "evidence_gathered", "complete",
] as const;
const SORTS = [
  { value: "updated_desc", label: "Last updated (newest)" },
  { value: "updated_asc", label: "Last updated (oldest)" },
  { value: "name_asc", label: "Name A–Z" },
  { value: "name_desc", label: "Name Z–A" },
  { value: "created_desc", label: "Created (newest)" },
] as const;

function qs(params: Record<string, string>, overrides: Record<string, string> = {}) {
  const merged = { ...params, ...overrides };
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (v && v !== "all" && k !== "page") sp.set(k, v);
  }
  if (overrides.page) sp.set("page", overrides.page);
  const s = sp.toString();
  return `/admin/products${s ? `?${s}` : ""}`;
}

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminArea("/admin/products");
  const params = await searchParams;
  const flat: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) {
    if (typeof v === "string") flat[k] = v;
  }

  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  const canWrite = perms.has("products.write");

  const [{ page, query, error }, ref] = await Promise.all([
    listAdminProducts(db, flat),
    listAdminReferenceData(db),
  ]);

  const totalPages = Math.max(1, Math.ceil(page.total / page.perPage));

  return (
    <div>
      <PageHeader
        title="Products"
        description={`${page.total.toLocaleString()} product${page.total === 1 ? "" : "s"} in the internal catalogue`}
        breadcrumbs={[{ label: "Catalogue" }]}
        actions={
          canWrite ? (
            <ButtonLink href="/admin/products/new" size="sm">
              <Plus className="mr-1 h-4 w-4" /> New product
            </ButtonLink>
          ) : undefined
        }
      />

      {/* Filters — plain GET form, works without JS */}
      <form
        method="get"
        action="/admin/products"
        className="mb-4 flex flex-wrap items-end gap-2 rounded-xl border border-border bg-white p-3"
      >
        <div className="min-w-48 flex-1">
          <label htmlFor="q" className="sr-only">Search</label>
          <Input id="q" name="q" type="search" placeholder="Search name or slug…" defaultValue={query.q} />
        </div>
        <Select name="lifecycle" defaultValue={query.lifecycle} aria-label="Lifecycle">
          {LIFECYCLES.map((v) => <option key={v} value={v}>{v === "all" ? "All lifecycles" : v}</option>)}
        </Select>
        <Select name="editorial" defaultValue={query.editorial} aria-label="Editorial status">
          {EDITORIAL.map((v) => <option key={v} value={v}>{v === "all" ? "All editorial" : v.replace(/_/g, " ")}</option>)}
        </Select>
        <Select name="safety" defaultValue={query.safety} aria-label="Safety status">
          {SAFETY.map((v) => <option key={v} value={v}>{v === "all" ? "All safety" : v.replace(/_/g, " ")}</option>)}
        </Select>
        <Select name="research" defaultValue={query.research} aria-label="Research status">
          {RESEARCH.map((v) => <option key={v} value={v}>{v === "all" ? "All research" : v.replace(/_/g, " ")}</option>)}
        </Select>
        <Select name="brand" defaultValue={query.brand ?? ""} aria-label="Brand">
          <option value="">All brands</option>
          {ref.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </Select>
        <Select name="category" defaultValue={query.category ?? ""} aria-label="Category">
          <option value="">All categories</option>
          {ref.categories.filter((c) => c.is_active).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select name="sort" defaultValue={query.sort} aria-label="Sort">
          {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
        <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
          Apply
        </button>
        <Link href="/admin/products" className="px-2 py-2 text-sm text-charcoal/60 hover:underline">
          Reset
        </Link>
      </form>

      {error && (
        <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      <div className="rounded-xl border border-border bg-white shadow-card">
        <DataTable
          head={[
            "Product",
            "Brand",
            "Type",
            "Categories",
            "Lifecycle",
            "Editorial",
            "Research",
            "Safety",
            "Updated",
            "",
          ]}
          empty={
            <div className="py-10 text-center">
              <p className="text-charcoal/60">No products match these filters.</p>
              <Link href="/admin/products/new" className="mt-2 inline-block text-sm text-primary hover:underline">
                Create the first product
              </Link>
            </div>
          }
        >
          {page.items.map((p) => (
            <tr key={p.id} className="hover:bg-soft-green/50">
              <Td>
                <Link href={`/admin/products/${p.id}`} className="font-medium text-primary hover:underline">
                  {p.name}
                </Link>
                <p className="font-mono text-xs text-charcoal/40">{p.slug}</p>
              </Td>
              <Td>{p.brand_name ?? "—"}</Td>
              <Td className="capitalize">{p.product_type}</Td>
              <Td>
                <span className="text-xs text-charcoal/60">
                  {p.category_names.slice(0, 2).join(", ")}
                  {p.category_names.length > 2 && ` +${p.category_names.length - 2}`}
                </span>
              </Td>
              <Td><StatusBadge status={p.lifecycle_status} /></Td>
              <Td><StatusBadge status={p.editorial_status} /></Td>
              <Td><StatusBadge status={p.research_status} /></Td>
              <Td><StatusBadge status={p.safety_review_status} /></Td>
              <Td className="whitespace-nowrap text-xs text-charcoal/50">
                {new Date(p.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </Td>
              <Td>
                <Link href={`/admin/products/${p.id}`} className="text-sm text-primary hover:underline">
                  Edit
                </Link>
              </Td>
            </tr>
          ))}
        </DataTable>
      </div>

      <AdminPagination
        page={page.page}
        totalPages={totalPages}
        hrefFor={(p) => qs(flat, { page: String(p) })}
      />
    </div>
  );
}
