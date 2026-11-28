import Link from "next/link";
import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { PageHeader, DataTable, Td, StatusBadge, AdminSection } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import {
  publishAssessmentAction,
  publishComparisonAction,
} from "./actions";
import { BulkContentQueue, ConfirmPublish, type QueueRow } from "./review-actions";

export const dynamic = "force-dynamic";

/**
 * Consolidated owner review dashboard — one place to see every draft
 * product's publication readiness, the content queue, comparisons and
 * affiliate-offer state. All decisions still happen through the existing
 * permission-gated forms/RPCs; this page aggregates and deep-links.
 */
export default async function AdminReviewPage() {
  await requireAdminArea("/admin/review");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  const canReview = [
    "products.read_internal", "editorial.review", "content.publish",
    "comparisons.manage", "offers.manage", "affiliates.manage",
  ].some((p) => perms.has(p));
  if (!canReview) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">You don&apos;t have permission to view the review queue.</p>;
  }
  const canPublishProducts = ["products.write", "safety.review", "editorial.write", "editorial.review", "content.publish"]
    .every((p) => perms.has(p));
  const canPublishContent = ["editorial.write", "editorial.review", "content.publish"]
    .every((p) => perms.has(p));
  const canPublishComparisons = perms.has("comparisons.manage");

  const [productsRes, featuresRes, mediaRes, evidenceRes, offersRes, assessmentsRes, queueRes, comparisonsRes] =
    await Promise.all([
      db.from("products").select("id,slug,name,product_type,lifecycle_status,editorial_status,safety_review_status,short_description,description").neq("lifecycle_status", "archived").order("slug"),
      db.from("product_features").select("product_id"),
      db.from("product_media").select("product_id,approval_status"),
      db.from("evidence_items").select("product_id"),
      db.from("product_offers").select("product_id,offer_status,is_affiliate_eligible,affiliate_url"),
      db.from("content_items").select("slug,workflow_status").eq("kind", "product_assessment"),
      db.from("content_items").select("id,kind,slug,title,excerpt,workflow_status")
        .in("kind", ["buying_guide", "educational_guide", "journal_article", "product_assessment", "customer_need_guide"])
        .order("kind").order("title"),
      db.from("comparisons").select("slug,title,status").order("slug"),
    ]);

  const products = productsRes.data ?? [];
  const featCount = new Map<string, number>();
  for (const f of featuresRes.data ?? []) if (f.product_id) featCount.set(f.product_id, (featCount.get(f.product_id) ?? 0) + 1);
  const mediaCount = new Map<string, number>();
  for (const m of mediaRes.data ?? []) if (m.product_id && m.approval_status === "approved") mediaCount.set(m.product_id, (mediaCount.get(m.product_id) ?? 0) + 1);
  const evCount = new Map<string, number>();
  for (const e of evidenceRes.data ?? []) if (e.product_id) evCount.set(e.product_id, (evCount.get(e.product_id) ?? 0) + 1);
  const offerCount = new Map<string, number>();
  const offerUrlCount = new Map<string, number>();
  for (const o of offersRes.data ?? []) {
    if (!o.product_id) continue;
    offerCount.set(o.product_id, (offerCount.get(o.product_id) ?? 0) + 1);
    if (o.affiliate_url) offerUrlCount.set(o.product_id, (offerUrlCount.get(o.product_id) ?? 0) + 1);
  }
  const assessmentSlugs = new Set((assessmentsRes.data ?? []).map((a) => a.slug));
  const comparisons = comparisonsRes.data ?? [];

  // Unified editorial queue: items whose LATEST version is unpublished —
  // covers first drafts and v2 updates on already-live items.
  const queueItems = queueRes.data ?? [];
  const queueIds = queueItems.map((i) => i.id);
  const { data: queueVersions } = queueIds.length
    ? await db.from("content_versions")
        .select("content_item_id,version_number,status,body_markdown")
        .in("content_item_id", queueIds)
        .order("version_number", { ascending: false })
    : { data: [] as { content_item_id: string; version_number: number; status: string; body_markdown: string | null }[] };
  const latestByItem = new Map<string, { version_number: number; status: string; body_markdown: string | null }>();
  for (const v of queueVersions ?? []) {
    if (!latestByItem.has(v.content_item_id)) latestByItem.set(v.content_item_id, v);
  }
  const queueRows: QueueRow[] = queueItems
    .map((i) => {
      const v = latestByItem.get(i.id);
      const pending = !v || v.status !== "published" || i.workflow_status !== "published";
      return {
        id: i.id, kind: i.kind, slug: i.slug, title: i.title,
        itemStatus: i.workflow_status,
        version: v?.version_number ?? null,
        versionStatus: v?.status ?? null,
        preview: (v?.body_markdown ?? i.excerpt ?? "").slice(0, 2000),
        pending,
      };
    })
    .filter((r) => r.pending)
    .map(({ pending: _pending, ...r }) => r);

  // Prioritized queue: fewest blockers first so publish-ready items surface.
  const drafts = products
    .filter((p) => p.lifecycle_status === "draft")
    .sort((a, b) => blockers(a).length - blockers(b).length);
  const published = products.filter((p) => p.lifecycle_status === "active");

  function blockers(p: (typeof products)[number]) {
    const b: string[] = [];
    if (!p.description && !p.short_description) b.push("no description");
    if (!featCount.get(p.id)) b.push("no features");
    if (!assessmentSlugs.has(`assessment-${p.slug}`)) b.push("no assessment draft");
    if (!evCount.get(p.id)) b.push("no evidence");
    if (!mediaCount.get(p.id)) b.push("no approved image");
    if (!offerCount.get(p.id)) b.push("no offer");
    if (p.safety_review_status !== "cleared") b.push(`safety: ${p.safety_review_status}`);
    if (p.editorial_status !== "approved" && p.editorial_status !== "published") b.push(`editorial: ${p.editorial_status}`);
    return b;
  }

  return (
    <div>
      <PageHeader
        title="Owner review queue"
        description="Every draft product's publication readiness in one place. Decisions happen in the linked editors — nothing here bypasses editorial or safety gates."
        breadcrumbs={[{ label: "Workspaces" }]}
      />

      <AdminSection
        title={`Draft products (${drafts.length})`}
        description="Readiness checklist per product. 'No approved image' means licensed photography is still required — cards show an honest placeholder until then."
      >
        <DataTable
          head={["Product", "Type", "Assessment", "Evidence", "Image", "Offers", "Blockers", "Actions"]}
          empty="No draft products."
        >
          {drafts.map((p) => {
            const bl = blockers(p);
            return (
              <tr key={p.id} className="align-top">
                <Td>
                  <p className="font-semibold text-charcoal">{p.name}</p>
                  <p className="font-mono text-xs text-charcoal/50">{p.slug}</p>
                </Td>
                <Td><Badge variant="soft">{p.product_type}</Badge></Td>
                <Td>{assessmentSlugs.has(`assessment-${p.slug}`) ? "draft" : "—"}</Td>
                <Td>{evCount.get(p.id) ?? 0}</Td>
                <Td>{mediaCount.get(p.id) ?? 0}</Td>
                <Td>
                  {offerCount.get(p.id) ?? 0}
                  {(offerUrlCount.get(p.id) ?? 0) > 0 && (
                    <span className="ml-1 text-xs text-emerald-700">({offerUrlCount.get(p.id)} w/ URL)</span>
                  )}
                </Td>
                <Td>
                  <div className="flex max-w-[220px] flex-wrap gap-1">
                    {bl.length === 0 ? (
                      <span className="text-xs font-semibold text-emerald-700">ready for review</span>
                    ) : (
                      bl.map((b) => (
                        <span key={b} className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-800">{b}</span>
                      ))
                    )}
                  </div>
                </Td>
                <Td>
                  <div className="flex flex-col gap-1 text-xs">
                    <Link className="font-semibold text-primary hover:underline" href={`/admin/products/${p.id}`}>Review &amp; approve</Link>
                    <Link className="text-charcoal/70 hover:underline" href={`/admin/products/${p.id}?tab=offers`}>Offers / affiliate URL</Link>
                    <Link className="text-charcoal/70 hover:underline" href={`/admin/products/${p.id}?tab=editorial`}>Assessment</Link>
                    <Link className="text-charcoal/70 hover:underline" href={`/admin/products/${p.id}?tab=media`}>Media</Link>
                    <Link className="text-charcoal/50 hover:underline" href={`/products/${p.slug}`}>Preview route ↗</Link>
                    {canPublishProducts && p.lifecycle_status === "draft" && (
                      <ConfirmPublish action={publishAssessmentAction} slug={p.slug} label="Approve &amp; publish" />
                    )}
                  </div>
                </Td>
              </tr>
            );
          })}
        </DataTable>
      </AdminSection>

      <AdminSection
        title={`Published products (${published.length})`}
        description="Already live — manage offers and content from the product editor."
      >
        <DataTable head={["Product", "Slug", "Actions"]} empty="None published yet.">
          {published.map((p) => (
            <tr key={p.id}>
              <Td className="font-semibold">{p.name}</Td>
              <Td className="font-mono text-xs">{p.slug}</Td>
              <Td>
                <Link className="text-xs font-semibold text-primary hover:underline" href={`/admin/products/${p.id}`}>Open editor</Link>
              </Td>
            </tr>
          ))}
        </DataTable>
      </AdminSection>

      <AdminSection
        title={`Editorial queue (${queueRows.length})`}
        description="All content awaiting review — first drafts and new versions of live items. Select items, preview content, then bulk publish or reject. Every action runs the full submit → review → publish workflow as you; type the confirmation phrase to arm each bulk action. Unpublished assessments still publish via the product row above."
      >
        <BulkContentQueue rows={queueRows} canPublish={canPublishContent} canReject={perms.has("editorial.review") || perms.has("editorial.write")} />
      </AdminSection>

      <AdminSection
        title={`Comparisons (${comparisons.length})`}
        description="Draft comparisons publish only after every member product is public — the action checks and refuses early if any product is still draft."
      >
        <DataTable head={["Title", "Status", "Slug", "Actions"]} empty="No comparisons.">
          {comparisons.map((c) => (
            <tr key={c.slug} className="align-top">
              <Td className="font-semibold">{c.title}</Td>
              <Td><StatusBadge status={c.status} /></Td>
              <Td className="font-mono text-xs">{c.slug}</Td>
              <Td>
                {canPublishComparisons && c.status !== "published" && (
                  <ConfirmPublish action={publishComparisonAction} slug={c.slug} label="Publish" />
                )}
              </Td>
            </tr>
          ))}
        </DataTable>
      </AdminSection>
    </div>
  );
}
