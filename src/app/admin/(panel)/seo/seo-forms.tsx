"use client";

import { useActionState, useState } from "react";
import {
  updateContentSeoAction,
  updateProductSeoAction,
  type SeoActionState,
} from "./actions";

const initial: SeoActionState = {};

function Feedback({ state }: { state: SeoActionState }) {
  if (state.error) return <p className="mt-1 text-xs font-medium text-red-700">{state.error}</p>;
  if (state.message) return <p className="mt-1 text-xs font-medium text-emerald-700">{state.message}</p>;
  return null;
}

/** Inline editor for a content item's meta title + description (excerpt). */
export function ContentSeoForm({
  itemId,
  title,
  excerpt,
}: {
  itemId: string;
  title: string;
  excerpt: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(updateContentSeoAction, initial);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-xs font-semibold text-primary hover:underline">
        Edit meta
      </button>
    );
  }
  return (
    <form action={formAction} className="w-80 space-y-2 rounded-lg border border-border bg-soft-green/30 p-3 text-left">
      <input type="hidden" name="item_id" value={itemId} />
      <label className="block text-xs font-semibold text-charcoal/70">
        Meta title
        <input name="title" defaultValue={title} maxLength={120} className="mt-1 w-full rounded-md border border-charcoal/20 px-2 py-1 text-xs" />
      </label>
      <label className="block text-xs font-semibold text-charcoal/70">
        Meta description (excerpt)
        <textarea name="excerpt" defaultValue={excerpt ?? ""} maxLength={320} rows={3} className="mt-1 w-full rounded-md border border-charcoal/20 px-2 py-1 text-xs" />
      </label>
      <p className="text-[11px] text-charcoal/50">Aim: title ≤60 chars, description 70–160 chars. Public pages update within ~5 minutes.</p>
      <div className="flex items-center gap-2">
        <button type="submit" disabled={pending} className="rounded-md bg-primary px-3 py-1 text-xs font-semibold text-white disabled:opacity-50">
          {pending ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-charcoal/60 hover:underline">Cancel</button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

/** Inline editor for a product's meta description (short_description). */
export function ProductSeoForm({
  productId,
  shortDescription,
}: {
  productId: string;
  shortDescription: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(updateProductSeoAction, initial);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-xs font-semibold text-primary hover:underline">
        Edit meta
      </button>
    );
  }
  return (
    <form action={formAction} className="w-80 space-y-2 rounded-lg border border-border bg-soft-green/30 p-3 text-left">
      <input type="hidden" name="product_id" value={productId} />
      <label className="block text-xs font-semibold text-charcoal/70">
        Meta description
        <textarea name="short_description" defaultValue={shortDescription ?? ""} maxLength={320} rows={3} className="mt-1 w-full rounded-md border border-charcoal/20 px-2 py-1 text-xs" />
      </label>
      <p className="text-[11px] text-charcoal/50">Falls back to summary, then generated text when empty. Aim for 70–160 chars.</p>
      <div className="flex items-center gap-2">
        <button type="submit" disabled={pending} className="rounded-md bg-primary px-3 py-1 text-xs font-semibold text-white disabled:opacity-50">
          {pending ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-charcoal/60 hover:underline">Cancel</button>
      </div>
      <Feedback state={state} />
    </form>
  );
}
