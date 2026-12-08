/**
 * Transactional mail via Resend's HTTP API.
 *
 * Deliberately thin: no SDK, no queue. A send failure must never break signup or a password reset
 * request, so `sendMail` resolves to a result object instead of throwing, and callers log it.
 */
const ENDPOINT = "https://api.resend.com/emails";
const FROM = process.env.MAIL_FROM?.trim() || "ExamPrep Bengal <no-reply@chakrabortyenterprise.shop>";

export type MailResult = { ok: true; id: string } | { ok: false; error: string };

export function siteOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (configured) return configured;
  return "https://chakrabortyenterprise.shop";
}

export async function sendMail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<MailResult> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return { ok: false, error: "RESEND_API_KEY is not configured" };
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
      cache: "no-store",
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) return { ok: false, error: body.message || `Resend HTTP ${res.status}` };
    return { ok: true, id: body.id ?? "" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "network error" };
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Small, text-first template — Bengali and English in one mail, readable on a cheap phone.
 *
 * The contract: every field is PLAIN TEXT. A single newline is a line break, a blank line starts a
 * new paragraph. Nothing is trusted — each field is HTML-escaped before it reaches the markup, so a
 * signup name of `<img onerror=...>` arrives as visible text — and the text/part is left raw, so a
 * name with an apostrophe or an ampersand reads normally in a plain-text client.
 */
export function actionMail(input: {
  heading: string;
  body: string;
  cta: string;
  url: string;
  footer: string;
}): { html: string; text: string } {
  const para = (value: string) =>
    escapeHtml(value)
      .split(/\n{2,}/)
      .map((block) => block.replace(/\n/g, "<br/>"))
      .join("<br/><br/>");

  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f6f7f9;font-family:system-ui,-apple-system,'Noto Sans Bengali',sans-serif;color:#16202c">
  <div style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #e5e8ee;border-radius:14px;padding:28px">
    <p style="margin:0 0 6px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#7a8699">ExamPrep Bengal</p>
    <h1 style="margin:0 0 12px;font-size:20px;line-height:1.35">${para(input.heading)}</h1>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#3b4658">${para(input.body)}</p>
    <a href="${escapeHtml(input.url)}" style="display:inline-block;background:#1f6feb;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:10px;font-size:15px">${escapeHtml(input.cta)}</a>
    <p style="margin:20px 0 0;font-size:12px;line-height:1.6;color:#7a8699;word-break:break-all">${escapeHtml(input.url)}</p>
    <p style="margin:16px 0 0;font-size:12px;line-height:1.6;color:#7a8699">${para(input.footer)}</p>
  </div>
</body></html>`;

  // Raw, unescaped: a plain-text client renders `&amp;` and `&#39;` literally, which looks broken.
  const text = `${input.heading}\n\n${input.body}\n\n${input.cta}: ${input.url}\n\n${input.footer}`;
  return { html, text };
}
