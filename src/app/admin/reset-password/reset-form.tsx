"use client";

import { useActionState, useEffect, useState } from "react";
import { resetPasswordAction, type AuthFormState } from "../actions";
import { createClient } from "@/lib/supabase/client";

const initial: AuthFormState = {};

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(resetPasswordAction, initial);
  const [sessionMissing, setSessionMissing] = useState(false);

  // If the recovery session is absent (expired/used link), tell the user
  // immediately instead of letting them fill the form first.
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) setSessionMissing(true);
    });
  }, []);

  if (sessionMissing) {
    return (
      <p className="mt-6 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800" role="alert">
        This reset link is invalid, expired or already used. Request a new one from the{" "}
        <a href="/admin/forgot-password" className="font-semibold underline">forgot password</a> page.
      </p>
    );
  }

  return (
    <form action={formAction} className="mt-6 space-y-4">
      {state.error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {state.error}
        </p>
      )}
      <div>
        <label htmlFor="password" className="block text-sm font-medium">New password</label>
        <input
          id="password" name="password" type="password" autoComplete="new-password"
          minLength={8} required
          className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2"
        />
      </div>
      <div>
        <label htmlFor="confirm" className="block text-sm font-medium">Confirm password</label>
        <input
          id="confirm" name="confirm" type="password" autoComplete="new-password"
          minLength={8} required
          className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2"
        />
      </div>
      <button
        type="submit" disabled={pending}
        className="w-full rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        {pending ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
