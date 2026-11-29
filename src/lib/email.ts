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

export interface SendGuideEmailParams {
  to: string;
  magnetSlug: string;
}

/**
 * Sends the requested lead-magnet guide by email. Returns true on success.
 * Never throws — callers should treat email delivery as best-effort.
 */
export async function sendGuideEmail({ to, magnetSlug }: SendGuideEmailParams): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const magnet = LEAD_MAGNETS.find((m) => m.slug === magnetSlug);
  if (!apiKey || !magnet) return false;

  const guideUrl = `${siteConfig.url}/free/${magnet.slug}`;
  const from = process.env.EMAIL_FROM ?? `Milo's Pet World <guides@${new URL(siteConfig.url).hostname}>`;

  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#fafaf9;font-family:Georgia,'Times New Roman',serif">
  <div style="max-width:600px;margin:0 auto;padding:32px 20px">
    <div style="background:#fff;border:1px solid #e7e5e4;border-radius:12px;padding:32px">
      <p style="margin:0 0 4px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#047857;font-family:Arial,sans-serif">Milo's Pet World</p>
      <h1 style="margin:0 0 8px;font-size:24px;color:#1c1917">${escapeHtml(magnet.title)}</h1>
      <p style="margin:0 0 20px;color:#57534e;font-family:Arial,sans-serif;font-size:15px">${escapeHtml(magnet.tagline)}</p>
      ${markdownToHtml(magnet.body)}
      <p style="margin:28px 0 0;padding-top:20px;border-top:1px solid #e7e5e4;font-family:Arial,sans-serif;font-size:13px;color:#78716c">
        This guide is also available to read or print at
        <a href="${guideUrl}" style="color:#047857">${guideUrl}</a>.
        You're receiving this because you requested it on milospetworld.com.
      </p>
    </div>
  </div>
</body></html>`;

  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `Your guide: ${magnet.title}`,
        html,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
