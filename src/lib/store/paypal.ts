import "server-only";

/**
 * Minimal PayPal REST v2 client (no SDK dependency).
 *
 * Env:
 *   PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET — app credentials
 *   PAYPAL_ENV — "live" (default) or "sandbox"
 *   NEXT_PUBLIC_PAYPAL_CLIENT_ID — same client id, exposed to the browser SDK
 */

const isSandbox = (process.env.PAYPAL_ENV ?? "live") === "sandbox";
const BASE = isSandbox
  ? "https://api-m.sandbox.paypal.com"
  : "https://api-m.paypal.com";

export function isPayPalConfigured(): boolean {
  return Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
}

async function getAccessToken(): Promise<string> {
  const id = process.env.PAYPAL_CLIENT_ID!;
  const secret = process.env.PAYPAL_CLIENT_SECRET!;
  const res = await fetch(`${BASE}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`PayPal auth failed (${res.status}): ${text.slice(0, 200)}`);
  }
  const json = (await res.json()) as { access_token: string };
  return json.access_token;
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getAccessToken();
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const text = await res.text();
  let json: unknown = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    /* non-json */
  }
  if (!res.ok) {
    const msg =
      (json as { message?: string })?.message ?? text.slice(0, 200) ?? "error";
    throw new Error(`PayPal ${path} failed (${res.status}): ${msg}`);
  }
  return json as T;
}

export async function paypalCreateOrder(opts: {
  totalCents: number;
  orderNumber: string;
  storeOrderId: string;
  description: string;
}): Promise<{ id: string }> {
  const body = {
    intent: "CAPTURE",
    purchase_units: [
      {
        reference_id: opts.orderNumber,
        custom_id: opts.storeOrderId,
        description: opts.description.slice(0, 127),
        amount: {
          currency_code: "USD",
          value: (opts.totalCents / 100).toFixed(2),
        },
      },
    ],
    application_context: {
      brand_name: "Milo's Pet World",
      shipping_preference: "NO_SHIPPING",
      user_action: "PAY_NOW",
    },
  };
  return api<{ id: string }>("/v2/checkout/orders", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export interface PayPalCaptureResult {
  id: string;
  status: string;
  amountValue?: string;
  currencyCode?: string;
  customId?: string;
  captureId?: string;
}

export async function paypalCaptureOrder(
  paypalOrderId: string,
): Promise<PayPalCaptureResult> {
  const json = await api<{
    id: string;
    status: string;
    purchase_units?: {
      custom_id?: string;
      payments?: {
        captures?: {
          id: string;
          status: string;
          amount?: { value: string; currency_code: string };
        }[];
      };
    }[];
  }>(`/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`, {
    method: "POST",
  });
  const unit = json.purchase_units?.[0];
  const capture = unit?.payments?.captures?.[0];
  return {
    id: json.id,
    status: json.status,
    customId: unit?.custom_id,
    amountValue: capture?.amount?.value,
    currencyCode: capture?.amount?.currency_code,
    captureId: capture?.id,
  };
}

export async function paypalGetOrder(paypalOrderId: string): Promise<{
  id: string;
  status: string;
}> {
  return api(`/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}`);
}
