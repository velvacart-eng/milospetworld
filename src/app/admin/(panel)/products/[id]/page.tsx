import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { getAdminProduct, listAdminReferenceData } from "@/lib/admin/products";
import { PageHeader, DataTable, Td, StatusBadge, AdminSection } from "@/components/admin/page-header";
import { ProductForm } from "../product-form";
import {
  setEditorialStatusAction,
  setLifecycleAction,
  setSafetyStatusAction,
} from "../actions";
import {
  ArchiveButton,
  AttributeValueForm,
  DeleteAttributeValueButton,
  DeleteFeatureButton,
  DeleteIdentifierButton,
  DeleteOfferButton,
  DeleteSpecButton,
  DeleteVariantButton,
  FeatureForm,
  IdentifierForm,
  NoteForm,
  OfferForm,
  OfferStatusForm,
  PublishButton,
  SpecForm,
  StatusActionForm,
  TaxonomyForm,
  VariantForm,
} from "./editor-forms";

export const dynamic = "force-dynamic";

const TABS = [
  ["overview", "Overview"],
  ["categories", "Categories & needs"],
  ["features", "Features & specs"],
  ["attributes", "Attributes"],
  ["variants", "Variants & IDs"],
  ["media", "Media"],
  ["offers", "Offers"],
  ["research", "Research"],
  ["safety", "Safety"],
  ["editorial", "Editorial"],
  ["seo", "SEO"],
  ["activity", "Activity"],
] as const;
type Tab = (typeof TABS)[number][0];

const LIFECYCLE_OPTIONS = [
  { value: "draft", label: "draft" },
  { value: "active", label: "active" },
  { value: "discontinued", label: "discontinued" },
];
const EDITORIAL_OPTIONS = [
  { value: "not_started", label: "not started" },
  { value: "in_research", label: "in research" },
  { value: "draft", label: "draft" },
  { value: "in_review", label: "in review" },
  { value: "approved", label: "approved" },
  { value: "changes_requested", label: "changes requested" },
];
const SAFETY_OPTIONS = [
  { value: "not_started", label: "not started" },
  { value: "in_review", label: "in review" },
  { value: "cleared", label: "cleared" },
  { value: "flagged", label: "flagged" },
  { value: "blocked", label: "blocked" },
];

function fmtDate(d: string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function fmtDateTime(d: string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
function money(minor: number | null, currency: string | null) {
  if (minor === null || minor === undefined) return "—";
  return `${(minor / 100).toFixed(2)} ${currency ?? ""}`.trim();
}

export default async function ProductEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; created?: string }>;
}) {
  await requireAdminArea("/admin/products");
  const { id } = await params;
  const { tab: rawTab, created } = await searchParams;
  const tab: Tab = (TABS.some(([t]) => t === rawTab) ? rawTab : "overview") as Tab;

  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  const canWrite = perms.has("products.write");
  const canPublish = perms.has("products.publish");
  const canArchive = perms.has("products.archive");
  const canSafety = perms.has("safety.review");
  const canAttributes = perms.has("attributes.manage");
  const canOffers = perms.has("offers.manage");

  const data = await getAdminProduct(db, id);
  if (!data) notFound();
  const { product } = data;

  const ref = await listAdminReferenceData(db);
  const activeCategories = ref.categories.filter((c) => c.is_active);
  const activeNeeds = ref.needs.filter((n) => n.is_active);

  // Extra reference data for offers/attributes tabs.
  const [merchantsRes, programsRes, marketsRes, attributesRes, catAttrsRes] = await Promise.all([
    canOffers ? db.from("merchants").select("id, name").order("name") : Promise.resolve({ data: [] }),
    canOffers ? db.from("affiliate_programs").select("id, name").order("name") : Promise.resolve({ data: [] }),
    db.from("markets").select("id, code, name, is_active").order("code"),
    canAttributes ? db.from("attribute_definitions").select("id, key, name, data_type, enum_options").eq("is_active", true).order("name") : Promise.resolve({ data: [] }),
    canAttributes
      ? db.from("category_attributes").select("category_id").in("category_id", data.categories.map((c) => c.category_id))
      : Promise.resolve({ data: [] }),
  ]);
  const merchants = merchantsRes.data ?? [];
  const programs = programsRes.data ?? [];
  const markets = marketsRes.data ?? [];
  const attributes = attributesRes.data ?? [];
  void catAttrsRes;

  const brandName = ref.brands.find((b) => b.id === product.brand_id)?.name ?? null;
  const petTypeName = ref.petTypes.find((p) => p.id === product.pet_type_id)?.name ?? null;

  const primaryCat = data.categories.find((c) => c.is_primary);
  const additionalCats = data.categories.filter((c) => !c.is_primary);
  const assignedNeeds = data.needs.map((n) => n.customer_need_id);

  const tabHref = (t: string) => `/admin/products/${id}?tab=${t}`;

  return (
    <div>
      <PageHeader
        title={product.name}
        description={`${product.slug} · ${product.product_type}`}
        breadcrumbs={[
          { label: "Products", href: "/admin/products" },
          { label: product.name },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={product.lifecycle_status} />
            <StatusBadge status={product.editorial_status} />
            <StatusBadge status={product.safety_review_status} />
            <StatusBadge status={product.research_status} />
          </div>
        }
      />

      {created && (
        <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Product created as a draft.
        </p>
      )}

      {/* Tab bar */}
      <div className="mb-6 overflow-x-auto border-b border-border">
        <nav aria-label="Product sections" className="flex gap-1">
          {TABS.map(([t, label]) => (
            <Link
              key={t}
              href={tabHref(t)}
              aria-current={tab === t ? "page" : undefined}
              className={`whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                tab === t
                  ? "border-primary text-primary"
                  : "border-transparent text-charcoal/60 hover:border-border hover:text-charcoal"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>

      {tab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <AdminSection title="Product details" description="Core catalogue fields. Status columns are managed through controlled actions only.">
              {canWrite ? (
                <ProductForm
                  mode="edit"
                  brands={ref.brands}
                  categories={activeCategories}
                  needs={activeNeeds}
                  petTypes={ref.petTypes.filter((p) => p.is_active)}
                  values={{
                    id: product.id,
                    name: product.name,
                    slug: product.slug,
                    product_type: product.product_type,
                    brand_id: product.brand_id ?? "",
                    pet_type_id: product.pet_type_id ?? "",
                    short_description: product.short_description ?? "",
                    summary: product.summary ?? "",
                    description: product.description ?? "",
                    manufacturer_ref: product.manufacturer_ref ?? "",
                    official_url: product.official_url ?? "",
                    is_digital_download: product.is_digital_download,
                    primary_category_id: primaryCat?.category_id ?? "",
                    additional_category_ids: additionalCats.map((c) => c.category_id),
                    customer_need_ids: assignedNeeds,
                  }}
                />
              ) : (
                <p className="text-sm text-charcoal/60">You have read-only access to this product.</p>
              )}
            </AdminSection>
          </div>

          <div className="space-y-6">
            <AdminSection title="Status" description="Controlled transitions — audited server-side.">
              <dl className="mb-4 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-charcoal/60">Lifecycle</dt><dd><StatusBadge status={product.lifecycle_status} /></dd></div>
                <div className="flex justify-between"><dt className="text-charcoal/60">Editorial</dt><dd><StatusBadge status={product.editorial_status} /></dd></div>
                <div className="flex justify-between"><dt className="text-charcoal/60">Safety</dt><dd><StatusBadge status={product.safety_review_status} /></dd></div>
                <div className="flex justify-between"><dt className="text-charcoal/60">Research</dt><dd><StatusBadge status={product.research_status} /></dd></div>
                <div className="flex justify-between"><dt className="text-charcoal/60">Brand</dt><dd>{brandName ?? "—"}</dd></div>
                <div className="flex justify-between"><dt className="text-charcoal/60">Pet type</dt><dd>{petTypeName ?? "—"}</dd></div>
                <div className="flex justify-between"><dt className="text-charcoal/60">Last reviewed</dt><dd>{fmtDate(product.last_reviewed_at)}</dd></div>
                <div className="flex justify-between"><dt className="text-charcoal/60">Updated</dt><dd>{fmtDateTime(product.updated_at)}</dd></div>
              </dl>
              {canWrite && (
                <div className="space-y-3 border-t border-border pt-3">
                  <StatusActionForm
                    action={setLifecycleEditor}
                    productId={product.id}
                    fieldName="Lifecycle"
                    options={LIFECYCLE_OPTIONS}
                    current={product.lifecycle_status}
                    submitLabel="Set lifecycle"
                  />
                </div>
              )}
              {canPublish && product.editorial_status !== "published" && (
                <div className="mt-3 border-t border-border pt-3">
                  <PublishButton productId={product.id} />
                  <p className="mt-1 text-xs text-charcoal/50">Runs publication gates — blocked products are rejected.</p>
                </div>
              )}
              {canArchive && product.lifecycle_status !== "archived" && (
                <div className="mt-3 border-t border-border pt-3">
                  <ArchiveButton productId={product.id} />
                </div>
              )}
            </AdminSection>
          </div>
        </div>
      )}

      {tab === "categories" && (
        <AdminSection title="Categories & customer needs" description="Primary category is required for publication.">
          {canWrite ? (
            <TaxonomyForm
              productId={product.id}
              categories={activeCategories}
              needs={activeNeeds}
              primaryId={primaryCat?.category_id ?? ""}
              additionalIds={additionalCats.map((c) => c.category_id)}
              needIds={assignedNeeds}
            />
          ) : (
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div><dt className="text-charcoal/50">Primary</dt><dd>{primaryCat ? (primaryCat.categories as unknown as { name: string } | null)?.name : "—"}</dd></div>
              <div><dt className="text-charcoal/50">Additional</dt><dd>{additionalCats.map((c) => (c.categories as unknown as { name: string } | null)?.name).filter(Boolean).join(", ") || "—"}</dd></div>
              <div className="sm:col-span-2"><dt className="text-charcoal/50">Needs</dt><dd>{data.needs.map((n) => (n.customer_needs as unknown as { name: string } | null)?.name).filter(Boolean).join(", ") || "—"}</dd></div>
            </dl>
          )}
        </AdminSection>
      )}

      {tab === "features" && (
        <div className="space-y-6">
          <AdminSection title="Features" description="Merchandising key/value flags.">
            {canWrite && <div className="mb-4"><FeatureForm productId={product.id} /></div>}
            <DataTable head={["Key", "Type", "Value", "", ""]} empty="No features yet.">
              {data.features.map((f) => (
                <tr key={f.id}>
                  <Td className="font-mono text-xs">{f.feature_key}</Td>
                  <Td>{f.value_type}</Td>
                  <Td>{String(f.value_boolean ?? f.value_text ?? f.value_number ?? f.value_enum ?? "—")}</Td>
                  <Td className="w-16">{canWrite && <FeatureForm productId={product.id} feature={f} />}</Td>
                  <Td className="w-16">{canWrite && <DeleteFeatureButton id={f.id} productId={product.id} />}</Td>
                </tr>
              ))}
            </DataTable>
          </AdminSection>

          <AdminSection title="Specifications" description="Structured spec values; requires attributes.manage to edit.">
            {canAttributes && <div className="mb-4"><SpecForm productId={product.id} /></div>}
            <DataTable head={["Key", "Status", "Value", "Unit", "Source", ""]} empty="No specifications yet.">
              {data.specs.map((s) => (
                <tr key={s.id}>
                  <Td className="font-mono text-xs">{s.attribute_key}</Td>
                  <Td><StatusBadge status={s.value_status} /></Td>
                  <Td>{String(s.value_text ?? s.value_number ?? s.value_boolean ?? s.value_enum ?? "—")}</Td>
                  <Td>{s.unit ?? "—"}</Td>
                  <Td className="max-w-48 truncate text-xs">{s.source_note ?? "—"}</Td>
                  <Td className="w-16">{canAttributes && <DeleteSpecButton id={s.id} productId={product.id} />}</Td>
                </tr>
              ))}
            </DataTable>
          </AdminSection>
        </div>
      )}

      {tab === "attributes" && (
        <AdminSection
          title="Attribute values"
          description={canAttributes ? "Category-driven attributes with verification status." : "Read-only — attributes.manage required to edit."}
        >
          {canAttributes && (
            <div className="mb-4">
              <AttributeValueForm productId={product.id} attributes={attributes} />
            </div>
          )}
          <DataTable head={["Attribute", "Status", "Value", "Source", "Verified", ""]} empty="No attribute values yet.">
            {data.attrValues.map((a) => {
              const def = a.attribute_definitions as unknown as { key: string; name: string } | null;
              const value = a.value_text ?? a.value_number ?? a.value_boolean ?? a.value_enum ?? "—";
              return (
                <tr key={a.id}>
                  <Td>{def?.name ?? def?.key ?? a.attribute_id.slice(0, 8)}</Td>
                  <Td><StatusBadge status={a.value_status} /></Td>
                  <Td>{String(value)}</Td>
                  <Td className="max-w-40 truncate text-xs">{a.source_note ?? "—"}</Td>
                  <Td className="text-xs">{a.verified_at ? fmtDate(a.verified_at) : "—"}</Td>
                  <Td className="w-16">{canAttributes && <DeleteAttributeValueButton id={a.id} productId={product.id} />}</Td>
                </tr>
              );
            })}
          </DataTable>
        </AdminSection>
      )}

      {tab === "variants" && (
        <div className="space-y-6">
          <AdminSection title="Variants" description="SKUs and merchandising variants.">
            {canWrite && <div className="mb-4"><VariantForm productId={product.id} /></div>}
            <DataTable head={["SKU", "Name", "Labels", "Pack", "Status", "", ""]} empty="No variants — product-level identifiers apply.">
              {data.variants.map((v) => (
                <tr key={v.id}>
                  <Td className="font-mono text-xs">{v.sku ?? "—"}</Td>
                  <Td>{v.name ?? "—"}</Td>
                  <Td className="text-xs text-charcoal/60">{[v.size_label, v.color_label, v.material_label, v.model_label].filter(Boolean).join(" · ") || "—"}</Td>
                  <Td>{v.pack_quantity ?? "—"}</Td>
                  <Td><StatusBadge status={v.status} /></Td>
                  <Td className="w-40">{canWrite && <VariantForm productId={product.id} variant={v} />}</Td>
                  <Td className="w-16">{canWrite && <DeleteVariantButton id={v.id} productId={product.id} />}</Td>
                </tr>
              ))}
            </DataTable>
          </AdminSection>

          <AdminSection title="Identifiers" description="GTIN/UPC/EAN/ASIN/MPN/merchant SKU — scoped unique per issuer.">
            {canWrite && <div className="mb-4"><IdentifierForm productId={product.id} variants={data.variants.map((v) => ({ id: v.id, name: v.name, sku: v.sku }))} /></div>}
            <DataTable head={["Type", "Value", "Issuer", "Variant", "Verified", ""]} empty="No identifiers yet.">
              {data.identifiers.map((i) => (
                <tr key={i.id}>
                  <Td className="font-mono text-xs uppercase">{i.identifier_type}</Td>
                  <Td className="font-mono text-xs">{i.value}</Td>
                  <Td>{i.issuer ?? "—"}</Td>
                  <Td className="text-xs">{i.variant_id ? i.variant_id.slice(0, 8) : "product"}</Td>
                  <Td>{i.is_verified ? "✓" : "—"}</Td>
                  <Td className="w-16">{canWrite && <DeleteIdentifierButton id={i.id} productId={product.id} />}</Td>
                </tr>
              ))}
            </DataTable>
          </AdminSection>
        </div>
      )}

      {tab === "media" && (
        <AdminSection
          title="Product media"
          description="Approved imagery attached to this product. Upload and approval happen in the media studio."
          actions={<Link href="/admin/media" className="text-sm text-primary hover:underline">Open media studio →</Link>}
        >
          <DataTable head={["Kind", "Alt text", "Source", "Approval", "Bucket/path", "Added"]} empty="No media attached.">
            {data.media.map((m) => (
              <tr key={m.id}>
                <Td>{m.kind}</Td>
                <Td className="max-w-56 truncate">{m.alt_text ?? "—"}</Td>
                <Td>{m.source}</Td>
                <Td><StatusBadge status={String(m.approval_status ?? "unknown")} /></Td>
                <Td className="max-w-48 truncate font-mono text-xs text-charcoal/50">{m.storage_bucket}/{m.storage_path}</Td>
                <Td className="text-xs">{fmtDate(m.created_at)}</Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>
      )}

      {tab === "offers" && (
        <AdminSection
          title="Offers"
          description={canOffers ? "Merchant offers — offer_status changes go through the controlled function." : "Read-only — offers.manage required to edit."}
        >
          {canOffers && (
            <div className="mb-4">
              <OfferForm
                productId={product.id}
                variants={data.variants.map((v) => ({ id: v.id, label: v.name ?? v.sku ?? v.id.slice(0, 8) }))}
                merchants={merchants}
                programs={programs}
                markets={markets}
              />
            </div>
          )}
          <DataTable head={["Merchant", "Program", "Market", "Price", "Availability", "Status", "Verified", ""]} empty="No offers yet.">
            {data.offers.map((o) => {
              const merchant = o.merchants as unknown as { name: string } | null;
              const program = o.affiliate_programs as unknown as { name: string } | null;
              const market = o.markets as unknown as { code: string } | null;
              return (
                <tr key={o.id}>
                  <Td>{merchant?.name ?? "—"}</Td>
                  <Td>{program?.name ?? "—"}</Td>
                  <Td>{market?.code ?? "—"}</Td>
                  <Td>{money(o.price_amount_minor, o.price_currency)}</Td>
                  <Td><StatusBadge status={o.availability} /></Td>
                  <Td>
                    {canOffers ? (
                      <OfferStatusForm offerId={o.id} productId={product.id} current={o.offer_status} />
                    ) : (
                      <StatusBadge status={o.offer_status} />
                    )}
                  </Td>
                  <Td className="text-xs">{fmtDate(o.last_verified_at)}</Td>
                  <Td className="w-28">
                    {canOffers && (
                      <div className="flex items-center gap-2">
                        <details className="relative">
                          <summary className="cursor-pointer text-xs text-primary hover:underline">Edit</summary>
                          <div className="absolute right-0 top-6 z-10 w-[36rem] max-w-[90vw] rounded-xl border border-border bg-white p-3 shadow-popover">
                            <OfferForm
                              productId={product.id}
                              variants={data.variants.map((v) => ({ id: v.id, label: v.name ?? v.sku ?? v.id.slice(0, 8) }))}
                              merchants={merchants}
                              programs={programs}
                              markets={markets}
                              offer={o}
                            />
                          </div>
                        </details>
                        <DeleteOfferButton id={o.id} productId={product.id} />
                      </div>
                    )}
                  </Td>
                </tr>
              );
            })}
          </DataTable>
          {data.offers.length > 0 && canOffers && (
            <p className="mt-3 text-xs text-charcoal/50">
              Inline edit opens the same form pre-filled — use the add form above for new offers.
            </p>
          )}
        </AdminSection>
      )}

      {tab === "research" && (
        <div className="space-y-6">
          <AdminSection title="Research tasks" description="Tasks linked to this product.">
            <DataTable head={["Type", "Status", "Priority", "Due", "Outcome"]} empty="No research tasks.">
              {data.tasks.map((t) => (
                <tr key={t.id}>
                  <Td className="font-mono text-xs">{t.task_type}</Td>
                  <Td><StatusBadge status={t.status} /></Td>
                  <Td>{t.priority}</Td>
                  <Td className="text-xs">{fmtDate(t.due_at)}</Td>
                  <Td className="max-w-56 truncate text-xs">{t.outcome ?? "—"}</Td>
                </tr>
              ))}
            </DataTable>
          </AdminSection>
          <AdminSection title="Claims" description="Factual claims with review state.">
            <DataTable head={["Claim", "Category", "Status", "Confidence", "Reviewed"]} empty="No claims.">
              {data.claims.map((c) => (
                <tr key={c.id}>
                  <Td className="max-w-96">{c.claim_text}</Td>
                  <Td className="text-xs">{c.claim_category}</Td>
                  <Td><StatusBadge status={c.claim_status} /></Td>
                  <Td>{c.confidence ?? "—"}</Td>
                  <Td className="text-xs">{fmtDate(c.reviewed_at)}</Td>
                </tr>
              ))}
            </DataTable>
          </AdminSection>
          <AdminSection title="Evidence" description="Collected evidence items.">
            <DataTable head={["Type", "Reliability", "Collected", "Notes", "Source"]} empty="No evidence items.">
              {data.evidence.map((e) => {
                const src = e.source_documents as unknown as { title: string } | { title: string }[] | null;
                const title = Array.isArray(src) ? src[0]?.title : src?.title;
                return (
                  <tr key={e.id}>
                    <Td className="text-xs">{e.evidence_type}</Td>
                    <Td><StatusBadge status={e.reliability_class} /></Td>
                    <Td className="text-xs">{fmtDate(e.collected_at)}</Td>
                    <Td className="max-w-56 truncate text-xs">{e.notes ?? "—"}</Td>
                    <Td className="max-w-48 truncate text-xs">{title ?? "—"}</Td>
                  </tr>
                );
              })}
            </DataTable>
          </AdminSection>
        </div>
      )}

      {tab === "safety" && (
        <div className="space-y-6">
          <AdminSection title="Safety review status" description="Requires safety.review permission.">
            {canSafety ? (
              <StatusActionForm
                action={setSafetyStatusEditor}
                productId={product.id}
                fieldName="Safety status"
                options={SAFETY_OPTIONS}
                current={product.safety_review_status}
                submitLabel="Set safety status"
              />
            ) : (
              <p className="text-sm text-charcoal/60">Current: <StatusBadge status={product.safety_review_status} /></p>
            )}
          </AdminSection>
          <AdminSection title="Safety flags" description="Open critical flags suppress public exposure.">
            <DataTable head={["Concern", "Severity", "Verification", "Resolution", "Title", "Raised"]} empty="No safety flags.">
              {data.flags.map((f) => (
                <tr key={f.id}>
                  <Td className="text-xs">{f.concern_type}</Td>
                  <Td><StatusBadge status={f.severity} /></Td>
                  <Td><StatusBadge status={f.verification_status} /></Td>
                  <Td><StatusBadge status={f.resolution_status} /></Td>
                  <Td className="max-w-64">{f.title}</Td>
                  <Td className="text-xs">{fmtDate(f.created_at)}</Td>
                </tr>
              ))}
            </DataTable>
          </AdminSection>
          <AdminSection title="Safety reviews" description="Completed human safety reviews.">
            <DataTable head={["Reviewer", "Humane training", "Status", "Reviewed"]} empty="No reviews yet.">
              {data.reviews.map((r) => (
                <tr key={r.id}>
                  <Td className="font-mono text-xs">{r.reviewer_id?.slice(0, 8) ?? "—"}</Td>
                  <Td>{r.humane_training_evaluated ? "evaluated" : "—"}</Td>
                  <Td><StatusBadge status={r.overall_status} /></Td>
                  <Td className="text-xs">{fmtDateTime(r.reviewed_at)}</Td>
                </tr>
              ))}
            </DataTable>
          </AdminSection>
        </div>
      )}

      {tab === "editorial" && (
        <div className="space-y-6">
          <AdminSection title="Editorial status" description="published/archived transitions go through the publication gate.">
            {canWrite ? (
              <StatusActionForm
                action={setEditorialStatusEditor}
                productId={product.id}
                fieldName="Editorial status"
                options={EDITORIAL_OPTIONS}
                current={product.editorial_status}
                submitLabel="Set editorial status"
              />
            ) : (
              <p className="text-sm text-charcoal/60">Current: <StatusBadge status={product.editorial_status} /></p>
            )}
          </AdminSection>
          <AdminSection title="Assessments" description="Editorial assessment records.">
            <DataTable head={["Status", "Score", "Evidence sufficient", "Assessed", "Notes"]} empty="No assessments.">
              {data.assessments.map((a) => (
                <tr key={a.id}>
                  <Td><StatusBadge status={a.status} /></Td>
                  <Td>{a.overall_score ?? "—"}</Td>
                  <Td>{a.evidence_sufficient ? "yes" : "no"}</Td>
                  <Td className="text-xs">{fmtDate(a.assessed_at)}</Td>
                  <Td className="max-w-64 truncate text-xs">{a.notes ?? "—"}</Td>
                </tr>
              ))}
            </DataTable>
          </AdminSection>
          <AdminSection title="Linked content" description="Editorial content versions referencing this product.">
            <DataTable head={["Title", "Kind", "Role"]} empty="No linked content.">
              {data.contentLinks.map((c) => {
                const v = c.content_versions as unknown as { content_items?: { title: string; slug: string; kind: string } | { title: string; slug: string; kind: string }[] } | null;
                const item = Array.isArray(v?.content_items) ? v?.content_items[0] : v?.content_items;
                return (
                  <tr key={c.content_version_id}>
                    <Td>{item?.title ?? c.content_version_id.slice(0, 8)}</Td>
                    <Td className="text-xs">{item?.kind ?? "—"}</Td>
                    <Td className="text-xs">{c.role}</Td>
                  </tr>
                );
              })}
            </DataTable>
          </AdminSection>
        </div>
      )}

      {tab === "seo" && (
        <AdminSection title="SEO preview" description="Derived from catalogue fields — no separate SEO fields exist in the schema yet.">
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase text-charcoal/50">Title tag</dt>
              <dd className="mt-0.5">{product.name} | Milo&apos;s Pet World</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase text-charcoal/50">Meta description</dt>
              <dd className="mt-0.5">{product.short_description ?? product.summary ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase text-charcoal/50">Canonical path</dt>
              <dd className="mt-0.5 font-mono text-xs">/products/{product.slug}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase text-charcoal/50">Indexing</dt>
              <dd className="mt-0.5">
                {product.editorial_status === "published" && product.lifecycle_status === "active"
                  ? "Eligible once safety-cleared"
                  : "Not indexable — product is not published"}
              </dd>
            </div>
          </dl>
        </AdminSection>
      )}

      {tab === "activity" && (
        <div className="space-y-6">
          <AdminSection title="Internal notes" description="Staff-only notes — never public.">
            {canWrite && <div className="mb-4"><NoteForm productId={product.id} /></div>}
            <ul className="space-y-3">
              {data.notes.map((n) => (
                <li key={n.id} className="rounded-lg border border-border p-3 text-sm">
                  <p className="whitespace-pre-wrap text-charcoal/80">{n.body}</p>
                  <p className="mt-1 text-xs text-charcoal/40">
                    {n.author_id ? `user ${n.author_id.slice(0, 8)}` : "system"} · {fmtDateTime(n.created_at)}
                  </p>
                </li>
              ))}
              {data.notes.length === 0 && <li className="text-sm text-charcoal/50">No notes yet.</li>}
            </ul>
          </AdminSection>
          <AdminSection title="Audit history" description="Recorded administrative operations on this product.">
            <DataTable head={["Operation", "Actor", "Changes", "When"]} empty="No audit events.">
              {data.audit.map((a) => (
                <tr key={a.id}>
                  <Td className="font-mono text-xs">{a.operation}</Td>
                  <Td className="text-xs">{a.actor_label ?? "—"}</Td>
                  <Td className="max-w-72 truncate font-mono text-xs text-charcoal/50">{a.changes ? JSON.stringify(a.changes) : "—"}</Td>
                  <Td className="whitespace-nowrap text-xs">{fmtDateTime(a.created_at)}</Td>
                </tr>
              ))}
            </DataTable>
          </AdminSection>
        </div>
      )}
    </div>
  );
}

// Local bindings so server components can pass server actions to client forms.
const setLifecycleEditor = setLifecycleAction;
const setEditorialStatusEditor = setEditorialStatusAction;
const setSafetyStatusEditor = setSafetyStatusAction;
