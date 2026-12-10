import { LEAD_MAGNETS } from "@/config/lead-magnets";
import { siteConfig } from "@/config/site";

/**
 * Transactional email via the Resend HTTP API (no SDK dependency).
 * Requires RESEND_API_KEY; EMAIL_FROM should be on a verified Resend domain.
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Minimal markdown → HTML for guide bodies: headings, lists, bold, links. */
function markdownToHtml(md: string): string {
  const inline = (text: string) =>
    escapeHtml(text)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" style="color:#047857">$1</a>');

  const lines = md.split("\n");
  const out: string[] = [];
  let listOpen = false;
  let para: string[] = [];

  const flushPara = () => {
    if (para.length) {
      out.push(`<p style="margin:0 0 14px;line-height:1.6">${inline(para.join(" "))}</p>`);
      para = [];
    }
  };
  const closeList = () => {
    if (listOpen) {
      out.push("</ul>");
      listOpen = false;
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const h = /^(#{2,3})\s+(.*)$/.exec(line);
    const li = /^[-*]\s+(.*)$/.exec(line.trim());
    if (h && h[1] && h[2] !== undefined) {
      flushPara();
      closeList();
      const level = h[1].length === 2 ? 2 : 3;
      const size = level === 2 ? "20px" : "17px";
      out.push(
        `<h${level} style="margin:22px 0 10px;font-size:${size};line-height:1.3;color:#1c1917">${inline(h[2])}</h${level}>`,
      );
    } else if (li && li[1] !== undefined) {
      flushPara();
      if (!listOpen) {
        out.push('<ul style="margin:0 0 14px;padding-left:22px;line-height:1.7">');
        listOpen = true;
      }
      out.push(`<li>${inline(li[1])}</li>`);
    } else if (!line.trim()) {
      flushPara();
      closeList();
    } else {
      closeList();
      para.push(line.trim());
    }
  }
  flushPara();
  closeList();
  return out.join("\n");
}

interface EmailParams {
  to: string;
  subject: string;
  html: string;
}

/** Core Resend send. Returns true on success, never throws. */
async function sendEmail({ to, subject, html }: EmailParams): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  const from =
    process.env.EMAIL_FROM ??
    `Milo's Pet World <contact@${new URL(siteConfig.url).hostname}>`;

  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function emailShell(inner: string): string {
  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#fafaf9;font-family:Georgia,'Times New Roman',serif">
  <div style="max-width:600px;margin:0 auto;padding:32px 20px">
    <div style="background:#fff;border:1px solid #e7e5e4;border-radius:12px;padding:32px">
      <p style="margin:0 0 20px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#047857;font-family:Arial,sans-serif">Milo's Pet World</p>
      ${inner}
      <p style="margin:28px 0 0;padding-top:20px;border-top:1px solid #e7e5e4;font-family:Arial,sans-serif;font-size:13px;color:#78716c">
        You're receiving this because you subscribed at milospetworld.com.
        <a href="${siteConfig.url}/free" style="color:#047857">Manage guides</a> ·
        <a href="${siteConfig.url}/contact" style="color:#047857">Contact us</a>
      </p>
    </div>
  </div>
</body></html>`;
}

export interface SendGuideEmailParams {
  to: string;
  magnetSlug: string;
}

/**
 * Sends the requested lead-magnet guide by email. Returns true on success.
 * Never throws — callers should treat email delivery as best-effort.
 */
export async function sendGuideEmail({ to, magnetSlug }: SendGuideEmailParams): Promise<boolean> {
  const magnet = LEAD_MAGNETS.find((m) => m.slug === magnetSlug);
  if (!magnet) return false;

  const guideUrl = `${siteConfig.url}/free/${magnet.slug}`;
  const inner = `
      <h1 style="margin:0 0 8px;font-size:24px;color:#1c1917">${escapeHtml(magnet.title)}</h1>
      <p style="margin:0 0 20px;color:#57534e;font-family:Arial,sans-serif;font-size:15px">${escapeHtml(magnet.tagline)}</p>
      ${markdownToHtml(magnet.body)}
      <p style="margin:28px 0 0;font-family:Arial,sans-serif;font-size:13px;color:#78716c">
        This guide is also available to read or print at
        <a href="${guideUrl}" style="color:#047857">${guideUrl}</a>.
      </p>`;

  return sendEmail({
    to,
    subject: `Your guide: ${magnet.title}`,
    html: emailShell(inner),
  });
}

/** Store newsletter welcome email with the WELCOME10 discount code. */
export async function sendStoreWelcomeEmail(to: string): Promise<boolean> {
  const storeUrl = `https://shop.${new URL(siteConfig.url).hostname}`;
  const inner = `
      <h1 style="margin:0 0 8px;font-size:24px;color:#1c1917">Welcome to the Milo's pack!</h1>
      <p style="margin:0 0 14px;line-height:1.6;font-family:Arial,sans-serif;font-size:15px;color:#44403c">
        Thanks for joining — here's <strong>10% off your first store order</strong>.
      </p>
      <p style="margin:0 0 20px;font-family:Arial,sans-serif;font-size:15px;color:#44403c">
        Use code <strong style="letter-spacing:.08em;background:#fef3c7;padding:2px 8px;border-radius:6px">WELCOME10</strong>
        at checkout. It stacks with bundle deals.
      </p>
      <p style="margin:0;font-family:Arial,sans-serif;font-size:15px">
        <a href="${storeUrl}" style="display:inline-block;background:#047857;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold">Shop bestsellers</a>
      </p>`;

  return sendEmail({
    to,
    subject: "Your 10% off code is inside — Milo's Pet World Store",
    html: emailShell(inner),
  });
}

/** Day-3 follow-up: points subscribers at the remaining free guides + tools. */
export async function sendFollowUpEmail(to: string): Promise<boolean> {
  const freeUrl = `${siteConfig.url}/free`;
  const toolsUrl = `${siteConfig.url}/tools`;
  const inner = `
      <h1 style="margin:0 0 8px;font-size:24px;color:#1c1917">How's your dog settling in?</h1>
      <p style="margin:0 0 14px;line-height:1.6;font-family:Arial,sans-serif;font-size:15px;color:#44403c">
        A few days with a new guide under your belt — here's a couple more free resources from Milo's Pet World while it's fresh.
      </p>
      <ul style="margin:0 0 20px;padding-left:22px;line-height:1.8;font-family:Arial,sans-serif;font-size:15px;color:#44403c">
        <li><a href="${freeUrl}/dog-food-safety" style="color:#047857">Dog Food Safety Guide</a> — what's safe, what's toxic, what to do if they eat the wrong thing</li>
        <li><a href="${freeUrl}/vet-visit-prep" style="color:#047857">Vet Visit Prep Kit</a> — walk in prepared and get more from every appointment</li>
        <li><a href="${toolsUrl}/dog-age-calculator" style="color:#047857">Free tools</a> — dog age calculator, feeding calculator and body condition checker</li>
      </ul>
      <p style="margin:0;font-family:Arial,sans-serif;font-size:15px;color:#44403c">
        All guides are free at <a href="${freeUrl}" style="color:#047857">${freeUrl}</a>.
      </p>`;

  return sendEmail({
    to,
    subject: "A few more free dog care resources from Milo's Pet World",
    html: emailShell(inner),
  });
}

interface CartItemRow {
  name: string;
  variantLabel: string | null;
  quantity: number;
  priceCents: number;
  imageUrl: string | null;
}

function cartItemsHtml(items: CartItemRow[]): string {
  return items
    .map(
      (i) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #f5f5f4;width:56px">
          ${i.imageUrl ? `<img src="${escapeHtml(i.imageUrl)}" alt="" width="48" height="48" style="border-radius:8px;object-fit:cover">` : ""}
        </td>
        <td style="padding:8px 8px;border-bottom:1px solid #f5f5f4;font-family:Arial,sans-serif;font-size:14px;color:#44403c">
          ${escapeHtml(i.name)}${i.variantLabel ? `<br><span style="color:#a8a29e;font-size:12px">${escapeHtml(i.variantLabel)}</span>` : ""}
        </td>
        <td style="padding:8px 0;border-bottom:1px solid #f5f5f4;text-align:right;font-family:Arial,sans-serif;font-size:14px;white-space:nowrap">
          ${i.quantity > 1 ? `${i.quantity} × ` : ""}${fmtCents(i.priceCents)}
        </td>
      </tr>`,
    )
    .join("");
}

function recoveryCta(token: string): string {
  const url = `https://shop.milospetworld.com/store/recover?t=${token}`;
  return `<p style="margin:24px 0 0;font-family:Arial,sans-serif;font-size:15px">
        <a href="${url}" style="display:inline-block;background:#047857;color:#fff;text-decoration:none;padding:13px 28px;border-radius:8px;font-weight:bold">Return to my cart</a>
      </p>
      <p style="margin:10px 0 0;font-family:Arial,sans-serif;font-size:12px;color:#a8a29e">
        Your items are saved — the button picks up right where you left off.
      </p>`;
}

/** Abandoned cart email 1 (~1h after abandonment): gentle reminder. */
export async function sendCartRecoveryEmail1(opts: {
  to: string;
  items: CartItemRow[];
  recoveryToken: string;
}): Promise<boolean> {
  const inner = `
      <h1 style="margin:0 0 8px;font-size:24px;color:#1c1917">You left something behind</h1>
      <p style="margin:0 0 20px;line-height:1.6;font-family:Arial,sans-serif;font-size:15px;color:#44403c">
        These items are still waiting in your cart at Milo's Pet World — nothing's
        charged, and they won't stay in stock forever.
      </p>
      <table style="width:100%;border-collapse:collapse;margin:0 0 8px">
        ${cartItemsHtml(opts.items)}
      </table>
      ${recoveryCta(opts.recoveryToken)}`;

  return sendEmail({
    to: opts.to,
    subject: "Forgot something? Your cart is waiting — Milo's Pet World",
    html: emailShell(inner),
  });
}

/** Abandoned cart email 2 (~24h later): reminder + WELCOME10 incentive. */
export async function sendCartRecoveryEmail2(opts: {
  to: string;
  items: CartItemRow[];
  recoveryToken: string;
}): Promise<boolean> {
  const inner = `
      <h1 style="margin:0 0 8px;font-size:24px;color:#1c1917">Still thinking it over? Take 10% off</h1>
      <p style="margin:0 0 20px;line-height:1.6;font-family:Arial,sans-serif;font-size:15px;color:#44403c">
        Your cart is about to expire — use code
        <strong style="letter-spacing:.08em;background:#fef3c7;padding:2px 8px;border-radius:6px">WELCOME10</strong>
        at checkout for 10% off. It stacks with bundle deals.
      </p>
      <table style="width:100%;border-collapse:collapse;margin:0 0 8px">
        ${cartItemsHtml(opts.items)}
      </table>
      ${recoveryCta(opts.recoveryToken)}`;

  return sendEmail({
    to: opts.to,
    subject: "10% off your cart before it's gone — Milo's Pet World",
    html: emailShell(inner),
  });
}

interface OrderItemRow {
  name: string;
  variant_label: string | null;
  quantity: number;
  unit_price_cents: number;
  cj_vid?: string;
}

function fmtCents(c: number) {
  return `$${(c / 100).toFixed(2)}`;
}

/** Order confirmation to the customer after successful payment. */
export async function sendOrderConfirmationEmail(opts: {
  to: string;
  orderNumber: string;
  customerName: string;
  items: OrderItemRow[];
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
}): Promise<boolean> {
  const rows = opts.items
    .map(
      (i) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #f5f5f4;font-family:Arial,sans-serif;font-size:14px;color:#44403c">
          ${escapeHtml(i.name)}${i.variant_label ? `<br><span style="color:#a8a29e;font-size:12px">${escapeHtml(i.variant_label)}</span>` : ""}
        </td>
        <td style="padding:8px 0;border-bottom:1px solid #f5f5f4;text-align:center;font-family:Arial,sans-serif;font-size:14px">${i.quantity}</td>
        <td style="padding:8px 0;border-bottom:1px solid #f5f5f4;text-align:right;font-family:Arial,sans-serif;font-size:14px">${fmtCents(i.unit_price_cents * i.quantity)}</td>
      </tr>`,
    )
    .join("");

  const inner = `
      <h1 style="margin:0 0 8px;font-size:24px;color:#1c1917">Order confirmed — thank you, ${escapeHtml(opts.customerName.split(" ")[0] ?? "")}!</h1>
      <p style="margin:0 0 20px;line-height:1.6;font-family:Arial,sans-serif;font-size:15px;color:#44403c">
        Your payment was received and order <strong>${escapeHtml(opts.orderNumber)}</strong> is being prepared.
        We'll email tracking details as soon as it ships.
      </p>
      <table style="width:100%;border-collapse:collapse;margin:0 0 16px">
        ${rows}
      </table>
      <table style="width:100%;border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px;color:#44403c">
        <tr><td style="padding:3px 0">Subtotal</td><td style="text-align:right">${fmtCents(opts.subtotalCents)}</td></tr>
        ${opts.discountCents > 0 ? `<tr><td style="padding:3px 0;color:#047857">Discounts</td><td style="text-align:right;color:#047857">−${fmtCents(opts.discountCents)}</td></tr>` : ""}
        <tr><td style="padding:3px 0">Shipping</td><td style="text-align:right">${opts.shippingCents === 0 ? "Free" : fmtCents(opts.shippingCents)}</td></tr>
        <tr><td style="padding:8px 0;font-weight:bold;font-size:16px;color:#1c1917">Total paid</td><td style="text-align:right;font-weight:bold;font-size:16px;color:#1c1917">${fmtCents(opts.totalCents)}</td></tr>
      </table>
      <p style="margin:24px 0 0;font-family:Arial,sans-serif;font-size:13px;color:#78716c">
        Track your order anytime at
        <a href="https://shop.milospetworld.com/store/track" style="color:#047857">shop.milospetworld.com/store/track</a>
        with your order number and this email address.
      </p>`;

  return sendEmail({
    to: opts.to,
    subject: `Order ${opts.orderNumber} confirmed — Milo's Pet World`,
    html: emailShell(inner),
  });
}

/** New-order alert to the store owner(s) — includes CJ variant IDs for manual fulfilment. */
export async function sendOrderNotificationEmail(opts: {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  items: OrderItemRow[];
  totalCents: number;
  shippingAddress: Record<string, string | undefined>;
}): Promise<boolean> {
  const a = opts.shippingAddress;
  const addr = [a.address1, a.address2, a.city, a.province, a.zip, a.countryCode]
    .filter(Boolean)
    .join(", ");
  const rows = opts.items
    .map(
      (i) => `<tr>
        <td style="padding:6px 0;border-bottom:1px solid #f5f5f4;font-family:Arial,sans-serif;font-size:14px">${escapeHtml(i.name)}${i.variant_label ? ` — <em>${escapeHtml(i.variant_label)}</em>` : ""}</td>
        <td style="padding:6px 0;border-bottom:1px solid #f5f5f4;text-align:center;font-family:Arial,sans-serif;font-size:14px">×${i.quantity}</td>
        <td style="padding:6px 0;border-bottom:1px solid #f5f5f4;font-family:monospace;font-size:12px;color:#78716c">${escapeHtml(i.cj_vid ?? "")}</td>
      </tr>`,
    )
    .join("");

  const inner = `
      <h1 style="margin:0 0 8px;font-size:22px;color:#1c1917">New paid order: ${escapeHtml(opts.orderNumber)}</h1>
      <p style="margin:0 0 16px;font-family:Arial,sans-serif;font-size:15px;color:#44403c">
        <strong>${fmtCents(opts.totalCents)}</strong> — payment captured via PayPal. Fulfil on CJ manually.
      </p>
      <table style="width:100%;border-collapse:collapse;margin:0 0 16px">
        <tr><td style="font-family:Arial,sans-serif;font-size:12px;color:#78716c;padding-bottom:4px" colspan="3">ITEMS (CJ variant IDs on the right)</td></tr>
        ${rows}
      </table>
      <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:14px;color:#44403c">
        <strong>Customer:</strong> ${escapeHtml(opts.customerName)} &lt;${escapeHtml(opts.customerEmail)}&gt;
      </p>
      <p style="margin:0 0 16px;font-family:Arial,sans-serif;font-size:14px;color:#44403c">
        <strong>Ship to:</strong> ${escapeHtml(addr)}${a.phone ? ` · ${escapeHtml(a.phone)}` : ""}
      </p>
      <p style="margin:0;font-family:Arial,sans-serif;font-size:13px;color:#78716c">
        Fulfilment steps: create the order in CJ Dropshipping with the variant IDs above, pay from your CJ balance, then add the tracking number in Supabase when CJ provides it.
      </p>`;

  // Notify both owner inboxes; succeed if either sends.
  const results = await Promise.all([
    sendEmail({
      to: "contact@milospetworld.com",
      subject: `[ORDER] ${opts.orderNumber} — ${fmtCents(opts.totalCents)} paid`,
      html: emailShell(inner),
    }),
    sendEmail({
      to: "vijay0262@gmail.com",
      subject: `[ORDER] ${opts.orderNumber} — ${fmtCents(opts.totalCents)} paid`,
      html: emailShell(inner),
    }),
  ]);
  return results.some(Boolean);
}
