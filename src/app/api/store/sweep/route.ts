import { NextResponse, after } from "next/server";
import { createStoreServiceClient } from "@/lib/store/db";
import { isSupabaseConfigured } from "@/lib/env";
import {
  runCartRecoverySweep,
  runLeadFollowupSweep,
} from "@/lib/store/sweeps";

export const dynamic = "force-dynamic";

const SWEEP_INTERVAL_MS = 15 * 60 * 1000; // cart recovery granularity
const LEAD_INTERVAL_MS = 20 * 60 * 60 * 1000; // ~daily follow-up batch

/**
 * GET /api/store/sweep — self-throttling maintenance trigger, pinged by the
 * store layout once per browser session. Replaces Vercel cron (Hobby plans
 * only allow daily crons): when the store has traffic, abandoned carts and
 * lead follow-ups are processed; no traffic means nothing to process anyway.
 *
 * Safe to call unauthenticated: the sweep only ever sends the two bounded
 * recovery emails to genuine abandoners and the day-3 follow-up to real
 * leads — each email sends at most once per row.
 */
export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ skipped: true });
  }

  const db = createStoreServiceClient();
  const now = Date.now();

  const { data: flag } = await db
    .from("store_kv")
    .select("value")
    .eq("key", "sweep")
    .maybeSingle();

  const lastSweep = Number((flag?.value as Record<string, string> | null)?.at ?? 0);
  const lastLeads = Number((flag?.value as Record<string, string> | null)?.leads ?? 0);

  const runCart = now - lastSweep >= SWEEP_INTERVAL_MS;
  const runLeads = now - lastLeads >= LEAD_INTERVAL_MS;
  if (!runCart && !runLeads) {
    return NextResponse.json({ skipped: true });
  }

  // Claim the window BEFORE running so concurrent pings can't stampede.
  await db.from("store_kv").upsert({
    key: "sweep",
    value: {
      at: runCart ? now : lastSweep,
      leads: runLeads ? now : lastLeads,
    },
    updated_at: new Date(now).toISOString(),
  });

  after(async () => {
    if (runCart) await runCartRecoverySweep(db).catch(() => undefined);
    if (runLeads) await runLeadFollowupSweep(db).catch(() => undefined);
  });

  return NextResponse.json({ ok: true, runCart, runLeads });
}
