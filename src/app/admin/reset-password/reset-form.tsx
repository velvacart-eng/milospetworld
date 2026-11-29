"use client";

import { useActionState, useEffect, useState } from "react";
import { resetPasswordAction, type AuthFormState } from "../actions";
import { createClient } from "@/lib/supabase/client";

const initial: AuthFormState = {};

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(resetPasswordAction, initial);
  const [sessionMissing, setSessionMissing] = useState(false);
  const [checking, setChecking] = useState(true);

  // Establish the recovery session. Handles both link styles Supabase can
  // send: ?code= (PKCE — exchanged automatically by the SSR/middleware
  // session) and ?token_hash=&type=recovery (needs an explicit verifyOtp).
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setChecking(false);
      return;
    }
    const client = supabase;

    let cancelled = false;

    async function establishSession() {
      const params = new URLSearchParams(window.location.search);
      const tokenHash = params.get("token_hash");
      const type = params.get("type");

      if (tokenHash && type) {
        const { error } = await client.auth.verifyOtp({
          token_hash: tokenHash,
          type: type as "recovery" | "email" | "invite" | "magiclink" | "signup",
        });
        if (cancelled) return;
        if (error) {
          setSessionMissing(true);
          setChecking(false);
          return;
        }
        // Clean the URL so a refresh doesn't re-verify a consumed token.
        window.history.replaceState(null, "", window.location.pathname);
      }

      // The PKCE ?code= exchange happens server-side in middleware; give it
      // a beat, then check for a user — retry once if it isn't there yet.
      for (let attempt = 0; attempt < 3; attempt++) {
        const { data } = await client.auth.getUser();
        if (cancelled) return;
        if (data.user) {
          setChecking(false);
          return;
        }
        await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
      }
      if (!cancelled) {
        setSessionMissing(true);
        setChecking(false);
      }
    }

    establishSession();
    return () => {
      cancelled = true;
    };
  }, []);

  if (checking) {
    return <p className="mt-6 text-sm text-stone-500">Verifying your reset link…</p>;
  }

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
