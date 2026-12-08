import type { ReminderKind } from "./plan.js";

export interface ReminderMessage {
  title: string;
  body: string;
  url: string;
  tag: string;
}

const money = (cents: number, currency: string, locale: string) =>
  new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR", { style: "currency", currency }).format(cents / 100);

function when(daysLeft: number, locale: string) {
  if (locale === "en") return daysLeft === 0 ? "today" : daysLeft === 1 ? "tomorrow" : `in ${daysLeft} days`;
  return daysLeft === 0 ? "aujourd'hui" : daysLeft === 1 ? "demain" : `dans ${daysLeft} jours`;
}

export function buildMessage(input: {
  locale: string;
  kind: ReminderKind;
  subscriptionId: string;
  name: string;
  amountCents: number;
  currency: string;
  daysLeft: number;
}): ReminderMessage {
  const { locale, kind, name, daysLeft } = input;
  const amount = money(input.amountCents, input.currency, locale);
  const w = when(daysLeft, locale);
  const url = `/subscriptions/${input.subscriptionId}`;
  const tag = `${kind}-${input.subscriptionId}`;

  if (kind === "trial_end") {
    return locale === "en"
      ? { title: `${name}: free trial ends ${w}`, body: `Cancel before then if you don't want to pay ${amount}.`, url, tag }
      : { title: `${name} : fin de l'essai ${w}`, body: `Résiliez avant si vous ne voulez pas payer ${amount}.`, url, tag };
  }
  return locale === "en"
    ? { title: `${name} is coming up!`, body: `Your ${amount} charge will happen ${w}.`, url, tag }
    : { title: `${name} arrive bientôt !`, body: `Votre prélèvement de ${amount} aura lieu ${w}.`, url, tag };
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Minimal, inline-styled email (works in most clients). */
export function renderEmail(msg: ReminderMessage, appUrl: string, locale: string) {
  const cta = locale === "en" ? "Open Subly" : "Ouvrir Subly";
  const footer =
    locale === "en"
      ? "You receive this email because reminders are on in your Subly settings."
      : "Vous recevez cet email car les rappels sont activés dans vos réglages Subly.";
  const html = `<!doctype html><html><body style="margin:0;background:#04070f;font-family:Inter,Arial,sans-serif;color:#fff">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="100%" style="max-width:480px;background:#0c1220;border:1px solid #1c2740;border-radius:16px" cellpadding="0" cellspacing="0"><tr><td style="padding:28px">
<p style="margin:0 0 20px;font-size:20px;font-weight:700;color:#6ea4ff">Subly</p>
<p style="margin:0 0 8px;font-size:18px;font-weight:600">${escapeHtml(msg.title)}</p>
<p style="margin:0 0 24px;color:#c7d0e3;line-height:1.5">${escapeHtml(msg.body)}</p>
<a href="${appUrl}${msg.url}" style="display:inline-block;background:#2f7bff;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600">${cta}</a>
</td></tr></table>
<p style="margin:16px 0 0;font-size:12px;color:#8a97b3">${footer}</p>
</td></tr></table></body></html>`;
  const text = `${msg.title}\n\n${msg.body}\n\n${appUrl}${msg.url}\n\n${footer}`;
  return { html, text };
}
