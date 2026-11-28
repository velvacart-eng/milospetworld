"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const RECOVERY_TYPES = new Set(["recovery", "signup", "magiclink", "email"]);

/**
 * Supabase recovery/magic links use the implicit flow: tokens arrive in the
 * URL fragment (#access_token=...&type=recovery), which the server never sees.
 * This exchanges them into a session via the browser client, then forwards to
 * the reset-password page so the server action can update the password.
 */
export function AuthHashHandler() {
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash.includes("access_token")) return;
    const params = new URLSearchParams(hash.slice(1));
    const type = params.get("type");
    if (!type || !RECOVERY_TYPES.has(type)) return;

    const supabase = createClient();
    if (!supabase) return;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.location.replace("/admin/reset-password");
    };

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (["SIGNED_IN", "PASSWORD_RECOVERY", "TOKEN_REFRESHED"].includes(event)) finish();
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) finish();
    });
    const fallback = setTimeout(finish, 4000);

    return () => {
      finished = true;
      clearTimeout(fallback);
      sub.subscription.unsubscribe();
    };
  }, []);

  return null;
}
