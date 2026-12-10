import { NextRequest, NextResponse } from "next/server";
import { createStoreServiceClient } from "@/lib/store/db";
import {
  sendCartRecoveryEmail1,
  sendCartRecoveryEmail2,
} from "@/lib/email";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BATCH_SIZE = 40;
const EMAIL1_DELAY_MS = 45 * 60 * 1000; // ~1h after last cart activity
const EMAIL2_DELAY_MS = 20 * 60 * 60 * 1000; // ~24h after email 1

interface CartRow {
  id: string;
  email: string;
  items: { name: string; variantLabel: string | null; quantity: number; priceCents: number; imageUrl: string | null }[];
  recovery_token: string;
}

/**
 * Vercel Cron → abandoned cart recovery sequence.
 * Email 1 ~1h after abandonment (reminder), email 2 ~24h later (incentive).
 * Secured by CRON_SECRET bearer token. Rows with a paid order are marked
 * recovered first so cross-device buyers never get recovery emails.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const db = createStoreServiceClient();
  const now = Date.now();

  // Mark recovered: any pending row whose email has a paid/shipped order.
  const { data: pending } = await db
    .from("store_abandoned_carts")
    .select("id, email")
    .is("recovered_at", null)
    .is("email1_sent_at", null)
    .limit(200);
  const pendingEmails = [...new Set((pending ?? []).map((r) => r.email as string))];
  if (pendingEmails.length > 0) {
    const { data: paid } = await db
      .from("store_orders")
      .select("email")
      .in("email", pendingEmails)
      .in("status", ["paid", "processing", "shipped", "delivered"]);
    const paidSet = new Set((paid ?? []).map((o) => o.email as string));
    const recoveredIds = (pending ?? [])
      .filter((r) => paidSet.has(r.email as string))
      .map((r) => r.id as string);
    if (recoveredIds.length > 0) {
      await db
        .from("store_abandoned_carts")
        .update({ recovered_at: new Date().toISOString() })
        .in("id", recoveredIds);
    }
  }

  // Email 1 candidates: stale, unsent, unrecovered.
  const { data: first } = await db
    .from("store_abandoned_carts")
    .select("id, email, items, recovery_token")
    .is("recovered_at", null)
    .is("email1_sent_at", null)
    .not("items", "eq", "[]")
    .lte("updated_at", new Date(now - EMAIL1_DELAY_MS).toISOString())
    .order("updated_at", { ascending: true })
    .limit(BATCH_SIZE);

  // Email 2 candidates: email 1 sent a day ago, no recovery yet.
  const { data: second } = await db
    .from("store_abandoned_carts")
    .select("id, email, items, recovery_token")
    .is("recovered_at", null)
    .is("email2_sent_at", null)
    .not("items", "eq", "[]")
    .not("email1_sent_at", "is", null)
    .lte("email1_sent_at", new Date(now - EMAIL2_DELAY_MS).toISOString())
    .order("email1_sent_at", { ascending: true })
    .limit(BATCH_SIZE);

  let sent1 = 0;
  let sent2 = 0;
  let failed = 0;
  const stamp = () => new Date().toISOString();

  for (const row of (first ?? []) as CartRow[]) {
    const ok = await sendCartRecoveryEmail1({
      to: row.email,
      items: row.items,
      recoveryToken: row.recovery_token,
    });
    if (ok) {
      await db.from("store_abandoned_carts").update({ email1_sent_at: stamp() }).eq("id", row.id);
      sent1 += 1;
    } else failed += 1;
  }

  for (const row of (second ?? []) as CartRow[]) {
    const ok = await sendCartRecoveryEmail2({
      to: row.email,
      items: row.items,
      recoveryToken: row.recovery_token,
    });
    if (ok) {
      await db.from("store_abandoned_carts").update({ email2_sent_at: stamp() }).eq("id", row.id);
      sent2 += 1;
    } else failed += 1;
  }

  return NextResponse.json({
    ok: true,
    email1: { candidates: first?.length ?? 0, sent: sent1 },
    email2: { candidates: second?.length ?? 0, sent: sent2 },
    failed,
  });
}
