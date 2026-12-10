import { NextRequest, NextResponse } from "next/server";
import { createStoreServiceClient } from "@/lib/store/db";
import { runCartRecoverySweep } from "@/lib/store/sweeps";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Manual/admin trigger for the abandoned-cart sweep. Normal operation runs
 * automatically via /api/store/sweep (piggybacked on store traffic, no Vercel
 * cron needed). Kept for on-demand testing; secured by CRON_SECRET.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const result = await runCartRecoverySweep(createStoreServiceClient());
  return NextResponse.json({ ok: true, ...result });
}
