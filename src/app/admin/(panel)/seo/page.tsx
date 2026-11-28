import Link from "next/link";
import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { PageHeader, DataTable, Td, StatusBadge, AdminSection } from "@/components/admin/page-header";
import { dogCategories, shopByNeeds } from "@/config/site";
import { ContentSeoForm, ProductSeoForm } from "./seo-forms";

export const dynamic = "force-dynamic";

const GUIDE_KINDS = new Set(["buying_guide", "educational_guide", "customer_need_guide"]);
const STALE_DAYS = 180;

function contentPath(kind: string, slug: string): string {
  if (kind === "journal_article") return `/journal/${slug}`;
  if (GUIDE_KINDS.has(kind)) return `/guides/${slug}`;
  return `/${slug}`;
}

function daysSince(iso: string | null): number | null {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

export default async function AdminSeoPage() {
  await requireAdminArea("/admin/seo");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  const canEditContent = perms.has("editorial.write") || perms.has("editorial.review");
  const canEditProducts = perms.has("products.write");
  const canRead = [
    "admin.settings.manage", "editorial.review", "content.publish",
    "products.read_internal", "seo.manage", "admin.audit.read",
  ].some((p) => perms.has(p)) || canEditContent || canEditProducts;
  if (!canRead) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">You don&apos;t have permission to view the SEO workspace.</p>;
  }

  const [itemsRes, versionsRes, productsRes, mediaRes, comparisonsRes] = await Promise.all([
    db.from("content_items")
      .select("id,kind,slug,title,excerpt,workflow_status,first_published_at,last_substantive_update_at")
      .in("kind", ["buying_guide", "educational_guide", "journal_article", "customer_need_guide"])
      .order("kind").order("title"),
    db.from("content_versions").select("content_item_id,version_number,body_markdown")
      .order("version_number", { ascending: false }),
    db.from("products").select("id,slug,name,short_description,summary,lifecycle_status")
      .neq("lifecycle_status", "archived").order("slug"),
    db.from("product_media").select("product_id,approval_status,alt_text"),
    db.from("comparisons").select("slug,title,status,published_at").order("slug"),
  ]);

  const items = itemsRes.data ?? [];
  const latestBody = new Map<string, string>();
  for (const v of versionsRes.data ?? []) {
    if (!latestBody.has(v.content_item_id) && v.body_markdown) {
      latestBody.set(v.content_item_id, v.body_markdown);
    }
  }
  const products = productsRes.data ?? [];
  const mediaByProduct = new Map<string, { approved: number; missingAlt: number }>();
  for (const m of mediaRes.data ?? []) {
    if (!m.product_id) continue;
    const cur = mediaByProduct.get(m.product_id) ?? { approved: 0, missingAlt: 0 };
    if (m.approval_status === "approved") {
      cur.approved++;
      if (!m.alt_text) cur.missingAlt++;
    }
    mediaByProduct.set(m.product_id, cur);
  }
  const comparisons = comparisonsRes.data ?? [];

  // ---- Content items audit ----
  const contentRows = items.map((i) => {
    const body = latestBody.get(i.id) ?? "";
    const internalLinks = (body.match(/\]\(\//g) ?? []).length;
    const words = body.split(/\s+/).filter(Boolean).length;
    const titleLen = i.title?.length ?? 0;
    const descLen = i.excerpt?.length ?? 0;
    const freshness = daysSince(i.last_substantive_update_at ?? i.first_published_at);
    const issues: string[] = [];
    if (i.workflow_status !== "published") issues.push("draft — not indexable");
    if (!i.excerpt) issues.push("missing meta description");
    else if (descLen < 70) issues.push("meta desc short");
    else if (descLen > 160) issues.push("meta desc long");
    if (titleLen > 60) issues.push("title long");
    if (titleLen < 20) issues.push("title short");
    if (freshness !== null && freshness > STALE_DAYS) issues.push(`stale ${freshness}d`);
    if (internalLinks === 0 && i.workflow_status === "published") issues.push("no internal links");
    if (words > 0 && words < 400 && i.workflow_status === "published") issues.push("thin content");
    return { ...i, internalLinks, words, titleLen, descLen, freshness, issues, path: contentPath(i.kind, i.slug) };
  });

  // ---- Products audit ----
  const productRows = products.map((p) => {
    const desc = p.short_description ?? p.summary ?? null;
    const descLen = desc?.length ?? 0;
    const media = mediaByProduct.get(p.id) ?? { approved: 0, missingAlt: 0 };
    const issues: string[] = [];
    if (p.lifecycle_status !== "active") issues.push(`status: ${p.lifecycle_status}`);
    if (!desc) issues.push("missing meta description");
    else if (descLen < 70) issues.push("meta desc short");
    else if (descLen > 160) issues.push("meta desc long");
    if (media.approved === 0) issues.push("no approved image");
    if (media.missingAlt > 0) issues.push(`${media.missingAlt} image(s) missing alt`);
    return { ...p, desc, descLen, media, issues };
  });

  const totalPages = contentRows.length + productRows.length + comparisons.length +
    dogCategories.length + shopByNeeds.length;
  const missingDesc =
    contentRows.filter((r) => !r.excerpt).length + productRows.filter((r) => !r.desc).length;
  const stale = contentRows.filter((r) => (r.freshness ?? 0) > STALE_DAYS).length;
  const drafts = contentRows.filter((r) => r.workflow_status !== "published").length +
    productRows.filter((r) => r.lifecycle_status === "draft").length;

  return (
    <div>
      <PageHeader
        title="SEO workspace"
        description="Metadata, freshness, indexability and image-alt coverage for every public page. Edits to titles/excerpts update public meta within one ISR cycle — no redeploy needed."
        breadcrumbs={[{ label: "Workspaces" }]}
      />

      {/* Summary */}
      <div className="mb-6 grid gap-3 sm:grid-cols-5">
        {[
          ["Pages tracked", totalPages],
          ["Missing meta desc", missingDesc],
          ["Stale >180d", stale],
          ["Draft/not live", drafts],
          ["Comparisons", comparisons.length],
        ].map(([label, val]) => (
          <div key={label as string} className="rounded-xl border border-border bg-white p-4">
            <p className="text-2xl font-black text-charcoal">{val}</p>
            <p className="text-xs font-semibold uppercase tracking-wide text-charcoal/50">{label}</p>
          </div>
        ))}
      </div>

      {/* Content items */}
      <AdminSection
        title={`Guides & journal (${contentRows.length})`}
        description="Meta title = item title; meta description = excerpt. 'Internal links' counts markdown links inside the article body."
      >
        <DataTable
          head={["Page", "Kind", "Status", "Meta title", "Meta desc", "Links", "Freshness", "Issues", "Actions"]}
          empty="No content items."
        >
          {contentRows.map((r) => (
            <tr key={r.id} className="align-top">
              <Td>
                <Link href={r.path} className="font-semibold text-primary hover:underline">{r.slug}</Link>
                <p className="font-mono text-xs text-charcoal/50">{r.path}</p>
              </Td>
              <Td><span className="rounded-full bg-soft-green px-2 py-0.5 text-xs font-semibold text-primary">{r.kind.replace(/_/g, " ")}</span></Td>
              <Td><StatusBadge status={r.workflow_status} /></Td>
              <Td>
                <p className="max-w-52 text-xs">{r.title}</p>
                <p className={`text-xs ${r.titleLen > 60 ? "font-semibold text-amber-700" : "text-charcoal/40"}`}>{r.titleLen} chars</p>
              </Td>
              <Td>
                <p className="max-w-52 truncate text-xs text-charcoal/70">{r.excerpt ?? "—"}</p>
                <p className={`text-xs ${r.descLen > 160 || (r.descLen > 0 && r.descLen < 70) ? "font-semibold text-amber-700" : "text-charcoal/40"}`}>
                  {r.descLen} chars
                </p>
              </Td>
              <Td className="text-xs">{r.internalLinks}</Td>
              <Td className="text-xs">{r.freshness === null ? "—" : `${r.freshness}d`}</Td>
              <Td>
                <div className="flex max-w-44 flex-wrap gap-1">
                  {r.issues.length === 0 ? (
                    <span className="text-xs font-semibold text-emerald-700">clean</span>
                  ) : r.issues.map((iss) => (
                    <span key={iss} className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-800">{iss}</span>
                  ))}
                </div>
              </Td>
              <Td>
                <div className="flex flex-col gap-1">
                  {canEditContent && <ContentSeoForm itemId={r.id} title={r.title ?? ""} excerpt={r.excerpt} />}
                  <Link href="/admin/editorial" className="text-xs text-charcoal/60 hover:underline">Editorial →</Link>
                </div>
              </Td>
            </tr>
          ))}
        </DataTable>
      </AdminSection>

      {/* Products */}
      <AdminSection
        title={`Products (${productRows.length})`}
        description="Meta title = product name; meta description = short description → summary → generated fallback. 'Image' counts approved media; alt coverage is flagged separately."
      >
        <DataTable
          head={["Product", "Status", "Meta desc", "Image", "Issues", "Actions"]}
          empty="No products."
        >
          {productRows.map((r) => (
            <tr key={r.id} className="align-top">
              <Td>
                <p className="font-semibold text-charcoal">{r.name}</p>
                <p className="font-mono text-xs text-charcoal/50">{r.slug}</p>
              </Td>
              <Td><StatusBadge status={r.lifecycle_status} /></Td>
              <Td>
                <p className="max-w-52 truncate text-xs text-charcoal/70">{r.desc ?? "—"}</p>
                <p className={`text-xs ${r.descLen > 160 || (r.descLen > 0 && r.descLen < 70) ? "font-semibold text-amber-700" : "text-charcoal/40"}`}>
                  {r.descLen} chars
                </p>
              </Td>
              <Td className="text-xs">
                {r.media.approved} approved
                {r.media.missingAlt > 0 && <span className="ml-1 font-semibold text-amber-700">({r.media.missingAlt} no alt)</span>}
              </Td>
              <Td>
                <div className="flex max-w-44 flex-wrap gap-1">
                  {r.issues.length === 0 ? (
                    <span className="text-xs font-semibold text-emerald-700">clean</span>
                  ) : r.issues.map((iss) => (
                    <span key={iss} className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-800">{iss}</span>
                  ))}
                </div>
              </Td>
              <Td>
                <div className="flex flex-col gap-1">
                  {canEditProducts && <ProductSeoForm productId={r.id} shortDescription={r.short_description} />}
                  <Link href={`/admin/products/${r.id}`} className="text-xs text-charcoal/60 hover:underline">Editor →</Link>
                </div>
              </Td>
            </tr>
          ))}
        </DataTable>
      </AdminSection>

      {/* Comparisons */}
      <AdminSection title={`Comparisons (${comparisons.length})`} description="Published comparisons are indexable; drafts are excluded from sitemap and robots.">
        <DataTable head={["Title", "Status", "Published", "Slug"]} empty="No comparisons.">
          {comparisons.map((c) => (
            <tr key={c.slug}>
              <Td className="font-semibold">{c.title}</Td>
              <Td><StatusBadge status={c.status} /></Td>
              <Td className="text-xs">{c.published_at ? new Date(c.published_at).toLocaleDateString() : "—"}</Td>
              <Td className="font-mono text-xs">{c.slug}</Td>
            </tr>
          ))}
        </DataTable>
      </AdminSection>

      {/* Static/config pages */}
      <AdminSection
        title="Static & config-driven pages"
        description="Metadata for these pages lives in code (src/config, page files) — edit via the repository, not this dashboard. Listed for completeness."
      >
        <DataTable head={["Page", "Source", "Indexable"]} empty="None.">
          {[
            ["/", "src/app/(public)/page.tsx", "yes"],
            ["/dogs", "dogs/page.tsx", "yes"],
            ...dogCategories.map((c) => [c.href, "category page + config/category-pages", "yes"] as const),
            ...shopByNeeds.map((n) => [n.href, "shop-by-need page + config/need-pages", "yes"] as const),
            ["/dog-breeds", "breeds config", "yes"],
          ].map(([path, source, idx]) => (
            <tr key={path}>
              <Td className="font-mono text-xs">{path}</Td>
              <Td className="text-xs text-charcoal/60">{source}</Td>
              <Td className="text-xs">{idx}</Td>
            </tr>
          ))}
          {/* breed profiles */}
          {["/dog-breeds/golden-retriever","/dog-breeds/labrador-retriever","/dog-breeds/german-shepherd","/dog-breeds/french-bulldog","/dog-breeds/beagle","/dog-breeds/poodle","/dog-breeds/shih-tzu","/dog-breeds/dachshund","/dog-breeds/border-collie","/dog-breeds/siberian-husky"].map((path) => (
            <tr key={path}>
              <Td className="font-mono text-xs">{path}</Td>
              <Td className="text-xs text-charcoal/60">src/config/breeds.ts</Td>
              <Td className="text-xs">yes</Td>
            </tr>
          ))}
        </DataTable>
      </AdminSection>
    </div>
  );
}
