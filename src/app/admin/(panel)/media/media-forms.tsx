"use client";

import { useActionState } from "react";
import {
  generateMediaAction,
  uploadMediaAction,
  type MediaActionState,
} from "./actions";

const CATEGORIES = [
  ["lifestyle", "Lifestyle"],
  ["category", "Category"],
  ["mascot", "Mascot / brand"],
  ["editorial_illustration", "Editorial illustration"],
] as const;

const ASPECTS = [
  ["1:1", "1:1 square"],
  ["4:3", "4:3"],
  ["16:9", "16:9 wide"],
  ["3:4", "3:4 portrait"],
] as const;

const inputCls =
  "mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-primary focus:outline-none";
const labelCls = "block text-sm font-medium text-stone-700";

function Feedback({ state }: { state: MediaActionState }) {
  if (state.error) return <p className="mt-3 text-sm text-red-700">{state.error}</p>;
  if (state.message) return <p className="mt-3 text-sm text-green-700">{state.message}</p>;
  return null;
}

export function UploadForm() {
  const [state, formAction, pending] = useActionState(uploadMediaAction, {});
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="up-file" className={labelCls}>
          Image file (PNG, JPEG, WebP, AVIF — max 10 MB)
        </label>
        <input id="up-file" name="file" type="file" accept="image/png,image/jpeg,image/webp,image/avif" required className={inputCls} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="up-cat" className={labelCls}>Category</label>
          <select id="up-cat" name="category" className={inputCls} defaultValue="lifestyle">
            {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="up-placement" className={labelCls}>Intended placement</label>
          <input id="up-placement" name="intended_placement" className={inputCls} placeholder="e.g. /products page hero" />
        </div>
        <div>
          <label htmlFor="up-alt" className={labelCls}>Alt text</label>
          <input id="up-alt" name="alt_text" className={inputCls} />
        </div>
        <div>
          <label htmlFor="up-attr" className={labelCls}>Attribution</label>
          <input id="up-attr" name="attribution" className={inputCls} />
        </div>
      </div>
      <div>
        <label htmlFor="up-license" className={labelCls}>License / provenance</label>
        <input id="up-license" name="license_provenance" className={inputCls} placeholder="e.g. staff photography, licensed stock" />
      </div>
      <button type="submit" disabled={pending} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
        {pending ? "Uploading…" : "Upload to staging"}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function GenerateForm({ enabled }: { enabled: boolean }) {
  const [state, formAction, pending] = useActionState(generateMediaAction, {});
  return (
    <form action={formAction} className="space-y-4">
      {!enabled && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Generation is disabled. Manual upload above works without AI credentials.
        </p>
      )}
      <div>
        <label htmlFor="gen-prompt" className={labelCls}>Prompt</label>
        <textarea
          id="gen-prompt"
          name="prompt"
          required
          minLength={10}
          maxLength={2000}
          rows={4}
          className={inputCls}
          placeholder="Describe the lifestyle scene…"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="gen-cat" className={labelCls}>Category</label>
          <select id="gen-cat" name="category" className={inputCls} defaultValue="lifestyle">
            {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="gen-aspect" className={labelCls}>Aspect ratio</label>
          <select id="gen-aspect" name="aspect_ratio" className={inputCls} defaultValue="1:1">
            {ASPECTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="gen-cost" className={labelCls}>Est. cost (minor units)</label>
          <input id="gen-cost" name="estimated_cost_minor" type="number" min={1} step={1} required className={inputCls} placeholder="e.g. 4 = $0.04" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="gen-alt" className={labelCls}>Alt text</label>
          <input id="gen-alt" name="alt_text" className={inputCls} />
        </div>
        <div>
          <label htmlFor="gen-attr" className={labelCls}>Attribution</label>
          <input id="gen-attr" name="attribution" className={inputCls} />
        </div>
        <div>
          <label htmlFor="gen-license" className={labelCls}>License / provenance</label>
          <input id="gen-license" name="license_provenance" className={inputCls} placeholder="ai-generated" />
        </div>
      </div>
      <button type="submit" disabled={pending || !enabled} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
        {pending ? "Generating…" : "Generate (subject to budget)"}
      </button>
      <Feedback state={state} />
    </form>
  );
}
