import { NextResponse } from "next/server";
import { z } from "zod";
import { createStoreServiceClient } from "@/lib/store/db";
import { isSupabaseConfigured } from "@/lib/env";
import { sendStoreWelcomeEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

const schema = z.object({ email: z.email().max(200) });

/** POST /api/store/newsletter — subscribe to the store mailing list. */
export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Unavailable." }, { status: 503 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid body." }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  }
  const email = parsed.data.email.toLowerCase();
  const db = createStoreServiceClient();
  const { error } = await db
    .from("store_newsletter")
    .upsert({ email, source: "store" }, { onConflict: "email", ignoreDuplicates: true });
  if (error) {
    return NextResponse.json({ error: "Could not subscribe." }, { status: 500 });
  }
  // Best-effort welcome email with the discount code (never blocks signup).
  void sendStoreWelcomeEmail(email);
  return NextResponse.json({ ok: true });
}
