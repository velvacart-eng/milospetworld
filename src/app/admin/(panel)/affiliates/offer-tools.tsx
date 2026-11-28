"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { updateOfferLinkAction, importOffersCsvAction, type AffiliateActionState } from "./actions";
import { setOfferStatusAction } from "../products/actions";

const initial: AffiliateActionState = {};

function Feedback({ state }: { state: AffiliateActionState }) {
  if (state.error) return <p className="mt-1 text-xs font-medium text-red-700">{state.error}</p>;
  if (state.message) return <p className="mt-1 text-xs font-medium text-emerald-700">{state.message}</p>;
  return null;
}

/** Inline affiliate-link editor for one offer row. */
export function OfferLinkForm({
  offerId,
  affiliateUrl,
  deepLinkUrl,
  eligible,
  lastVerified,
}: {
  offerId: string;
  affiliateUrl: string | null;
  deepLinkUrl: string | null;
  eligible: boolean;
  lastVerified: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(updateOfferLinkAction, initial);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs font-semibold text-primary hover:underline"
      >
        {affiliateUrl ? "Edit link" : "Add link"}
      </button>
    );
  }

  return (
    <form action={formAction} className="w-72 space-y-2 rounded-lg border border-border bg-soft-green/30 p-3 text-left">
      <input type="hidden" name="offer_id" value={offerId} />
      <label className="block text-xs font-semibold text-charcoal/70">
        Affiliate URL
        <input
          name="affiliate_url"
          type="url"
          defaultValue={affiliateUrl ?? ""}
          placeholder="https://…"
          className="mt-1 w-full rounded-md border border-charcoal/20 px-2 py-1 text-xs"
        />
      </label>
      <label className="block text-xs font-semibold text-charcoal/70">
        Deep link URL (optional)
        <input
          name="deep_link_url"
          type="url"
          defaultValue={deepLinkUrl ?? ""}
          className="mt-1 w-full rounded-md border border-charcoal/20 px-2 py-1 text-xs"
        />
      </label>
      <label className="block text-xs font-semibold text-charcoal/70">
        Last verified
        <input
          name="last_verified_at"
          type="date"
          defaultValue={lastVerified?.slice(0, 10) ?? ""}
          className="mt-1 w-full rounded-md border border-charcoal/20 px-2 py-1 text-xs"
        />
      </label>
      <label className="flex items-center gap-2 text-xs font-semibold text-charcoal/70">
        <input type="checkbox" name="is_affiliate_eligible" defaultChecked={eligible} className="h-3.5 w-3.5" />
        Affiliate-eligible (tracked redirect enabled)
      </label>
      <div className="flex items-center gap-2">
        <button type="submit" disabled={pending} className="rounded-md bg-primary px-3 py-1 text-xs font-semibold text-white disabled:opacity-50">
          {pending ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-charcoal/60 hover:underline">
          Cancel
        </button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

/** Activate / pause / expire an offer via the gated set_offer_status RPC. */
export function OfferStatusForm({ offerId, productId, current }: { offerId: string; productId: string; current: string }) {
  const [state, formAction, pending] = useActionState(setOfferStatusAction, {});
  const targets = (["active", "paused", "expired"] as const).filter((s) => s !== current);
  if (!targets.length) return <span className="text-xs text-charcoal/40">—</span>;
  return (
    <form action={formAction} className="flex items-center gap-1">
      <input type="hidden" name="offer_id" value={offerId} />
      <input type="hidden" name="product_id" value={productId} />
      <select name="status" defaultValue={targets[0]} className="rounded-md border border-charcoal/20 px-1.5 py-1 text-xs">
        {targets.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <button type="submit" disabled={pending} className="rounded-md border border-charcoal/20 px-2 py-1 text-xs font-semibold hover:bg-soft-green/50 disabled:opacity-50">
        {pending ? "…" : "Set"}
      </button>
      {state.error && <span className="text-xs text-red-700">{state.error}</span>}
    </form>
  );
}

/** CSV import — paste or upload a CSV, server validates every row. */
export function CsvImport() {
  const [csv, setCsv] = useState("");
  const [state, setState] = useState<AffiliateActionState>({});
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  function submit() {
    const fd = new FormData();
    fd.append("csv", csv);
    startTransition(async () => {
      const res = await importOffersCsvAction({}, fd);
      setState(res);
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="text-xs"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) setCsv(await f.text());
          }}
        />
        <span className="text-xs text-charcoal/50">or paste CSV below</span>
      </div>
      <textarea
        value={csv}
        onChange={(e) => setCsv(e.target.value)}
        rows={5}
        placeholder={"product_slug,merchant,market,price_amount_minor,price_currency,affiliate_url,offer_status,is_affiliate_eligible\nkong-classic,amazon,US,,,https://www.amazon.com/dp/…,active,true"}
        className="w-full rounded-md border border-charcoal/20 px-3 py-2 font-mono text-xs"
      />
      <button
        type="button"
        disabled={pending || !csv.trim()}
        onClick={submit}
        className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Importing…" : "Import offers"}
      </button>
      <Feedback state={state} />
      {state.results && state.results.length > 0 && (
        <div className="max-h-48 overflow-y-auto rounded-lg border border-border bg-white p-2 text-xs">
          {state.results.map((r, i) => (
            <p key={i} className={r.ok ? "text-emerald-700" : "text-red-700"}>
              {r.ok ? "✓" : "✗"} {r.row}: {r.message}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
