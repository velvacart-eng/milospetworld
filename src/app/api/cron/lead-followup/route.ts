import { NextRequest, NextResponse } from "next/server";
import { createPrivilegedClient } from "@/lib/db/client";
import { sendFollowUpEmail } from "@/lib/email";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BATCH_SIZE = 40;

/**
 * Vercel Cron → sends the day-3 follow-up email to leads who claimed a guide
 * but haven't received a follow-up yet. Secured by CRON_SECRET bearer token
 * (Vercel injects it automatically when the env var exists).
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const db = createPrivilegedClient();
  const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const { data: leads, error } = await db
    .from("leads")
    .select("id, email")
    .is("followup_sent_at", null)
    .lte("created_at", twoDaysAgo)
    .gte("created_at", thirtyDaysAgo)
    .order("created_at", { ascending: true })
    .limit(BATCH_SIZE);

  if (error) {
    return NextResponse.json({ error: "Could not load leads." }, { status: 500 });
  }

  let sent = 0;
  let failed = 0;
  for (const lead of leads ?? []) {
    const ok = await sendFollowUpEmail(lead.email);
    if (ok) {
      await db
        .from("leads")
        .update({ followup_sent_at: new Date().toISOString() })
        .eq("id", lead.id);
      sent += 1;
    } else {
      // Don't mark — retry on the next cron run (bounded by the 30-day window).
      failed += 1;
    }
  }

  return NextResponse.json({ ok: true, candidates: leads?.length ?? 0, sent, failed });
}
