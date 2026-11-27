"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { ProductActionState } from "../actions";
import {
  addIdentifierAction,
  addNoteAction,
  archiveProductAction,
  deleteAttributeValueAction,
  deleteFeatureAction,
  deleteIdentifierAction,
  deleteOfferAction,
  deleteSpecAction,
  deleteVariantAction,
  publishProductAction,
  saveAttributeValueAction,
  saveFeatureAction,
  saveOfferAction,
  saveSpecAction,
  saveVariantAction,
  setOfferStatusAction,
  updateProductTaxonomyAction,
} from "../actions";

const initial: ProductActionState = {};

function Err({ state }: { state: ProductActionState }) {
  if (!state.error && !state.message) return null;
  return (
    <>
      {state.error && (
        <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700">
          {state.error}
        </p>
      )}
      {state.message && (
        <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-700">
          {state.message}
        </p>
      )}
    </>
  );
}

const inputCls =
  "h-9 w-full rounded-[var(--radius-control)] border border-border bg-white px-3 text-sm text-charcoal focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20";

function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium text-charcoal/70">
      {children}
    </label>
  );
}

// ------------------------------------------------------------------
// Generic controlled-status action (lifecycle / editorial / safety)
// ------------------------------------------------------------------
export function StatusActionForm({
  action,
  productId,
  fieldName,
  options,
  current,
  submitLabel,
}: {
  action: (prev: ProductActionState, fd: FormData) => Promise<ProductActionState>;
  productId: string;
  fieldName: string;
  options: { value: string; label: string }[];
  current: string;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, initial);
  return (
    <form
      action={formAction}
      className="flex flex-wrap items-end gap-2"
      onSubmit={undefined}
    >
      <input type="hidden" name="product_id" value={productId} />
      <div>
        <Label>{fieldName}</Label>
        <Select name="status" defaultValue={current} className="w-44">
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </Select>
      </div>
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? "…" : submitLabel}
      </Button>
      <Err state={state} />
    </form>
  );
}

export function PublishButton({ productId }: { productId: string }) {
  const [state, formAction, pending] = useActionState(publishProductAction, initial);
  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="product_id" value={productId} />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Publishing…" : "Publish product"}
      </Button>
      <Err state={state} />
    </form>
  );
}

export function ArchiveButton({ productId }: { productId: string }) {
  const [state, formAction, pending] = useActionState(archiveProductAction, initial);
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="product_id" value={productId} />
      <div>
        <Label htmlFor="archive-reason">Archive reason (optional)</Label>
        <Input id="archive-reason" name="reason" className="w-56" maxLength={500} />
      </div>
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? "…" : "Archive product"}
      </Button>
      <Err state={state} />
    </form>
  );
}

// ------------------------------------------------------------------
// Tab 2 — categories & needs
// ------------------------------------------------------------------
export function TaxonomyForm({
  productId,
  categories,
  needs,
  primaryId,
  additionalIds,
  needIds,
}: {
  productId: string;
  categories: { id: string; name: string }[];
  needs: { id: string; name: string }[];
  primaryId: string;
  additionalIds: string[];
  needIds: string[];
}) {
  const [state, formAction, pending] = useActionState(updateProductTaxonomyAction, initial);
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="product_id" value={productId} />
      <Err state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Primary category</Label>
          <Select name="primary_category_id" defaultValue={primaryId} required>
            <option value="">— Select —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </div>
        <fieldset>
          <legend className="mb-1 text-xs font-medium text-charcoal/70">Additional categories</legend>
          <div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-border p-2">
            {categories
              .filter((c) => c.id !== primaryId)
              .map((c) => (
                <label key={c.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="additional_category_ids"
                    value={c.id}
                    defaultChecked={additionalIds.includes(c.id)}
                    className="h-4 w-4 rounded border-border text-primary"
                  />
                  {c.name}
                </label>
              ))}
          </div>
        </fieldset>
      </div>
      <fieldset>
        <legend className="mb-1 text-xs font-medium text-charcoal/70">Customer needs</legend>
        <div className="grid max-h-40 gap-1 overflow-y-auto rounded-lg border border-border p-2 sm:grid-cols-2">
          {needs.map((n) => (
            <label key={n.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="customer_need_ids"
                value={n.id}
                defaultChecked={needIds.includes(n.id)}
                className="h-4 w-4 rounded border-border text-primary"
              />
              {n.name}
            </label>
          ))}
        </div>
      </fieldset>
      <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : "Save categories & needs"}</Button>
    </form>
  );
}

// ------------------------------------------------------------------
// Tab 5 — identifiers
// ------------------------------------------------------------------
export function IdentifierForm({ productId, variants }: { productId: string; variants: { id: string; name: string | null; sku: string | null }[] }) {
  const [state, formAction, pending] = useActionState(addIdentifierAction, initial);
  return (
    <form action={formAction} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-6">
      <input type="hidden" name="product_id" value={productId} />
      <Err state={state} />
      <div className="sm:col-span-2">
        <Label>Type</Label>
        <Select name="identifier_type" defaultValue="mpn">
          {["gtin", "upc", "ean", "asin", "mpn", "merchant_sku", "other"].map((t) => (
            <option key={t} value={t}>{t.toUpperCase()}</option>
          ))}
        </Select>
      </div>
      <div className="sm:col-span-2">
        <Label>Value</Label>
        <Input name="value" required maxLength={120} />
      </div>
      <div>
        <Label>Issuer</Label>
        <Input name="issuer" maxLength={120} placeholder="e.g. amazon" />
      </div>
      <div>
        <Label>Variant</Label>
        <Select name="variant_id" defaultValue="">
          <option value="">— Product-level —</option>
          {variants.map((v) => (
            <option key={v.id} value={v.id}>{v.name ?? v.sku ?? v.id.slice(0, 8)}</option>
          ))}
        </Select>
      </div>
      <label className="flex items-center gap-2 text-sm sm:col-span-5">
        <input type="checkbox" name="is_verified" className="h-4 w-4 rounded border-border text-primary" />
        Verified identifier
      </label>
      <div className="sm:col-span-6">
        <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "…" : "Add identifier"}</Button>
      </div>
    </form>
  );
}

export function DeleteIdentifierButton({ id, productId }: { id: string; productId: string }) {
  return (
    <form action={deleteIdentifierAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="product_id" value={productId} />
      <button type="submit" className="text-xs text-red-600 hover:underline">Delete</button>
    </form>
  );
}

// ------------------------------------------------------------------
// Tab 5 — variants
// ------------------------------------------------------------------
export function VariantForm({
  productId,
  variant,
}: {
  productId: string;
  variant?: {
    id: string; sku: string | null; name: string | null; size_label: string | null;
    color_label: string | null; material_label: string | null; model_label: string | null;
    pack_quantity: number | null; status: string; sort_order: number;
  };
}) {
  const [state, formAction, pending] = useActionState(saveVariantAction, initial);
  return (
    <form action={formAction} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-4">
      <input type="hidden" name="product_id" value={productId} />
      {variant && <input type="hidden" name="id" value={variant.id} />}
      <Err state={state} />
      <div><Label>SKU</Label><Input name="sku" defaultValue={variant?.sku ?? ""} maxLength={120} /></div>
      <div><Label>Name</Label><Input name="name" defaultValue={variant?.name ?? ""} maxLength={200} /></div>
      <div><Label>Size</Label><Input name="size_label" defaultValue={variant?.size_label ?? ""} maxLength={120} /></div>
      <div><Label>Color</Label><Input name="color_label" defaultValue={variant?.color_label ?? ""} maxLength={120} /></div>
      <div><Label>Material</Label><Input name="material_label" defaultValue={variant?.material_label ?? ""} maxLength={120} /></div>
      <div><Label>Model</Label><Input name="model_label" defaultValue={variant?.model_label ?? ""} maxLength={120} /></div>
      <div><Label>Pack qty</Label><Input name="pack_quantity" type="number" min={1} defaultValue={variant?.pack_quantity ?? ""} /></div>
      <div><Label>Status</Label>
        <Select name="status" defaultValue={variant?.status ?? "active"}>
          <option value="active">active</option>
          <option value="archived">archived</option>
        </Select>
      </div>
      <div className="flex items-end gap-2 sm:col-span-4">
        <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "…" : variant ? "Save variant" : "Add variant"}</Button>
      </div>
    </form>
  );
}

export function DeleteVariantButton({ id, productId }: { id: string; productId: string }) {
  return (
    <form action={deleteVariantAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="product_id" value={productId} />
      <button type="submit" className="text-xs text-red-600 hover:underline">Delete</button>
    </form>
  );
}

// ------------------------------------------------------------------
// Tab 3 — features
// ------------------------------------------------------------------
export function FeatureForm({
  productId,
  feature,
}: {
  productId: string;
  feature?: {
    id: string; feature_key: string; value_type: string;
    value_boolean: boolean | null; value_text: string | null;
    value_number: number | null; value_enum: string | null;
  };
}) {
  const [state, formAction, pending] = useActionState(saveFeatureAction, initial);
  const vt = feature?.value_type ?? "text";
  return (
    <form action={formAction} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-5">
      <input type="hidden" name="product_id" value={productId} />
      {feature && <input type="hidden" name="id" value={feature.id} />}
      <Err state={state} />
      <div><Label>Key</Label><Input name="feature_key" defaultValue={feature?.feature_key} required pattern="[a-z0-9_.\-]+" /></div>
      <div><Label>Type</Label>
        <Select name="value_type" defaultValue={vt}>
          {["boolean", "enum", "text", "number"].map((t) => <option key={t} value={t}>{t}</option>)}
        </Select>
      </div>
      <div><Label>Text / enum</Label><Input name="value_text" defaultValue={feature?.value_text ?? ""} /></div>
      <div><Label>Number</Label><Input name="value_number" type="number" step="any" defaultValue={feature?.value_number ?? ""} /></div>
      <div className="flex items-end gap-3">
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" name="value_boolean" defaultChecked={feature?.value_boolean ?? false} className="h-4 w-4" /> bool</label>
        <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "…" : feature ? "Save" : "Add"}</Button>
      </div>
    </form>
  );
}

export function DeleteFeatureButton({ id, productId }: { id: string; productId: string }) {
  return (
    <form action={deleteFeatureAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="product_id" value={productId} />
      <button type="submit" className="text-xs text-red-600 hover:underline">Delete</button>
    </form>
  );
}

// ------------------------------------------------------------------
// Tab 3 — specifications
// ------------------------------------------------------------------
export function SpecForm({
  productId,
  spec,
}: {
  productId: string;
  spec?: {
    id: string; attribute_key: string; value_status: string;
    value_text: string | null; value_number: number | null;
    value_boolean: boolean | null; value_enum: string | null;
    unit: string | null; source_note: string | null;
  };
}) {
  const [state, formAction, pending] = useActionState(saveSpecAction, initial);
  return (
    <form action={formAction} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-4">
      <input type="hidden" name="product_id" value={productId} />
      {spec && <input type="hidden" name="id" value={spec.id} />}
      <Err state={state} />
      <div><Label>Attribute key</Label><Input name="attribute_key" defaultValue={spec?.attribute_key} required maxLength={120} /></div>
      <div><Label>Status</Label>
        <Select name="value_status" defaultValue={spec?.value_status ?? "unknown"}>
          {["unknown", "not_applicable", "verified"].map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </Select>
      </div>
      <div><Label>Value (text)</Label><Input name="value_text" defaultValue={spec?.value_text ?? ""} /></div>
      <div><Label>Value (number)</Label><Input name="value_number" type="number" step="any" defaultValue={spec?.value_number ?? ""} /></div>
      <div><Label>Unit</Label><Input name="unit" defaultValue={spec?.unit ?? ""} maxLength={40} /></div>
      <div><Label>Source note</Label><Input name="source_note" defaultValue={spec?.source_note ?? ""} maxLength={1000} /></div>
      <div className="flex items-end gap-3 sm:col-span-4">
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" name="value_boolean" value="true" defaultChecked={spec?.value_boolean ?? false} className="h-4 w-4" /> boolean true</label>
        <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "…" : spec ? "Save" : "Add"}</Button>
      </div>
    </form>
  );
}

export function DeleteSpecButton({ id, productId }: { id: string; productId: string }) {
  return (
    <form action={deleteSpecAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="product_id" value={productId} />
      <button type="submit" className="text-xs text-red-600 hover:underline">Delete</button>
    </form>
  );
}

// ------------------------------------------------------------------
// Tab 4 — attribute values
// ------------------------------------------------------------------
export function AttributeValueForm({
  productId,
  attributes,
  value,
}: {
  productId: string;
  attributes: { id: string; key: string; name: string; data_type: string; enum_options: unknown }[];
  value?: {
    id: string; attribute_id: string; value_status: string;
    value_text: string | null; value_number: number | null;
    value_boolean: boolean | null; value_enum: string | null; source_note: string | null;
  };
}) {
  const [state, formAction, pending] = useActionState(saveAttributeValueAction, initial);
  return (
    <form action={formAction} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-4">
      <input type="hidden" name="product_id" value={productId} />
      {value && <input type="hidden" name="id" value={value.id} />}
      <Err state={state} />
      <div><Label>Attribute</Label>
        <Select name="attribute_id" defaultValue={value?.attribute_id ?? ""} required>
          <option value="">— Select —</option>
          {attributes.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.key})</option>)}
        </Select>
      </div>
      <div><Label>Status</Label>
        <Select name="value_status" defaultValue={value?.value_status ?? "unknown"}>
          {["unknown", "not_applicable", "verified"].map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </Select>
      </div>
      <div><Label>Text value</Label><Input name="value_text" defaultValue={value?.value_text ?? ""} /></div>
      <div><Label>Number value</Label><Input name="value_number" type="number" step="any" defaultValue={value?.value_number ?? ""} /></div>
      <div><Label>Boolean</Label>
        <Select name="value_boolean" defaultValue={value?.value_boolean === null || value?.value_boolean === undefined ? "" : String(value.value_boolean)}>
          <option value="">—</option>
          <option value="true">true</option>
          <option value="false">false</option>
        </Select>
      </div>
      <div><Label>Enum value</Label><Input name="value_enum" defaultValue={value?.value_enum ?? ""} /></div>
      <div><Label>Source note</Label><Input name="source_note" defaultValue={value?.source_note ?? ""} maxLength={1000} /></div>
      <div className="flex items-end">
        <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "…" : value ? "Save" : "Add"}</Button>
      </div>
    </form>
  );
}

export function DeleteAttributeValueButton({ id, productId }: { id: string; productId: string }) {
  return (
    <form action={deleteAttributeValueAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="product_id" value={productId} />
      <button type="submit" className="text-xs text-red-600 hover:underline">Delete</button>
    </form>
  );
}

// ------------------------------------------------------------------
// Tab 7 — offers
// ------------------------------------------------------------------
export function OfferForm({
  productId,
  variants,
  merchants,
  programs,
  markets,
  offer,
}: {
  productId: string;
  variants: { id: string; label: string }[];
  merchants: { id: string; name: string }[];
  programs: { id: string; name: string }[];
  markets: { id: string; code: string; name: string }[];
  offer?: {
    id: string; variant_id: string | null; merchant_id: string | null;
    program_id: string | null; market_id: string | null;
    price_amount_minor: number | null; price_currency: string;
    price_display_eligibility: string; availability: string;
    affiliate_url: string | null; deep_link_url: string | null;
    last_verified_at: string | null; expires_at: string | null;
    is_affiliate_eligible: boolean; verification_source: string | null;
  };
}) {
  const [state, formAction, pending] = useActionState(saveOfferAction, initial);
  return (
    <form action={formAction} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-4">
      <input type="hidden" name="product_id" value={productId} />
      {offer && <input type="hidden" name="id" value={offer.id} />}
      <Err state={state} />
      <div><Label>Merchant</Label>
        <Select name="merchant_id" defaultValue={offer?.merchant_id ?? ""}>
          <option value="">—</option>
          {merchants.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </Select>
      </div>
      <div><Label>Program</Label>
        <Select name="program_id" defaultValue={offer?.program_id ?? ""}>
          <option value="">—</option>
          {programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      </div>
      <div><Label>Market</Label>
        <Select name="market_id" defaultValue={offer?.market_id ?? ""}>
          <option value="">—</option>
          {markets.map((m) => <option key={m.id} value={m.id}>{m.code} — {m.name}</option>)}
        </Select>
      </div>
      <div><Label>Variant</Label>
        <Select name="variant_id" defaultValue={offer?.variant_id ?? ""}>
          <option value="">— Product-level —</option>
          {variants.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
        </Select>
      </div>
      <div><Label>Price (minor units)</Label><Input name="price_amount_minor" type="number" min={0} defaultValue={offer?.price_amount_minor ?? ""} /></div>
      <div><Label>Currency</Label><Input name="price_currency" defaultValue={offer?.price_currency ?? "USD"} maxLength={3} /></div>
      <div><Label>Price display</Label>
        <Select name="price_display_eligibility" defaultValue={offer?.price_display_eligibility ?? "unknown"}>
          {["allowed", "prohibited", "conditional", "unknown"].map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      </div>
      <div><Label>Availability</Label>
        <Select name="availability" defaultValue={offer?.availability ?? "unknown"}>
          {["in_stock", "out_of_stock", "unknown", "discontinued"].map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </Select>
      </div>
      <div className="sm:col-span-2"><Label>Affiliate URL</Label><Input name="affiliate_url" type="url" defaultValue={offer?.affiliate_url ?? ""} /></div>
      <div className="sm:col-span-2"><Label>Deep link URL</Label><Input name="deep_link_url" type="url" defaultValue={offer?.deep_link_url ?? ""} /></div>
      <div><Label>Last verified</Label><Input name="last_verified_at" type="date" defaultValue={offer?.last_verified_at?.slice(0, 10) ?? ""} /></div>
      <div><Label>Expires</Label><Input name="expires_at" type="date" defaultValue={offer?.expires_at?.slice(0, 10) ?? ""} /></div>
      <div><Label>Verification source</Label><Input name="verification_source" defaultValue={offer?.verification_source ?? ""} maxLength={200} /></div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_affiliate_eligible" defaultChecked={offer?.is_affiliate_eligible ?? false} className="h-4 w-4 rounded border-border text-primary" />
        Affiliate eligible
      </label>
      <div className="flex items-end sm:col-span-4">
        <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "…" : offer ? "Save offer" : "Add offer"}</Button>
      </div>
    </form>
  );
}

export function OfferStatusForm({ offerId, productId, current }: { offerId: string; productId: string; current: string }) {
  const [state, formAction, pending] = useActionState(setOfferStatusAction, initial);
  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="offer_id" value={offerId} />
      <input type="hidden" name="product_id" value={productId} />
      <Select name="status" defaultValue={current} className="w-32">
        {["draft", "active", "paused", "expired", "rejected"].map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </Select>
      <Button type="submit" size="sm" variant="ghost" disabled={pending}>Set</Button>
      <Err state={state} />
    </form>
  );
}

export function DeleteOfferButton({ id, productId }: { id: string; productId: string }) {
  return (
    <form action={deleteOfferAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="product_id" value={productId} />
      <button type="submit" className="text-xs text-red-600 hover:underline">Delete</button>
    </form>
  );
}

// ------------------------------------------------------------------
// Tab 12 — internal notes
// ------------------------------------------------------------------
export function NoteForm({ productId }: { productId: string }) {
  const [state, formAction, pending] = useActionState(addNoteAction, initial);
  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="product_id" value={productId} />
      <textarea
        name="body"
        required
        rows={3}
        maxLength={5000}
        placeholder="Add an internal note…"
        className={inputCls + " h-auto py-2"}
      />
      <Err state={state} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "…" : "Add note"}</Button>
    </form>
  );
}
