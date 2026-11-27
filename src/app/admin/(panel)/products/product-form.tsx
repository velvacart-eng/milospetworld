"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  createProductAction,
  updateProductAction,
  type ProductActionState,
} from "./actions";

export interface RefOption {
  id: string;
  name: string;
}

export interface ProductFormValues {
  id?: string;
  name: string;
  slug: string;
  product_type: string;
  brand_id: string;
  pet_type_id: string;
  short_description: string;
  summary: string;
  description: string;
  manufacturer_ref: string;
  official_url: string;
  is_digital_download: boolean;
  primary_category_id: string;
  additional_category_ids: string[];
  customer_need_ids: string[];
}

const initialState: ProductActionState = {};

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className="mt-1 text-xs text-red-600">{msg}</p>;
}

function MultiSelect({
  name,
  options,
  selected,
  label,
}: {
  name: string;
  options: RefOption[];
  selected: string[];
  label: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-charcoal">{label}</legend>
      <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-border p-2">
        {options.length === 0 && <p className="text-xs text-charcoal/50">None available.</p>}
        {options.map((o) => (
          <label key={o.id} className="flex items-center gap-2 text-sm text-charcoal/80">
            <input
              type="checkbox"
              name={name}
              value={o.id}
              defaultChecked={selected.includes(o.id)}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
            />
            {o.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ProductForm({
  mode,
  values,
  brands,
  categories,
  needs,
  petTypes,
}: {
  mode: "create" | "edit";
  values?: Partial<ProductFormValues>;
  brands: RefOption[];
  categories: (RefOption & { parent_id: string | null })[];
  needs: RefOption[];
  petTypes: RefOption[];
}) {
  const action = mode === "create" ? createProductAction : updateProductAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const v = values ?? {};

  return (
    <form action={formAction} className="space-y-5">
      {mode === "edit" && v.id && <input type="hidden" name="id" value={v.id} />}

      {state.error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.message && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {state.message}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-charcoal">
            Product name <span className="text-red-500">*</span>
          </label>
          <Input id="name" name="name" required defaultValue={v.name} maxLength={200} />
          <FieldError msg={state.fieldErrors?.name} />
        </div>
        <div>
          <label htmlFor="slug" className="mb-1.5 block text-sm font-medium text-charcoal">
            Slug <span className="text-red-500">*</span>
          </label>
          <Input id="slug" name="slug" required defaultValue={v.slug} maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" />
          <FieldError msg={state.fieldErrors?.slug} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="product_type" className="mb-1.5 block text-sm font-medium text-charcoal">
            Product type <span className="text-red-500">*</span>
          </label>
          <Select id="product_type" name="product_type" defaultValue={v.product_type ?? "physical"} required>
            <option value="physical">Physical</option>
            <option value="digital">Digital</option>
          </Select>
        </div>
        <div>
          <label htmlFor="brand_id" className="mb-1.5 block text-sm font-medium text-charcoal">Brand</label>
          <Select id="brand_id" name="brand_id" defaultValue={v.brand_id ?? ""}>
            <option value="">— None —</option>
            {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
        </div>
        <div>
          <label htmlFor="pet_type_id" className="mb-1.5 block text-sm font-medium text-charcoal">Pet type</label>
          <Select id="pet_type_id" name="pet_type_id" defaultValue={v.pet_type_id ?? ""}>
            <option value="">— None —</option>
            {petTypes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </div>
      </div>

      <div>
        <label htmlFor="short_description" className="mb-1.5 block text-sm font-medium text-charcoal">
          Short factual description
        </label>
        <Input id="short_description" name="short_description" defaultValue={v.short_description} maxLength={500} />
        <FieldError msg={state.fieldErrors?.short_description} />
      </div>

      <div>
        <label htmlFor="summary" className="mb-1.5 block text-sm font-medium text-charcoal">Summary</label>
        <textarea
          id="summary"
          name="summary"
          rows={3}
          maxLength={2000}
          defaultValue={v.summary}
          className="w-full rounded-[var(--radius-control)] border border-border bg-white px-3 py-2 text-sm text-charcoal focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
        />
      </div>

      <div>
        <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-charcoal">Description</label>
        <textarea
          id="description"
          name="description"
          rows={5}
          maxLength={20000}
          defaultValue={v.description}
          className="w-full rounded-[var(--radius-control)] border border-border bg-white px-3 py-2 text-sm text-charcoal focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="manufacturer_ref" className="mb-1.5 block text-sm font-medium text-charcoal">
            Manufacturer reference
          </label>
          <Input id="manufacturer_ref" name="manufacturer_ref" defaultValue={v.manufacturer_ref} maxLength={200} />
        </div>
        <div>
          <label htmlFor="official_url" className="mb-1.5 block text-sm font-medium text-charcoal">
            Official URL
          </label>
          <Input id="official_url" name="official_url" type="url" defaultValue={v.official_url} maxLength={2000} placeholder="https://…" />
          <FieldError msg={state.fieldErrors?.official_url} />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-charcoal">
        <input
          type="checkbox"
          name="is_digital_download"
          defaultChecked={v.is_digital_download ?? v.product_type === "digital"}
          className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
        />
        Digital download
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="primary_category_id" className="mb-1.5 block text-sm font-medium text-charcoal">
            Primary category
          </label>
          <Select id="primary_category_id" name="primary_category_id" defaultValue={v.primary_category_id ?? ""}>
            <option value="">— None —</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        <MultiSelect
          name="additional_category_ids"
          label="Additional categories"
          options={categories}
          selected={v.additional_category_ids ?? []}
        />
      </div>

      <MultiSelect
        name="customer_need_ids"
        label="Customer needs"
        options={needs}
        selected={v.customer_need_ids ?? []}
      />

      <div className="flex items-center gap-3 border-t border-border pt-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : mode === "create" ? "Create draft product" : "Save changes"}
        </Button>
        {mode === "create" && (
          <p className="text-xs text-charcoal/50">
            New products always start as drafts — they are never auto-published.
          </p>
        )}
      </div>
    </form>
  );
}
