"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { TaxonomyActionState } from "./actions";
import {
  deleteCategoryAction,
  saveBrandAction,
  saveCategoryAction,
  saveNeedAction,
  setCategoryActiveAction,
  setNeedActiveAction,
} from "./actions";

const initial: TaxonomyActionState = {};
const inputCls =
  "h-9 w-full rounded-[var(--radius-control)] border border-border bg-white px-3 text-sm text-charcoal focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20";

function Err({ state }: { state: TaxonomyActionState }) {
  if (!state.error && !state.message) return null;
  return (
    <>
      {state.error && <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700">{state.error}</p>}
      {state.message && <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-700">{state.message}</p>}
    </>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <label className="mb-1 block text-xs font-medium text-charcoal/70">{children}</label>;
}

// ------------------------------------------------------------------
// Category form — create / edit via <details> disclosure
// ------------------------------------------------------------------
export function CategoryForm({
  category,
  categories,
  petTypes,
}: {
  category?: {
    id: string; name: string; slug: string; description: string | null;
    parent_id: string | null; pet_type_id: string | null;
    sort_order: number; is_active: boolean; image_url: string | null;
  };
  categories: { id: string; name: string }[];
  petTypes: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(saveCategoryAction, initial);
  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-3">
      <input type="hidden" name="id" value={category?.id ?? ""} />
      {category && <input type="hidden" name="__edit" value="1" />}
      <Err state={state} />
      <div><Label>Name</Label><Input name="name" required defaultValue={category?.name} maxLength={120} /></div>
      <div><Label>Slug</Label><Input name="slug" required defaultValue={category?.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={120} /></div>
      <div><Label>Sort order</Label><Input name="sort_order" type="number" min={0} defaultValue={category?.sort_order ?? 0} /></div>
      <div className="sm:col-span-2"><Label>Description</Label><Input name="description" defaultValue={category?.description ?? ""} maxLength={2000} /></div>
      <div><Label>Parent</Label>
        <Select name="parent_id" defaultValue={category?.parent_id ?? ""}>
          <option value="">— Top level —</option>
          {categories.filter((c) => c.id !== category?.id).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
      </div>
      <div><Label>Pet type</Label>
        <Select name="pet_type_id" defaultValue={category?.pet_type_id ?? ""}>
          <option value="">—</option>
          {petTypes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      </div>
      <div><Label>Image URL</Label><Input name="image_url" type="url" defaultValue={category?.image_url ?? ""} /></div>
      <label className="flex items-center gap-2 self-end text-sm">
        <input type="checkbox" name="is_active" defaultChecked={category?.is_active ?? true} className="h-4 w-4 rounded border-border text-primary" />
        Active
      </label>
      <div className="sm:col-span-3">
        <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "…" : category ? "Save category" : "Add category"}</Button>
      </div>
    </form>
  );
}

export function CategoryRowActions({
  category,
  categories,
  petTypes,
  productCount,
}: {
  category: Parameters<typeof CategoryForm>[0]["category"] & { id: string };
  categories: { id: string; name: string }[];
  petTypes: { id: string; name: string }[];
  productCount: number;
}) {
  const [activeState, activeAction, activePending] = useActionState(setCategoryActiveAction, initial);
  const [delState, delAction, delPending] = useActionState(deleteCategoryAction, initial);
  return (
    <div className="space-y-2">
      <details>
        <summary className="cursor-pointer text-xs text-primary hover:underline">Edit</summary>
        <div className="mt-2">
          <CategoryForm category={category} categories={categories} petTypes={petTypes} />
        </div>
      </details>
      <form action={activeAction} className="flex items-center gap-2">
        <input type="hidden" name="id" value={category.id} />
        <input type="hidden" name="is_active" value={category.is_active ? "false" : "true"} />
        <button type="submit" disabled={activePending} className="text-xs text-charcoal/60 hover:underline">
          {category.is_active ? "Deactivate" : "Activate"}
        </button>
      </form>
      {productCount === 0 ? (
        <form action={delAction}>
          <input type="hidden" name="id" value={category.id} />
          <button type="submit" disabled={delPending} className="text-xs text-red-600 hover:underline">
            {delPending ? "…" : "Delete"}
          </button>
        </form>
      ) : (
        <span className="text-xs text-charcoal/40">{productCount} product{productCount === 1 ? "" : "s"} — deactivate instead</span>
      )}
      <Err state={activeState} />
      <Err state={delState} />
    </div>
  );
}

// ------------------------------------------------------------------
// Brand form
// ------------------------------------------------------------------
export function BrandForm({
  brand,
  markets,
  selectedMarketIds = [],
}: {
  brand?: {
    id: string; name: string; slug: string; description: string | null;
    official_url: string | null; logo_url: string | null;
  };
  markets: { id: string; code: string; name: string; is_active: boolean }[];
  selectedMarketIds?: string[];
}) {
  const [state, formAction, pending] = useActionState(saveBrandAction, initial);
  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="id" value={brand?.id ?? ""} />
      <Err state={state} />
      <div><Label>Name</Label><Input name="name" required defaultValue={brand?.name} maxLength={160} /></div>
      <div><Label>Slug</Label><Input name="slug" required defaultValue={brand?.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={120} /></div>
      <div className="sm:col-span-2"><Label>Description</Label>
        <textarea name="description" rows={3} maxLength={4000} defaultValue={brand?.description ?? ""}
          className={inputCls + " h-auto py-2"} />
      </div>
      <div><Label>Official website</Label><Input name="official_url" type="url" defaultValue={brand?.official_url ?? ""} placeholder="https://…" /></div>
      <div><Label>Logo URL</Label><Input name="logo_url" type="url" defaultValue={brand?.logo_url ?? ""} /></div>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1 text-xs font-medium text-charcoal/70">Market associations</legend>
        <div className="flex flex-wrap gap-3">
          {markets.map((m) => (
            <label key={m.id} className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" name="market_ids" value={m.id} defaultChecked={selectedMarketIds.includes(m.id)} className="h-4 w-4 rounded border-border text-primary" />
              {m.code} — {m.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="sm:col-span-2">
        <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "…" : brand ? "Save brand" : "Add brand"}</Button>
      </div>
    </form>
  );
}

// ------------------------------------------------------------------
// Need form
// ------------------------------------------------------------------
export function NeedForm({
  need,
  categories,
  petTypes,
  selectedCategoryIds = [],
}: {
  need?: {
    id: string; name: string; slug: string; description: string | null;
    pet_type_id: string | null; sort_order: number; is_active: boolean;
  };
  categories: { id: string; name: string }[];
  petTypes: { id: string; name: string }[];
  selectedCategoryIds?: string[];
}) {
  const [state, formAction, pending] = useActionState(saveNeedAction, initial);
  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-3">
      <input type="hidden" name="id" value={need?.id ?? ""} />
      <Err state={state} />
      <div><Label>Name</Label><Input name="name" required defaultValue={need?.name} maxLength={160} /></div>
      <div><Label>Slug</Label><Input name="slug" required defaultValue={need?.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={120} /></div>
      <div><Label>Sort order</Label><Input name="sort_order" type="number" min={0} defaultValue={need?.sort_order ?? 0} /></div>
      <div className="sm:col-span-3"><Label>Description</Label>
        <textarea name="description" rows={2} maxLength={2000} defaultValue={need?.description ?? ""}
          className={inputCls + " h-auto py-2"} />
      </div>
      <div><Label>Pet type</Label>
        <Select name="pet_type_id" defaultValue={need?.pet_type_id ?? ""}>
          <option value="">—</option>
          {petTypes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      </div>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1 text-xs font-medium text-charcoal/70">Associated categories</legend>
        <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto rounded-lg border border-border p-2">
          {categories.map((c) => (
            <label key={c.id} className="flex items-center gap-1 text-sm">
              <input type="checkbox" name="category_ids" value={c.id} defaultChecked={selectedCategoryIds.includes(c.id)} className="h-4 w-4 rounded border-border text-primary" />
              {c.name}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-2 self-end text-sm">
        <input type="checkbox" name="is_active" defaultChecked={need?.is_active ?? true} className="h-4 w-4 rounded border-border text-primary" />
        Active
      </label>
      <div className="sm:col-span-3">
        <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "…" : need ? "Save need" : "Add need"}</Button>
      </div>
    </form>
  );
}

export function NeedRowActions({
  need,
  categories,
  petTypes,
  productCount,
  selectedCategoryIds = [],
}: {
  need: Parameters<typeof NeedForm>[0]["need"] & { id: string };
  categories: { id: string; name: string }[];
  petTypes: { id: string; name: string }[];
  productCount: number;
  selectedCategoryIds?: string[];
}) {
  const [activeState, activeAction, activePending] = useActionState(setNeedActiveAction, initial);
  return (
    <div className="space-y-2">
      <details>
        <summary className="cursor-pointer text-xs text-primary hover:underline">Edit</summary>
        <div className="mt-2"><NeedForm need={need} categories={categories} petTypes={petTypes} selectedCategoryIds={selectedCategoryIds} /></div>
      </details>
      <form action={activeAction} className="flex items-center gap-2">
        <input type="hidden" name="id" value={need.id} />
        <input type="hidden" name="is_active" value={need.is_active ? "false" : "true"} />
        <button type="submit" disabled={activePending} className="text-xs text-charcoal/60 hover:underline">
          {need.is_active ? "Deactivate" : "Activate"}
        </button>
      </form>
      {productCount > 0 && (
        <span className="text-xs text-charcoal/40">{productCount} product{productCount === 1 ? "" : "s"} use this need</span>
      )}
      <Err state={activeState} />
    </div>
  );
}
