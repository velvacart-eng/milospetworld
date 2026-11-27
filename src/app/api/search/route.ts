import { NextRequest, NextResponse } from "next/server";
import { createDbClient } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/env";
import { searchDiscovery } from "@/lib/db/catalogue";

/**
 * Unified discovery search (SPEC-04 §15). Anonymous reads through the
 * SECURITY INVOKER search_discovery RPC — publication and safety gates
 * are enforced inside the database. No service-role client.
 */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 200);
  if (q.trim().length < 2 || !isSupabaseConfigured()) {
    return NextResponse.json({ results: [] });
  }
  try {
    const db = await createDbClient();
    if (!db) return NextResponse.json({ results: [] });
    const results = await searchDiscovery(db, q, 10);
    return NextResponse.json(
      { results },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    // Search must never break the page — degrade to empty results.
    return NextResponse.json({ results: [] });
  }
}
