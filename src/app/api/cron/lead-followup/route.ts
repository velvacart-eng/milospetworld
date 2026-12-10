import { NextRequest, NextResponse } from "next/server";
import { createPrivilegedClient } from "@/lib/db/client";
import { runLeadFollowupSweep } from "@/lib/store/sweeps";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Manual/admin trigger for the day-3 lead follow-up. Normal operation runs
 * automatically via /api/store/sweep (no Vercel cron needed). Secured by
 * CRON_SECRET bearer token.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const result = await runLeadFollowupSweep(createPrivilegedClient());
  return NextResponse.json({ ok: true, ...result });
}
