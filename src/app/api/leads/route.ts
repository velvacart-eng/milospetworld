import { NextRequest, NextResponse } from "next/server";
import { createPrivilegedClient } from "@/lib/db/client";
import { LEAD_MAGNETS } from "@/config/lead-magnets";
import { sendGuideEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Lead-magnet email capture. Stores {email, magnet, source} in public.leads
 * via the service role — the table has no client-accessible policies.
 * De-duplicates on (email, magnet_slug).
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const b = body as Record<string, unknown>;
  const email = String(b.email ?? "").trim().toLowerCase();
  const magnet = String(b.magnet ?? "").trim();
  const source = String(b.source ?? "").trim().slice(0, 200);

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  if (!LEAD_MAGNETS.some((m) => m.slug === magnet)) {
    return NextResponse.json({ error: "Unknown guide." }, { status: 400 });
  }

  const db = createPrivilegedClient();
  const { error } = await db.from("leads").upsert(
    { email, magnet_slug: magnet, source_page: source || null },
    { onConflict: "email,magnet_slug", ignoreDuplicates: false },
  );
  // ignoreDuplicates:false updates source_page on resubmit — harmless.
  if (error) {
    // Unique-violation style duplicates are fine — treat as success.
    if (!/duplicate|unique/i.test(error.message)) {
      return NextResponse.json({ error: "Could not save your request — please try again." }, { status: 500 });
    }
  }
  // Best-effort: email the guide via Resend. The lead is already stored, so
  // a mail failure never fails the signup — the guide is also on /free/<slug>.
  await sendGuideEmail({ to: email, magnetSlug: magnet });

  return NextResponse.json({ ok: true });
}
