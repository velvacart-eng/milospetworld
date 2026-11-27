"use client";

import { useActionState } from "react";
import type { ReviewActionState } from "./actions";

type Action = (prev: ReviewActionState, formData: FormData) => Promise<ReviewActionState>;

function Feedback({ state }: { state: ReviewActionState }) {
  if (state.error) return <p className="mt-1 text-xs font-medium text-red-700">{state.error}</p>;
  if (state.message) return <p className="mt-1 text-xs font-medium text-emerald-700">{state.message}</p>;
  return null;
}

/** Slug-confirmed publish control — one explicit decision per item. */
export function ConfirmPublish({
  action,
  slug,
  label = "Approve & publish",
  itemId,
}: {
  action: Action;
  slug: string;
  label?: string;
  itemId?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="flex flex-col gap-1">
      {itemId && <input type="hidden" name="item_id" value={itemId} />}
      <input type="hidden" name="slug" value={slug} />
      <input
        name="confirm"
        required
        placeholder={`type "${slug}"`}
        autoComplete="off"
        className="w-44 rounded-md border border-charcoal/20 px-2 py-1 text-xs"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Publishing…" : label}
      </button>
      <Feedback state={state} />
    </form>
  );
}

/** Reject control — requires a reason, records a 'rejected' review decision. */
export function RejectControl({ action, itemId, slug }: { action: Action; itemId: string; slug: string }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="item_id" value={itemId} />
      <input type="hidden" name="slug" value={slug} />
      <input
        name="reason"
        required
        placeholder="rejection reason"
        className="w-44 rounded-md border border-charcoal/20 px-2 py-1 text-xs"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
      >
        {pending ? "Recording…" : "Reject"}
      </button>
      <Feedback state={state} />
    </form>
  );
}
