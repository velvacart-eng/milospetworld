"use client";

import { useEffect } from "react";

const KEY = "mpw-sweep-ping";

/**
 * Fires the throttled store-maintenance sweep once per browser session.
 * Keeps abandoned-cart + follow-up emails flowing without Vercel cron.
 */
export function SweepPing() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(KEY)) return;
      sessionStorage.setItem(KEY, "1");
    } catch {
      // storage blocked — ping anyway, server throttles
    }
    fetch("/api/store/sweep", { cache: "no-store" }).catch(() => undefined);
  }, []);
  return null;
}
