import { env } from "./env.js";

/** Sends one email through Resend. Without RESEND_API_KEY the email is only logged (dev). */
export async function sendMail(to: string, subject: string, html: string, text: string): Promise<boolean> {
  if (!env.RESEND_API_KEY) {
    console.info(`[email] (no RESEND_API_KEY) to=${to} subject="${subject}"\n${text}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.EMAIL_FROM, to, subject, html, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.warn(`[email] Resend error ${res.status}: ${await res.text()}`);
    return res.ok;
  } catch (err) {
    console.warn("[email] send failed", err);
    return false;
  }
}
