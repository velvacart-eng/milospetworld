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
    if (!hash.includes("access_token") && !hash.includes("error=")) return;

    const supabase = createClient();
    if (!supabase) return;

    const params = new URLSearchParams(hash.slice(1));

    if (params.get("error")) {
      window.location.replace("/admin/forgot-password?error=link");
      return;
    }

    const type = params.get("type");
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    if (!type || !RECOVERY_TYPES.has(type) || !accessToken || !refreshToken) return;

    let finished = false;
    const finish = (path: string) => {
      if (finished) return;
      finished = true;
      window.location.replace(path);
    };

    // Explicit exchange — waits for the session to persist to cookies before
    // navigating, so the server action on the next page can read it.
    supabase.auth
      .setSession({ access_token: accessToken, refresh_token: refreshToken })
      .then(({ error }) => {
        if (error) {
          finish("/admin/forgot-password?error=session");
          return;
        }
        finish(type === "recovery" ? "/admin/reset-password" : "/admin/login");
      });

    const fallback = setTimeout(() => finish("/admin/reset-password"), 5000);
    return () => {
      finished = true;
      clearTimeout(fallback);
    };
  }, []);

  return null;
}
