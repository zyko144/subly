import * as webpush from "web-push";
import { env } from "../lib/env.js";
import { prisma } from "../lib/prisma.js";
import { renderEmail, type ReminderMessage } from "./messages.js";

export const pushEnabled = !!(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
if (pushEnabled) webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY!, env.VAPID_PRIVATE_KEY!);

/**
 * Sends a notification to every device the user registered.
 * Devices the push service reports as gone (404/410) are removed. Returns how many deliveries succeeded.
 */
export async function sendPush(userId: string, msg: ReminderMessage): Promise<number> {
  if (!pushEnabled) return 0;
  const devices = await prisma.pushSubscription.findMany({ where: { userId } });
  const payload = JSON.stringify(msg);
  let ok = 0;
  await Promise.all(
    devices.map(async (d) => {
      try {
        await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, payload, { TTL: 12 * 3600 });
        ok++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await prisma.pushSubscription.delete({ where: { id: d.id } }).catch(() => {});
        else console.warn(`[push] delivery failed (${status ?? "network"}) for user ${userId}`);
      }
    }),
  );
  return ok;
}

export async function sendEmail(to: string, msg: ReminderMessage, locale: string): Promise<boolean> {
  const { html, text } = renderEmail(msg, env.APP_URL, locale);
  if (!env.RESEND_API_KEY) {
    console.info(`[email] (no RESEND_API_KEY) would send to ${to}: ${msg.title}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.EMAIL_FROM, to, subject: msg.title, html, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.warn(`[email] Resend error ${res.status}: ${await res.text()}`);
    return res.ok;
  } catch (err) {
    console.warn("[email] send failed", err);
    return false;
  }
}
