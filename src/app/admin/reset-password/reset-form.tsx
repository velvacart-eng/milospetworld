"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

export function ResetPasswordForm() {
  const router = useRouter();
  const clientRef = useRef<SupabaseClient | null>(null);
  const [checking, setChecking] = useState(true);
  const [sessionMissing, setSessionMissing] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Establish the recovery session. Handles both link styles Supabase can
  // send: ?code= (PKCE — exchanged automatically by the SSR/middleware
  // session) and ?token_hash=&type=recovery (needs an explicit verifyOtp).
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setChecking(false);
      setSessionMissing(true);
      return;
    }
    clientRef.current = supabase;
    const client = supabase;

    let cancelled = false;

    async function establishSession() {
      const params = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const hashToken = hashParams.get("access_token");
      const hashRefresh = hashParams.get("refresh_token");
      const tokenHash = params.get("token_hash") ?? params.get("token");
      const type = params.get("type");

      // Implicit-flow link: Supabase /auth/v1/verify redirects here with
      // session tokens in the URL fragment (#access_token=...). The PKCE
      // browser client ignores hash tokens, so establish the session manually.
      if (hashToken && hashRefresh) {
        const { error: sessionError } = await client.auth.setSession({
          access_token: hashToken,
          refresh_token: hashRefresh,
        });
        if (cancelled) return;
        if (!sessionError) {
          window.history.replaceState(null, "", window.location.pathname);
        }
      } else if (tokenHash && type) {
        const { error: otpError } = await client.auth.verifyOtp({
          token_hash: tokenHash,
          type: type as "recovery" | "email" | "invite" | "magiclink" | "signup",
        });
        if (cancelled) return;
        // The browser client may have already auto-verified this token_hash on
        // init (detectSessionInUrl), in which case our call fails as "already
        // used" while a valid session exists — so don't bail here. Fall through
        // to the getUser check; sessionMissing is only shown if no user is
        // found after retries.
        if (otpError) {
          console.warn("[reset-password] verifyOtp failed:", otpError);
          setLinkError(otpError.message);
        } else {
          // Clean the URL so a refresh doesn't re-verify a consumed token.
          window.history.replaceState(null, "", window.location.pathname);
        }
      }

      // The PKCE ?code= exchange happens via the SSR session; give it a beat,
      // then check for a user — retry with backoff if it isn't there yet.
      for (let attempt = 0; attempt < 4; attempt++) {
        const { data } = await client.auth.getUser();
        if (cancelled) return;
        if (data.user) {
          setChecking(false);
          return;
        }
        await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
      }
      // Last resort: a session may exist in storage even if getUser failed.
      const { data: sessionData } = await client.auth.getSession();
      if (cancelled) return;
      if (sessionData.session) {
        setChecking(false);
        return;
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

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    const supabase = clientRef.current;
    if (!supabase) {
      setError("Your reset session was not found. Request a new reset link.");
      return;
    }

    setPending(true);
    setError(null);
    // Update client-side: the recovery session lives in the browser client,
    // so this avoids any server/client cookie mismatch.
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setPending(false);

    if (updateError) {
      setError(`Could not update the password: ${updateError.message}`);
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  if (checking) {
    return <p className="mt-6 text-sm text-stone-500">Verifying your reset link…</p>;
  }

  if (sessionMissing) {
    return (
      <p className="mt-6 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800" role="alert">
        This reset link is invalid, expired or already used.
        {linkError ? ` (${linkError})` : ""}{" "}
        Request a new one from the{" "}
        <a href="/admin/forgot-password" className="font-semibold underline">forgot password</a> page.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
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
